import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import connectDB from '@/lib/mongodb';
import { isValidAdminSession } from '@/lib/adminSession';
import AutoLink from '@/lib/models/autoLink';

export async function POST() {
  const cookieStore = await cookies();
  if (!isValidAdminSession(cookieStore.get('admin_session')?.value)) {
    return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 401 });
  }

  try {
    await connectDB();
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await AutoLink.deleteMany({ createdAt: { $lt: cutoff } });

    return NextResponse.json({ success: true, deletedCount: result.deletedCount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete expired orders';
    console.error('admin delete expired auto-link orders error', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
