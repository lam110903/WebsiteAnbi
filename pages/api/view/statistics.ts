import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/mongodb';
import mongoose from 'mongoose';

const viewLogSchema = new mongoose.Schema({
  createdAt: { type: Date, default: Date.now }
});
const ViewLog = mongoose.models.ViewLog || mongoose.model('ViewLog', viewLogSchema);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  // Lấy log tối thiểu cho các báo cáo: 3 tháng trước để tính monthlyData chính xác
  const startOfRange = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const logs = await ViewLog.find({ createdAt: { $gte: startOfRange } }).lean();

  const totalMonth = logs.filter(l => l.createdAt >= startOfMonth).length;
  const today = logs.filter(l => l.createdAt >= startOfToday).length;

  const dailyData: { name: string; visits: number; change: string }[] = [];
  let prev = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const dStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    const nextDay = new Date(d);
    nextDay.setDate(d.getDate() + 1);
    const count = logs.filter(l => l.createdAt >= d && l.createdAt < nextDay).length;
    let change = "0%";
    if (prev !== 0) {
      const percent = Math.round(((count - prev) / prev) * 100);
      change = (percent >= 0 ? "+" : "") + percent + "%";
    }
    dailyData.push({ name: dStr, visits: count, change });
    prev = count;
  }

  const monthlyData: { name: string; total: number }[] = [];
  // Trả về 3 tháng (tháng hiện tại và 2 tháng trước)
  for (let i = 2; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
    const count = logs.filter(l => l.createdAt >= month && l.createdAt < nextMonth).length;
    monthlyData.push({
      name: `Tháng ${month.getMonth() + 1}`,
      total: count
    });
  }

  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthCount = logs.filter(l => l.createdAt >= prevMonth && l.createdAt < prevMonthEnd).length;
  const growth = prevMonthCount === 0 ? 0 : Math.round(((totalMonth - prevMonthCount) / prevMonthCount) * 100);

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayCount = logs.filter(l => l.createdAt >= yesterday && l.createdAt < startOfToday).length;
  const todayGrowth = yesterdayCount === 0 ? 0 : Math.round(((today - yesterdayCount) / yesterdayCount) * 100);

  res.json({
    totalMonth,
    today,
    growth,
    todayGrowth,
    dailyData,
    monthlyData
  });
}