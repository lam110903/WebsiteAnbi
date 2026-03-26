import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface DecodedToken {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

/**
 * PUT /api/forum/posts/update-author-avatar
 * Update avatar for all posts by current user
 */
export async function PUT(req: NextRequest) {
  try {
    // 1. Verify authentication
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const idToken = authHeader.substring(7);
    const admin = getAdmin();
    const auth = getAuth(admin);

    let decodedToken: DecodedToken;
    try {
      decodedToken = (await auth.verifyIdToken(idToken)) as DecodedToken;
    } catch (authError) {
      console.error('[API/FORUM/POSTS/UPDATE-AVATAR] Token verification failed:', authError);
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // 2. Get request body with new avatar
    const body = await req.json();
    const { photoURL, displayName } = body;

    if (!photoURL) {
      return NextResponse.json(
        { error: 'photoURL is required' },
        { status: 400 }
      );
    }

    // 3. Update all posts by this user
    const db = getFirestore(admin);
    const postsSnapshot = await db
      .collection('forumPosts')
      .where('authorUid', '==', decodedToken.uid)
      .get();

    const batch = db.batch();
    let updatedCount = 0;

    postsSnapshot.docs.forEach((doc) => {
      batch.update(doc.ref, {
        authorAvatar: photoURL,
        ...(displayName && { authorName: displayName }),
        updatedAt: new Date(),
      });
      updatedCount++;
    });

    await batch.commit();

    console.log(`[API/FORUM/POSTS/UPDATE-AVATAR] Updated ${updatedCount} posts for user ${decodedToken.uid}`);

    return NextResponse.json(
      {
        success: true,
        message: `Updated avatar for ${updatedCount} posts`,
        updatedCount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[API/FORUM/POSTS/UPDATE-AVATAR] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update posts', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
