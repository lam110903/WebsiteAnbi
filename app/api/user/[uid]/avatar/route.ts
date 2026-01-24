import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import User from '@/lib/models/webUser';
import getAdmin from '@/lib/firebaseAdmin';

export async function PUT(req: NextRequest, context: { params: Promise<{ uid: string }> }) {
  await dbConnect();
  const { photoURL } = await req.json();
  if (!photoURL) return NextResponse.json({ error: 'No photoURL provided' }, { status: 400 });
  const { uid } = await context.params;
  let user = await User.findOne({ uid });
  if (!user) {
    // Lấy thông tin user từ Firebase Admin
    try {
      const adminApp = getAdmin();
      console.log('Check Firebase Admin getUser uid:', uid);
      const fbUser = await adminApp.auth().getUser(uid);
      user = await User.create({
        uid: fbUser.uid,
        email: fbUser.email || '',
        photoURL,
        group: 'Member',
        balance: 0,
        totalRecharged: 0,
        points: 0,
      });
    } catch (err) {
      console.error('Firebase Admin getUser error:', err);
      return NextResponse.json({ error: 'User not found in Firebase', uid, firebaseError: String(err) }, { status: 404 });
    }
  } else {
    user.photoURL = photoURL;
    await user.save();
  }
  return NextResponse.json({ success: true, user });
}
