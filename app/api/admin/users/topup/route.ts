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

    // Kiểm tra số dư nếu là trừ tiền
    if (amount < 0) {
      const user = await WebUser.findOne({ uid }).lean();
      if (!user || (user.balance || 0) < Math.abs(amount)) {
        return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
      }
    }

    // Chỉ cộng vào totalRecharged nếu là nạp tiền (amount > 0)
    const updateFields = amount > 0
      ? { $inc: { balance: amount, totalRecharged: amount } }
      : { $inc: { balance: amount } };

    const updated = await WebUser.findOneAndUpdate(
      { uid },
      updateFields,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({ success: true, user: updated });
  } catch (err) {
    console.error('Topup API error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
