
import connectDB from '@/lib/mongodb';
import Topup from '@/lib/models/topup';
import WebUser from '@/lib/models/webUser';
import { NextResponse } from 'next/server';

export async function GET(_req: Request, context: { params: { id: string } } | Promise<{ params: { id: string } }>) {
  await connectDB();
  const ctx = await context as { params: { id: string } };
  const { id } = ctx.params;
  const topup = await Topup.findById(id).lean();
  if (!topup) return NextResponse.json({ error: 'Not found', id }, { status: 404 });
  // Nếu topup có trường email thì trả về luôn
  if (topup.email) {
    return NextResponse.json({ email: topup.email, from: 'topup', id });
  }
  // Nếu không, lấy theo userId
  if (topup.userId) {
    const user = await WebUser.findOne({ uid: topup.userId }).lean();
    if (user && user.email) {
      return NextResponse.json({ email: user.email, from: 'user', id });
    }
  }
  // Không có email
  return NextResponse.json({ email: '', from: 'none', id });
}
