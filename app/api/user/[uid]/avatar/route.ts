import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import User from '@/lib/models/webUser';
import getAdmin from '@/lib/firebaseAdmin';

export async function PUT(req: NextRequest, context: { params: Promise<{ uid: string }> }) {
  try {
    await dbConnect();
    const { photoURL } = await req.json();
    if (!photoURL) return NextResponse.json({ success: false, error: 'No photoURL provided' }, { status: 400 });
    const { uid } = await context.params;
    
    console.log('Avatar update request:', { uid, photoURL });
    
    let user = await User.findOne({ uid });
    console.log('User before update:', user ? { uid: user.uid, currentPhotoURL: user.photoURL } : 'NOT_FOUND');
    
    if (!user) {
      // Lấy thông tin user từ Firebase Admin
      try {
        const adminApp = getAdmin();
        console.log('Check Firebase Admin getUser uid:', uid);
        const fbUser = await adminApp.auth().getUser(uid);
        user = await User.create({
          uid: fbUser.uid,
          email: fbUser.email || '',
          photoURL: photoURL,
          group: 'Member',
          balance: 0,
          totalRecharged: 0,
          points: 0,
        });
        console.log('New user created with avatar:', { uid: user.uid, photoURL: user.photoURL });
      } catch (err) {
        console.error('Firebase Admin getUser error:', err);
        return NextResponse.json({ success: false, error: 'User not found in Firebase', uid, firebaseError: String(err) }, { status: 404 });
      }
    } else {
      console.log('Updating existing user photoURL:', { from: user.photoURL, to: photoURL });
      user.photoURL = photoURL;
      const savedUser = await user.save();
      console.log('User saved:', { uid: savedUser.uid, photoURL: savedUser.photoURL });
      
      // Verify the save
      const verifyUser = await User.findOne({ uid });
      console.log('Verified user from DB after save:', { uid: verifyUser?.uid, photoURL: verifyUser?.photoURL });
      user = verifyUser;
    }
    
    console.log('Final user data:', { uid: user.uid, photoURL: user.photoURL });
    
    return NextResponse.json({ 
      success: true, 
      user: {
        uid: user.uid,
        photoURL: user.photoURL,
        email: user.email,
      }
    });
  } catch (err) {
    console.error('Avatar PUT error:', err);
    return NextResponse.json({ success: false, error: 'Failed to update avatar', errorDetails: String(err) }, { status: 500 });
  }
}
