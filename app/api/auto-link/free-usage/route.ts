import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import { getAuthUser } from '@/lib/firebaseAdmin';
import AutoLink from '@/lib/models/autoLink';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const uid = auth.uid;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start);
    end.setDate(start.getDate() + 1);

    const count = await AutoLink.countDocuments({ userId: uid, planType: 'starter', createdAt: { $gte: start, $lt: end } });

    return NextResponse.json({ success: true, count });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed';
    console.error('free-usage error', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
