import { NextRequest, NextResponse } from 'next/server';
import { sendTopupStatusEmail } from '@/lib/emailTopupService';
import dbConnect from '@/lib/mongodb';
import Topup from '@/lib/models/topup';
import WebUser from '@/lib/models/webUser';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  await dbConnect();
  try {
    // Lấy thông tin topup từ DB
    const topup = await Topup.findById(idStr);
    if (!topup) {
      return NextResponse.json({ error: 'Topup not found' }, { status: 404 });
    }
    // Lấy email user từ WebUser
    const user = await WebUser.findOne({ uid: topup.userId });
    if (!user || !user.email) {
      return NextResponse.json({ error: 'No email found for this topup' }, { status: 400 });
    }
    await sendTopupStatusEmail({
      email: user.email,
      amount: topup.amount,
      serial: topup.serial,
      code: topup.code,
      status: topup.status,
      createdAt: topup.createdAt ? topup.createdAt.toISOString() : undefined,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
