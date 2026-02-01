import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/app/lib/mongodb'
import User from '@/lib/models/webUser'
import { getAdmin } from '@/lib/firebaseAdmin'

export async function GET(req: NextRequest, { params }: { params: Promise<{ uid: string }> | { uid: string } }) {
  try {
    await dbConnect()
    
    const resolvedParams = await Promise.resolve(params)
    const uid = resolvedParams?.uid
    console.log('GET user request for uid:', uid)
    
    if (!uid) {
      return NextResponse.json({ success: false, error: 'Invalid user ID' }, { status: 400 })
    }
    
    const user = await User.findOne({ uid })
    console.log('User found:', user ? { uid: user.uid, photoURL: user.photoURL, email: user.email } : 'NOT_FOUND')
    
    if (!user) {
      console.log('User not found, attempting to create from Firebase')
      // Try to get user from Firebase Admin
      try {
        const adminApp = getAdmin()
        const fbUser = await adminApp.auth().getUser(uid)
        console.log('Firebase user found:', { uid: fbUser.uid, email: fbUser.email })
        
        const newUser = await User.create({
          uid: fbUser.uid,
          email: fbUser.email || '',
          photoURL: '',
          group: 'Member',
          balance: 0,
          totalRecharged: 0,
          points: 0,
        })
        console.log('New user created:', { uid: newUser.uid, photoURL: newUser.photoURL })
        
        return NextResponse.json({
          success: true,
          uid: newUser.uid,
          balance: newUser.balance || 0,
          points: newUser.points || 0,
          totalRecharged: newUser.totalRecharged || 0,
          photoURL: newUser.photoURL || '',
        })
      } catch (fbErr) {
        console.error('Firebase user not found:', fbErr)
        return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
      }
    }
    
    console.log('Returning user data:', { uid: user.uid, photoURL: user.photoURL })
    return NextResponse.json({
      success: true,
      uid: user.uid,
      balance: user.balance || 0,
      points: user.points || 0,
      totalRecharged: user.totalRecharged || 0,
      photoURL: user.photoURL || '',
    })
  } catch (err) {
    console.error('GET user error:', err)
    return NextResponse.json({ success: false, error: 'Failed to fetch user' }, { status: 500 })
  }
}
