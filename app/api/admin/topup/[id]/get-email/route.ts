
import connectDB from '@/lib/mongodb';
import Topup from '@/lib/models/topup';
import WebUser from '@/lib/models/webUser';
import { NextResponse, NextRequest } from 'next/server';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  const topup = await Topup.findById(idStr).lean();
  if (!topup) return NextResponse.json({ error: 'Not found', id: idStr }, { status: 404 });
  // Nếu topup có trường email thì trả về luôn
  if (topup.email) {
    return NextResponse.json({ email: topup.email, from: 'topup', id: idStr });
  }
  // Nếu không, lấy theo userId
  if (topup.userId) {
    const user = await WebUser.findOne({ uid: topup.userId }).lean();
    if (user && user.email) {
      return NextResponse.json({ email: user.email, from: 'user', id: idStr });
    }
  }
  // Không có email
  return NextResponse.json({ email: '', from: 'none', id: idStr });
}
