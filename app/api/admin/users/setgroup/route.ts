import { NextResponse } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { userId, group } = body || {};

    if (!userId || !group) {
      return NextResponse.json({ error: 'Missing userId or group' }, { status: 400 });
    }

    const uid = String(userId);

    const updated = await WebUser.findOneAndUpdate(
      { uid },
      { $set: { group } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({ success: true, user: updated });
  } catch (err) {
    console.error('SetGroup API error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
