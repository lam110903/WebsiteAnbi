import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import type { Types } from 'mongoose';
import type { Filter } from 'mongodb';
import WebUser from '@/lib/models/webUser';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const mongoose = (await import('mongoose')).default;
  const db = mongoose.connection;
  const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parseMoney = (v: unknown): number => {
    if (v === undefined || v === null) return 0;
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    try {
      const s = String(v);
      const digits = s.replace(/[^0-9-]/g, '');
      return digits ? Number(digits) : 0;
    } catch {
      return 0;
    }
  };
  const normalizeVndBalance = (balance: number, payableTotal = 0): number => {
    if (balance > 0 && balance < 10000 && !Number.isInteger(balance)) {
      const scaled = Math.round(balance * 1000);
      if (payableTotal <= 0 || scaled >= payableTotal) return scaled;
    }
    return Math.round(balance);
  };
  // Helper: produce a normalized list of purchased products for an order
  const getPurchasedProducts = (order: Record<string, unknown> | null): Array<Record<string, unknown>> => {
    if (!order) return [];
    const prods = Array.isArray(order.products) ? (order.products as Record<string, unknown>[]) : Array.isArray(order.submittedProducts) ? (order.submittedProducts as Record<string, unknown>[]) : [];
    if (prods.length === 0) {
      const name = String(order.productName ?? order.name ?? '');
      if (!name) return [];
      const version = String(order.productVersion ?? order.version ?? '');
      const qty = Number(order.quantity ?? 1) || 1;
      const price = Number(order.price ?? order.totalPrice ?? 0) || 0;
      return [{ name, version, quantity: qty, price, subtotal: price * qty }];
    }
    return prods.map((p) => {
      const name = String(p.name ?? p.productName ?? p.title ?? '');
      const version = String(p.selectedVersion ?? p.productVersion ?? p.version ?? '');
      const quantity = Number(p.quantity ?? p.qty ?? 1) || 1;
      const price = Number(p.price ?? p.unitPrice ?? p.value ?? 0) || 0;
      return { name, version, quantity, price, subtotal: price * quantity } as Record<string, unknown>;
    });
  };
    if (req.method === 'POST') {
    try {
      const { order, userEmail, userUid, voucher, discountAmount } = req.body;
      const normalizedUserEmail = String(userEmail ?? '').trim().toLowerCase();
      if (!order || !normalizedUserEmail) {
        return res.status(400).json({ message: 'Thiếu thông tin đơn hàng hoặc email.' });
      }
      const subtotal = parseMoney(order.originalTotalPrice ?? order.totalPrice);
      const explicitFinal = parseMoney(order.finalTotal ?? order.totalPrice);
      const discount = parseMoney(discountAmount ?? order.discountAmount);
      const payableTotal = explicitFinal > 0 ? explicitFinal : Math.max(0, subtotal - discount);

      // Kiểm tra tài khoản trong collection `webusers` (model WebUser)
      let user = await WebUser.findOne({ email: normalizedUserEmail }).lean();
      if (!user) {
        user = await WebUser.findOne({ email: { $regex: new RegExp(`^${escapeRegExp(normalizedUserEmail)}$`, 'i') } }).lean();
      }
      // Fallback: nếu không tìm theo email thì tìm theo uid
      if (!user && userUid) {
        user = await WebUser.findOne({ uid: userUid }).lean();
      }
      if (user) {
        const rawUserBalance = parseMoney(user.balance);
        const userBalanceNum = normalizeVndBalance(rawUserBalance, payableTotal);
        if (userBalanceNum < payableTotal) {
          return res.status(400).json({
            message: 'Không đủ số dư.',
            debug: {
              rawUserBalance,
              userBalanceNum,
              payableTotal,
              subtotal,
              explicitFinal,
              discount,
            },
          });
        }
      }
      // Xử lý orderCode nếu có, tránh null gây lỗi duplicate key
      const orderToInsert = { ...order };
      orderToInsert.originalTotalPrice = subtotal;
      orderToInsert.totalPrice = payableTotal;
      orderToInsert.finalTotal = payableTotal;
      // attach voucher info if provided
      if (voucher) {
        orderToInsert.voucher = voucher;
        if (discountAmount != null) orderToInsert.discountAmount = Number(discountAmount);
      }
      // Luôn đảm bảo orderCode là duy nhất và không null
      if (!orderToInsert.orderCode) {
        orderToInsert.orderCode = 'OD' + Date.now() + Math.floor(Math.random() * 1000000);
      }
      // Ensure we save a proper Date object for ordering and createdAt
      orderToInsert.date = order.date ? new Date(order.date) : new Date();
      orderToInsert.createdAt = new Date();

      // If user exists, compute and store previous/new balance fields on the order
      if (user) {
        const parseBalance = (v: unknown): number => {
          if (v === undefined || v === null) return 0;
          try {
            const s = String(v);
            const digits = s.replace(/[^0-9-]/g, '');
            return digits ? Number(digits) : 0;
          } catch {
            return 0;
          }
        };
        const current = normalizeVndBalance(parseBalance(user.balance), payableTotal);
        const deduct = payableTotal;
        const newBalanceNum = current - deduct;
        const finalBalance = newBalanceNum < 0 ? 0 : newBalanceNum;
        orderToInsert.previousBalance = current;
        orderToInsert.deductAmount = deduct;
        orderToInsert.balanceAfter = finalBalance;
      }

      const insertResult = await db.collection('orders').insertOne(orderToInsert);

      // Send Telegram notification for new MMO order (best-effort, non-blocking errors)
      try {
        const botToken = process.env.TELEGRAM_BOT_TOKEN_ORDER_MMO;
        const chatId = process.env.TELEGRAM_CHAT_ID_ORDER_MMO;
        if (botToken && chatId) {
          const purchased = getPurchasedProducts(orderToInsert as Record<string, unknown>);
          const items = purchased.map((p) => {
            const qty = Number(p.quantity ?? 1) || 1;
            const name = String(p.name ?? '');
            const version = String(p.version ?? '');
            return `${qty}x ${name}${version ? ` (Phiên bản: ${version})` : ''}`;
          }).join('\n');
          const total = Number(orderToInsert.finalTotal ?? orderToInsert.totalPrice ?? 0);
          const info = (orderToInsert.info || {}) as Record<string, unknown>;
          const buyerName = String(orderToInsert.buyerName ?? info.name ?? orderToInsert.buyerEmail ?? normalizedUserEmail ?? 'Guest');
          const buyerEmail = String(orderToInsert.buyerEmail ?? info.email ?? normalizedUserEmail ?? '');
          const buyerPhone = String(orderToInsert.buyerPhone ?? info.phone ?? info?.phone ?? '');
          const buyerLines = [`Người mua: ${buyerName}`, buyerEmail ? `Email: ${buyerEmail}` : '', buyerPhone ? `SĐT: ${buyerPhone}` : ''].filter(Boolean).join(' | ');
          const messageText = [`<b>Đơn hàng MMO mới</b>`, `Mã: ${orderToInsert.orderCode}`, buyerLines, `Tổng: ${total.toLocaleString('vi-VN')}đ`, items ? `Sản phẩm:\n${items}` : ''].filter(Boolean).join('\n');
          // Use fetch to call Telegram API
          await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: messageText, parse_mode: 'HTML' }),
          });
        }
      } catch (tgErr) {
        console.error('Telegram notify error (MMO order):', tgErr);
      }

      // Nếu là user thật thì trừ số dư
      if (user) {
        const finalBalance = orderToInsert.balanceAfter ?? (normalizeVndBalance(parseMoney(user.balance), payableTotal) - payableTotal);
        if (user && user._id) {
          await WebUser.updateOne({ _id: user._id }, { $set: { balance: finalBalance } });
        } else {
          await WebUser.updateOne({ email: normalizedUserEmail }, { $set: { balance: finalBalance } });
        }
        return res.status(200).json({ success: true, newBalance: finalBalance, _id: insertResult.insertedId, purchasedProducts: getPurchasedProducts(orderToInsert) });
      } else {
        // Cho phép đặt hàng guest, không trừ số dư
        return res.status(200).json({ success: true, newBalance: null, _id: insertResult.insertedId, purchasedProducts: getPurchasedProducts(orderToInsert) });
      }
    } catch (err) {
      console.error('Order API error:', err);
      return res.status(500).json({ message: 'Lỗi server', error: err instanceof Error ? err.message : err });
    }
  } else if (req.method === 'GET') {
    // Lấy đơn hàng theo orderId hoặc lấy đơn hàng mới nhất và số dư theo email
    try {
      const { email, orderId, uid } = req.query;

      const parseBalance = (v: unknown): number => {
        if (v === undefined || v === null) return 0;
        try {
          const s = String(v);
          const digits = s.replace(/[^0-9-]/g, '');
          return digits ? Number(digits) : 0;
        } catch {
          return 0;
        }
      };

      // If caller supplies uid, return balance by uid (useful when email not present)
      if (uid && typeof uid === 'string') {
        const userByUid = await WebUser.findOne({ uid }).lean();
        const balanceNum = userByUid ? normalizeVndBalance(parseBalance(userByUid.balance)) : 0;
        const userExists = !!userByUid;
        return res.status(200).json({ order: null, balance: balanceNum, userExists });
      }

      // Nếu có orderId, trả về đơn hàng tương ứng và số dư của người mua (nếu có)
      if (orderId && typeof orderId === 'string') {
        try {
          // Try to match both ObjectId and string _id (handle legacy string ids)
          let oid: string | Types.ObjectId = orderId;
          try {
            oid = new mongoose.Types.ObjectId(orderId);
          } catch {
            oid = orderId;
          }
          const filterForOrder = { $or: [{ _id: oid }, { _id: orderId }] } as Filter<Record<string, unknown>>;
          const order = await db.collection('orders').findOne(filterForOrder);
          if (!order) {
            // fallback: maybe this order was stored with orderCode or legacy shape
            const byCode = await db.collection('orders').findOne({ orderCode: orderId });
            if (!byCode) return res.status(200).json({ order: null, balance: 0, userExists: false });
            // use byCode as order
            const buyerEmail = byCode.buyerEmail as string | undefined;
            const user = buyerEmail ? await WebUser.findOne({ email: buyerEmail }).lean() : null;
            const balanceNum = user ? normalizeVndBalance(parseBalance(user.balance)) : 0;
            const userExists = !!user;
            const enrichedByCode = { ...(byCode as Record<string, unknown>), purchasedProducts: getPurchasedProducts(byCode as Record<string, unknown>) };
            return res.status(200).json({ order: enrichedByCode, balance: balanceNum, userExists });
          }
          const buyerEmail = order.buyerEmail as string | undefined;
          const user = buyerEmail ? await WebUser.findOne({ email: buyerEmail }).lean() : null;
          const balanceNum = user ? normalizeVndBalance(parseBalance(user.balance)) : 0;
          const userExists = !!user;
          const enriched = { ...(order as Record<string, unknown>), purchasedProducts: getPurchasedProducts(order as Record<string, unknown>) };
          return res.status(200).json({ order: enriched, balance: balanceNum, userExists });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return res.status(400).json({ message: 'orderId không hợp lệ', error: msg });
        }
      }

      // Nếu có email, lấy đơn hàng mới nhất theo email
      if (email && typeof email === 'string') {
        const normalizedEmail = email.trim().toLowerCase();
        const order = await db.collection('orders').find({ buyerEmail: normalizedEmail }).sort({ _id: -1 }).limit(1).toArray();
        let user = await WebUser.findOne({ email: normalizedEmail }).lean();
        if (!user) {
          user = await WebUser.findOne({ email: { $regex: new RegExp(`^${escapeRegExp(normalizedEmail)}$`, 'i') } }).lean();
        }
        const balanceNum = user ? normalizeVndBalance(parseBalance(user.balance)) : 0;
        const userExists = !!user;
        const ord = order[0] || null;
        const enriched = ord ? { ...(ord as Record<string, unknown>), purchasedProducts: getPurchasedProducts(ord as Record<string, unknown>) } : null;
        return res.status(200).json({ order: enriched, balance: balanceNum, userExists });
      }

      return res.status(400).json({ message: 'Thiếu email hoặc orderId.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ message: 'Lỗi server', error: msg });
    }
  }

  // Support update (PATCH) and delete (DELETE) for admin actions
  if (req.method === 'PATCH') {
    try {
      const { orderId, status } = req.body as { orderId?: unknown; status?: unknown };
      if (!orderId || !status) return res.status(400).json({ message: 'Thiếu orderId hoặc status' });
      if (typeof orderId !== 'string' || typeof status !== 'string') return res.status(400).json({ message: 'orderId hoặc status không hợp lệ' });
      // Support orders where _id may be stored as string or ObjectId
      let oid: string | Types.ObjectId = orderId;
      try {
        oid = new mongoose.Types.ObjectId(orderId);
      } catch {
        oid = orderId;
      }
      const update = { status, updatedAt: new Date() };
      const filterForUpdate = { $or: [{ _id: oid }, { _id: orderId }] } as Filter<Record<string, unknown>>;
      // proceed with update
      // Use updateOne + findOne to avoid driver-specific findOneAndUpdate return shape issues
      const primaryUpdate = await db.collection('orders').updateOne(filterForUpdate, { $set: update });
      if (primaryUpdate.matchedCount === 0) {
        const fallbackUpdate = await db.collection('orders').updateOne({ orderCode: orderId }, { $set: update });
        if (fallbackUpdate.matchedCount === 0) {
          return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
        }
        const updated = await db.collection('orders').findOne({ orderCode: orderId });
        return res.status(200).json({ success: true, order: updated });
      }
      const updatedPrimary = await db.collection('orders').findOne(filterForUpdate);
      return res.status(200).json({ success: true, order: updatedPrimary });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Order PATCH error', msg);
      return res.status(500).json({ message: 'Lỗi server', error: msg });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const { orderId } = req.query;
      if (!orderId || typeof orderId !== 'string') return res.status(400).json({ message: 'Thiếu orderId' });
      let oid: string | Types.ObjectId = orderId;
      try {
        oid = new mongoose.Types.ObjectId(orderId);
      } catch {
        oid = orderId;
      }
      const filterForDelete = { $or: [{ _id: oid }, { _id: orderId }] } as Filter<Record<string, unknown>>;
      let del = await db.collection('orders').deleteOne(filterForDelete);
      if (del.deletedCount === 0) {
        // try fallback: delete by orderCode
        del = await db.collection('orders').deleteOne({ orderCode: orderId });
        if (del.deletedCount === 0) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
      }
      return res.status(200).json({ success: true, deletedCount: del.deletedCount });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Order DELETE error', msg);
      return res.status(500).json({ message: 'Lỗi server', error: msg });
    }
  }
  
  // If no handled method matched, return 405
  return res.status(405).json({ message: 'Method not allowed' });
}
