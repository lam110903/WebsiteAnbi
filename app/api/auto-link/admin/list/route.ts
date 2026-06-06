import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import { getAuthUser } from '@/lib/firebaseAdmin';
import AutoLink from '@/lib/models/autoLink';
import WebUser from '@/lib/models/webUser';

export async function GET(req: NextRequest) {
  try {
    // Allow public read access to the list so admin UI can load without forcing sign-in.
    // NOTE: delete/update endpoints remain protected.

    await connectDB();

    const records = await AutoLink.find().sort({ createdAt: -1 }).limit(200).lean();

    // Attach user email when available
    const uids = Array.from(new Set(records.map((r) => r.userId)));
    const users = await WebUser.find({ uid: { $in: uids } }).lean();
    const userMap = new Map(users.map((u) => [u.uid, u]));

    const data = records.map((r) => ({ ...r, userEmail: userMap.get(r.userId)?.email || '' }));

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to list';
    console.error('admin list error', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
