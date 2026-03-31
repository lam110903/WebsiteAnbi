import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/app/lib/mongodb'
import User from '@/lib/models/webUser'
import getAdmin from '@/lib/firebaseAdmin'

export async function GET(req: NextRequest, { params }: { params: Promise<{ uid: string }> | { uid: string } }) {
  try {
    await dbConnect()
    
    const resolvedParams = await Promise.resolve(params)
    const uid = resolvedParams?.uid
    console.log(`Profile GET request for uid: ${uid}`)
    
    // Validate uid format
    if (!uid) {
      console.warn('No uid provided in params:', params)
      return NextResponse.json({ success: false, error: 'Invalid user ID' }, { status: 400 })
    }
    
    const user = await User.findOne({ uid })
    
    if (!user) {
      console.log(`User not found: ${uid}`)
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }
    
    // If DB is missing photoURL or displayName, try to fetch from Firebase Auth
    let photoURL = user.photoURL || '';
    let displayName = user.displayName || user.nickname || '';
    if (!photoURL || !displayName) {
      try {
        const adminApp = getAdmin();
        const fbUser = await adminApp.auth().getUser(uid);
        if (fbUser) {
          if (!photoURL && fbUser.photoURL) photoURL = String(fbUser.photoURL || '');
          if (!displayName && fbUser.displayName) displayName = String(fbUser.displayName || '');
        }
      } catch (err) {
        console.debug('Could not fetch Firebase user for fallback', err);
      }
    }

    console.log(`Profile loaded for uid: ${uid}`)
    
    return NextResponse.json({
      success: true,
      profile: {
        displayName: displayName || '',
        nickname: user.nickname || '',
        introduction: user.introduction || '',
        skills: Array.isArray(user.skills) ? user.skills : [],
        phoneNumber: user.phoneNumber || '',
        dateOfBirth: user.dateOfBirth || '',
        gender: user.gender || '',
        address: user.address || '',
        group: user.group || 'Member',
        trustLevel: typeof user.trustLevel === 'number' ? user.trustLevel : 100,
        photoURL: photoURL || '',
      },
    })
  } catch (error) {
    console.error('Profile GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to load profile' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ uid: string }> | { uid: string } }) {
  try {
    console.log('=== PUT /api/user/[uid]/profile ===')
    console.log('Raw params:', params)
    
    await dbConnect()
    
    const resolvedParams = await Promise.resolve(params)
    const uid = resolvedParams?.uid
    console.log(`1. Profile PUT request for uid: ${uid}`)
    
    // Validate uid format
    if (!uid) {
      console.warn('2. FAIL: No uid provided in params:', params)
      return NextResponse.json({ success: false, error: 'Invalid user ID' }, { status: 400 })
    }
    
    console.log('2. UID valid:', uid)
    
    let body
    try {
      body = await req.json()
      console.log('3. Request body parsed:', body)
    } catch (parseErr) {
      console.error('3. FAIL: Failed to parse request body:', parseErr)
      return NextResponse.json({ success: false, error: 'Invalid request body' }, { status: 400 })
    }
    
    const { displayName, nickname, introduction, skills, phoneNumber, dateOfBirth, gender, address } = body
    
    console.log('4. Parsed fields:', { displayName, nickname, introduction, skills, phoneNumber, dateOfBirth, gender, address })

    const normalizedSkills = Array.isArray(skills)
      ? skills
          .map((skill) => String(skill || '').trim())
          .filter((skill) => skill.length > 0)
      : []
    
    // Validate required field
    if (!displayName || displayName.trim() === '') {
      console.warn('5. FAIL: Display name validation failed:', { displayName, type: typeof displayName })
      return NextResponse.json({ success: false, error: 'Display name is required' }, { status: 400 })
    }
    
    console.log('5. Display name valid:', displayName)
    console.log('6. Profile update for uid: ${uid}')
    
    // Find and update user, create if not exist
    const user = await User.findOneAndUpdate(
      { uid },
      {
        uid,
        displayName: displayName?.trim() || '',
        nickname: nickname?.trim() || '',
        introduction: introduction?.trim() || '',
        skills: normalizedSkills,
        phoneNumber: phoneNumber?.trim() || '',
        dateOfBirth: dateOfBirth?.trim() || '',
        gender: gender?.trim() || '',
        address: address?.trim() || '',
      },
      { new: true, upsert: true }
    )
    
    console.log('7. Profile updated successfully for uid: ${uid}', user)
    
    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      profile: {
        displayName: user.displayName || '',
        nickname: user.nickname || '',
        introduction: user.introduction || '',
        skills: Array.isArray(user.skills) ? user.skills : [],
        phoneNumber: user.phoneNumber || '',
        dateOfBirth: user.dateOfBirth || '',
        gender: user.gender || '',
        address: user.address || '',
        group: user.group || 'Member',
        trustLevel: typeof user.trustLevel === 'number' ? user.trustLevel : 100,
        photoURL: user.photoURL || '',
      },
    })
  } catch (error) {
    console.error('X. Profile PUT error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update profile' }, { status: 500 })
  }
}
