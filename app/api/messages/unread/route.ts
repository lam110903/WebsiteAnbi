import { NextResponse, NextRequest } from 'next/server';
import { getAuthUser } from '@/lib/firebaseAdmin';
import connectDB from '@/app/lib/mongodb';
import Message from '@/lib/models/message';

export async function GET(req: NextRequest) {
  try {
    const decoded = await getAuthUser(req);
    if (!decoded || !decoded.uid) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const uid = decoded.uid;
    await connectDB();
    const count = await Message.countDocuments({ to: uid, read: { $ne: true } });
    return NextResponse.json({ success: true, unread: count });
  } catch (err) {
    console.error('Unread count error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
