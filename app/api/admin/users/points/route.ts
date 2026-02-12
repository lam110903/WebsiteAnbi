import { NextResponse } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { userId, amount } = body || {};

    if (!userId || typeof amount !== 'number' || amount === 0) {
      return NextResponse.json({ error: 'Missing or invalid userId/amount' }, { status: 400 });
    }

    // Use uid as string key
    const uid = String(userId);

    // Kiểm tra điểm hiện tại nếu là trừ điểm
    if (amount < 0) {
      const user = await WebUser.findOne({ uid }).lean();
      if (!user || (user.points || 0) < Math.abs(amount)) {
        return NextResponse.json({ error: 'Insufficient points' }, { status: 400 });
      }
    }

    // Cập nhật điểm
    const updated = await WebUser.findOneAndUpdate(
      { uid },
      { $inc: { points: amount } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({ success: true, user: updated });
  } catch (err) {
    console.error('Points API error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
