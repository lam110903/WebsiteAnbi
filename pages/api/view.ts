import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../lib/mongodb';
import mongoose from 'mongoose';

// Định nghĩa schema cho log truy cập
const viewLogSchema = new mongoose.Schema({
  createdAt: { type: Date, default: Date.now },
  device: { type: String, default: "Unknown" },
  url: { type: String, default: "/" }
});
const ViewLog = mongoose.models.ViewLog || mongoose.model('ViewLog', viewLogSchema);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  await connectDB();

  if (req.method === 'POST') {
    const { device = "Unknown", url = "/" } = req.body || {};
    // Ghi log mỗi lượt truy cập kèm thiết bị và url
    await ViewLog.create({ device, url });
    return res.status(200).json({ message: 'Logged' });
  }

  if (req.method === 'GET') {
    // Đếm tổng số lượt truy cập
    const count = await ViewLog.countDocuments();
    return res.status(200).json({ views: count });
  }

  res.status(405).end();
}