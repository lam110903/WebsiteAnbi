import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/mongodb';
import Topup from '../../../lib/models/topup';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { value, serial, code, userId } = req.body;
  if (!value || !serial || !code || !userId) {
    return res.status(400).json({ error: 'Thiếu thông tin thẻ.' });
  }
  try {
    await dbConnect();
    const topup = await Topup.create({
      userId,
      serial,
      code,
      type: 'viettel-card',
      amount: Number(value),
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return res.status(200).json({ success: true, topup });
  } catch (error) {
    return res.status(500).json({ error: 'Không thể lưu thẻ, vui lòng thử lại.' });
  }
}
