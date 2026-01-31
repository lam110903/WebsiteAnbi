import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';

export async function POST(req: NextRequest) {
  await dbConnect();
  const { uid, email } = await req.json();
  if (!uid || !email) {
    return NextResponse.json({ error: 'Missing uid or email' }, { status: 400 });
  }
  // Cập nhật email cho user, nếu chưa có thì tạo mới
  await WebUser.findOneAndUpdate(
    { uid },
    { email },
    { upsert: true, new: true }
  );
  return NextResponse.json({ success: true });
}
