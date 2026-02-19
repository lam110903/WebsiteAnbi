import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const mongoose = (await import('mongoose')).default;
  const db = mongoose.connection;
  if (req.method === 'POST') {
    try {
      const { order, userEmail, userUid } = req.body;
      if (!order || !userEmail) {
        return res.status(400).json({ message: 'Thiếu thông tin đơn hàng hoặc email.' });
      }
      // Kiểm tra tài khoản, nếu có thì kiểm tra số dư trước khi lưu đơn hàng
      let user = await db.collection('users').findOne({ email: userEmail });
      // Fallback: if not found by email, try lookup by uid (`id` field)
      if (!user && userUid) {
        user = await db.collection('users').findOne({ id: userUid });
      }
      if (user) {
        const userBalanceNum = user.balance !== undefined && user.balance !== null ? Number(user.balance) : 0;
        if (userBalanceNum < (order.totalPrice || 0)) {
          return res.status(400).json({ message: 'Không đủ số dư.' });
        }
      }
      // Xử lý orderCode nếu có, tránh null gây lỗi duplicate key
      const orderToInsert = { ...order };
      // Luôn đảm bảo orderCode là duy nhất và không null
      if (!orderToInsert.orderCode) {
        orderToInsert.orderCode = 'OD' + Date.now() + Math.floor(Math.random() * 1000000);
      }
      const insertResult = await db.collection('orders').insertOne(orderToInsert);
      // Nếu là user thật thì trừ số dư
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
        // Ensure we don't set negative balance below zero on DB side (server already checked, but guard)
        const finalBalance = newBalanceNum < 0 ? 0 : newBalanceNum;
        // update by _id when possible to avoid mismatch on email/uid
        const filter: Record<string, unknown> = user && user._id ? { _id: user._id } : { email: userEmail };
        await db.collection('users').updateOne(filter, { $set: { balance: finalBalance } });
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
        const userByUid = await db.collection('users').findOne({ id: uid });
        const balanceNum = userByUid ? parseBalance(userByUid.balance) : 0;
        const userExists = !!userByUid;
        return res.status(200).json({ order: null, balance: balanceNum, userExists });
      }

      // Nếu có orderId, trả về đơn hàng tương ứng và số dư của người mua (nếu có)
      if (orderId && typeof orderId === 'string') {
        try {
          const order = await db.collection('orders').findOne({ _id: new mongoose.Types.ObjectId(orderId) });
          if (!order) {
            return res.status(200).json({ order: null, balance: 0, userExists: false });
          }
          const buyerEmail = order.buyerEmail;
          const user = buyerEmail ? await db.collection('users').findOne({ email: buyerEmail }) : null;
          const balanceNum = user ? parseBalance(user.balance) : 0;
          const userExists = !!user;
          return res.status(200).json({ order, balance: balanceNum, userExists });
        } catch {
          return res.status(400).json({ message: 'orderId không hợp lệ' });
        }
      }

      // Nếu có email, lấy đơn hàng mới nhất theo email
      if (email && typeof email === 'string') {
        const order = await db.collection('orders').find({ buyerEmail: email }).sort({ _id: -1 }).limit(1).toArray();
        const user = await db.collection('users').findOne({ email });
        const balanceNum = user ? parseBalance(user.balance) : 0;
        const userExists = !!user;
        return res.status(200).json({ order: order[0] || null, balance: balanceNum, userExists });
      }

      return res.status(400).json({ message: 'Thiếu email hoặc orderId.' });
    } catch (err) {
      return res.status(500).json({ message: 'Lỗi server', error: err instanceof Error ? err.message : err });
    }
  } else {
    return res.status(405).json({ message: 'Method not allowed' });
  }
}
