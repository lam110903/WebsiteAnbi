import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/app/lib/mongodb'
import User from '@/lib/models/webUser'

export async function GET(req: NextRequest, { params }: { params: { uid: string } }) {
  await dbConnect()
  const user = await User.findOne({ uid: params.uid })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  return NextResponse.json({
    uid: user.uid,
    balance: user.balance || 0,
    points: user.points || 0,
    totalRecharged: user.totalRecharged || 0,
    photoURL: user.photoURL || '',
  })
}
