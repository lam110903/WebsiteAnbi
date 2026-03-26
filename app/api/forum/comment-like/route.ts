import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface DecodedToken {
  uid: string;
}

interface LikeCommentBody {
  commentId: string;
}

const verifyUser = async (req: NextRequest): Promise<DecodedToken | null> => {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }

  const idToken = authHeader.substring(7);
  const admin = getAdmin();
  const auth = getAuth(admin);

  try {
    return (await auth.verifyIdToken(idToken)) as DecodedToken;
  } catch {
    return null;
  }
};

export async function POST(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as LikeCommentBody;

    if (!body?.commentId) {
      return NextResponse.json(
        { error: 'commentId is required' },
        { status: 400 }
      );
    }

    const admin = getAdmin();
    const db = getFirestore(admin);
    const auth = getAuth(admin);

    const commentRef = db.collection('forumComments').doc(body.commentId);
    const commentDoc = await commentRef.get();

    if (!commentDoc.exists) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      );
    }

    const commentData = commentDoc.data();
    const likedBy = commentData?.likedBy || [];
    const currentIndex = likedBy.indexOf(decodedToken.uid);
    const isLiked = currentIndex !== -1;
    
    let updatedLikedBy: string[];
    if (isLiked) {
      // Unlike
      updatedLikedBy = likedBy.filter((uid: string) => uid !== decodedToken.uid);
    } else {
      // Like
      updatedLikedBy = [...likedBy, decodedToken.uid];
    }

    await commentRef.update({
      likedBy: updatedLikedBy,
      likes: updatedLikedBy.length,
    });

    // Notify comment owner when someone likes their comment.
    if (!isLiked) {
      const commentOwnerUid = typeof commentData?.authorUid === 'string' ? commentData.authorUid : '';
      if (commentOwnerUid && commentOwnerUid !== decodedToken.uid) {
        const actorRecord = await auth.getUser(decodedToken.uid);
        const postTitle = typeof commentData?.postTitle === 'string' ? commentData.postTitle : 'bài viết';
        await db.collection('forumNotifications').add({
          type: 'comment_like',
          recipientUid: commentOwnerUid,
          actorUid: decodedToken.uid,
          actorName: actorRecord.displayName || 'Một người dùng',
          actorAvatar: actorRecord.photoURL || null,
          postId: typeof commentData?.postId === 'string' ? commentData.postId : '',
          postTitle,
          commentId: body.commentId,
          isRead: false,
          createdAt: new Date(),
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        id: body.commentId,
        likes: updatedLikedBy.length,
        liked: !isLiked,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/COMMENT-LIKE] POST Error:', error);
    return NextResponse.json(
      { error: 'Failed to like comment', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
