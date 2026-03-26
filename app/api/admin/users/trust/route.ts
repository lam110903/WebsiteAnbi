import { NextResponse } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';

const clampTrustLevel = (value: number) => Math.max(0, Math.min(100, value));

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();
    const { userId, delta } = body || {};

    if (!userId || typeof delta !== 'number' || delta === 0) {
      return NextResponse.json({ error: 'Missing or invalid userId/delta' }, { status: 400 });
    }

    const uid = String(userId);

    const existing = await WebUser.findOne({ uid }).lean();
    const currentTrustLevel = typeof existing?.trustLevel === 'number' ? existing.trustLevel : 100;
    const nextTrustLevel = clampTrustLevel(currentTrustLevel + delta);

    const updated = await WebUser.findOneAndUpdate(
      { uid },
      { $set: { trustLevel: nextTrustLevel } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({ success: true, user: updated, trustLevel: nextTrustLevel });
  } catch (err) {
    console.error('Trust API error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
