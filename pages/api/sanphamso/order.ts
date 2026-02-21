import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import type { Types } from 'mongoose';
import type { Filter } from 'mongodb';
import WebUser from '@/lib/models/webUser';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const mongoose = (await import('mongoose')).default;
  const db = mongoose.connection;
    if (req.method === 'POST') {
    try {
      const { order, userEmail, userUid, voucher, discountAmount } = req.body;
      if (!order || !userEmail) {
        return res.status(400).json({ message: 'Thiếu thông tin đơn hàng hoặc email.' });
      }
      // Kiểm tra tài khoản trong collection `webusers` (model WebUser)
      let user = await WebUser.findOne({ email: userEmail }).lean();
      // Fallback: nếu không tìm theo email thì tìm theo uid
      if (!user && userUid) {
        user = await WebUser.findOne({ uid: userUid }).lean();
      }
      if (user) {
        const userBalanceNum = user.balance !== undefined && user.balance !== null ? Number(user.balance) : 0;
        if (userBalanceNum < (order.totalPrice || 0)) {
          return res.status(400).json({ message: 'Không đủ số dư.' });
        }
      }
      // Xử lý orderCode nếu có, tránh null gây lỗi duplicate key
      const orderToInsert = { ...order };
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
        const current = parseBalance(user.balance);
        const deduct = Number(order.totalPrice || 0);
        const newBalanceNum = current - deduct;
        const finalBalance = newBalanceNum < 0 ? 0 : newBalanceNum;
        orderToInsert.previousBalance = current;
        orderToInsert.deductAmount = deduct;
        orderToInsert.balanceAfter = finalBalance;
      }

      const insertResult = await db.collection('orders').insertOne(orderToInsert);

      // Nếu là user thật thì trừ số dư
      if (user) {
        const finalBalance = orderToInsert.balanceAfter ?? (Number(user.balance || 0) - Number(order.totalPrice || 0));
        if (user && user._id) {
          await WebUser.updateOne({ _id: user._id }, { $set: { balance: finalBalance } });
        } else {
          await WebUser.updateOne({ email: userEmail }, { $set: { balance: finalBalance } });
        }
        return res.status(200).json({ success: true, newBalance: finalBalance, _id: insertResult.insertedId });
      } else {
        // Cho phép đặt hàng guest, không trừ số dư
        return res.status(200).json({ success: true, newBalance: null, _id: insertResult.insertedId });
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
        const balanceNum = userByUid ? parseBalance(userByUid.balance) : 0;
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
            const balanceNum = user ? parseBalance(user.balance) : 0;
            const userExists = !!user;
            return res.status(200).json({ order: byCode, balance: balanceNum, userExists });
          }
          const buyerEmail = order.buyerEmail as string | undefined;
          const user = buyerEmail ? await WebUser.findOne({ email: buyerEmail }).lean() : null;
          const balanceNum = user ? parseBalance(user.balance) : 0;
          const userExists = !!user;
          return res.status(200).json({ order, balance: balanceNum, userExists });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return res.status(400).json({ message: 'orderId không hợp lệ', error: msg });
        }
      }

      // Nếu có email, lấy đơn hàng mới nhất theo email
      if (email && typeof email === 'string') {
        const order = await db.collection('orders').find({ buyerEmail: email }).sort({ _id: -1 }).limit(1).toArray();
        const user = await WebUser.findOne({ email }).lean();
        const balanceNum = user ? parseBalance(user.balance) : 0;
        const userExists = !!user;
        return res.status(200).json({ order: order[0] || null, balance: balanceNum, userExists });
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
