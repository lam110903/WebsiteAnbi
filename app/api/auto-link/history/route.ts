import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import { getAuthUser } from '@/lib/firebaseAdmin';
import AutoLink from '@/lib/models/autoLink';

export async function GET(req: NextRequest) {
  try {
    const r = req;
    const authUser = await getAuthUser(r);
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const pageSize = parseInt(url.searchParams.get('pageSize') || '5', 10);

    const filter = { userId: authUser.uid };
    const total = await AutoLink.countDocuments(filter);
    const docs = await AutoLink.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    return NextResponse.json({ success: true, data: docs, meta: { total, page, pageSize } });
  } catch (err) {
    console.error('Failed to fetch auto-link history:', err);
    return NextResponse.json({ error: 'Không thể lấy lịch sử' }, { status: 500 });
  }
}
