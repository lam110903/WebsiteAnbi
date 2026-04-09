import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';

/**
 * POST /api/test/set-badge
 * Test endpoint to set user group/badge
 * Request body: { uid: "user_uid", group: "Admin|VIP|Moderator|Verified|Member" }
 */
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    
    const body = await req.json();
    const { uid, group } = body;

    if (!uid || !group) {
      return NextResponse.json(
        { error: 'Missing uid or group' },
        { status: 400 }
      );
    }

    const validGroups = ['Admin', 'VIP', 'Moderator', 'Verified', 'Member'];
    if (!validGroups.includes(group)) {
      return NextResponse.json(
        { error: `Invalid group. Allowed: ${validGroups.join(', ')}` },
        { status: 400 }
      );
    }

    const updated = await WebUser.findOneAndUpdate(
      { uid },
      { $set: { group } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    console.log(`[TEST/SET-BADGE] Updated user ${uid} group to ${group}`, updated);

    return NextResponse.json({
      success: true,
      message: `Set ${uid} group to ${group}`,
      user: updated,
    });
  } catch (error) {
    console.error('[TEST/SET-BADGE] Error:', error);
    return NextResponse.json(
      { error: 'Failed to set badge', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
