import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const mongoose = (await import('mongoose')).default;
  const db = mongoose.connection;

  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Optional query params: limit, skip
    const qLimit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : 100;
    const qSkip = typeof req.query.skip === 'string' ? parseInt(req.query.skip, 10) : 0;

    const limit = Number.isFinite(qLimit) && qLimit > 0 && qLimit <= 1000 ? qLimit : 200;
    const skip = Number.isFinite(qSkip) && qSkip >= 0 ? qSkip : 0;

    const cursor = db.collection('orders').find({}).sort({ _id: -1 }).skip(skip).limit(limit);
    const list = await cursor.toArray();

    return res.status(200).json({ success: true, count: list.length, orders: list });
  } catch (err) {
    console.error('List orders error', err);
    return res.status(500).json({ message: 'Server error', error: err instanceof Error ? err.message : err });
  }
}
