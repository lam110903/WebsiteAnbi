import { NextResponse } from 'next/server';
import { adminAuth } from '@/app/lib/firebaseAdmin';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';

export async function GET() {
  try {
    // get auth users from firebase admin
    const list = await adminAuth.listUsers();
    const users = list.users.map(u => ({
      id: u.uid,
      name: u.displayName || '(Chưa đặt tên)',
      email: u.email || '',
      avatar: u.photoURL || '',
      lastLogin: u.metadata.lastSignInTime || '',
    }));

    // connect mongo and fetch web user data
    await connectDB();
    const uids = users.map(u => u.id);
    const webUsers = await WebUser.find({ uid: { $in: uids } }).lean();
    const mapWeb = new Map(webUsers.map(w => [w.uid, w]));

    const merged = users.map(u => {
      const w = mapWeb.get(u.id);
      const avatar = (typeof w?.photoURL === 'string' && w.photoURL.trim())
        ? w.photoURL.trim()
        : u.avatar;
      return {
        ...u,
        avatar,
        photoURL: avatar,
        balance: w ? w.balance : 0,
        totalRecharged: w ? w.totalRecharged : 0,
        group: w ? w.group : 'Member',
        points: w ? w.points : 0,
        trustLevel: typeof w?.trustLevel === 'number' ? w.trustLevel : 100,
      };
    });

    return NextResponse.json({ success: true, users: merged });
  } catch (err) {
    console.error('List users error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
