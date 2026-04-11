import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import connectDB from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';

interface DecodedToken {
  uid: string;
}

interface CreateCommentBody {
  postId: string;
  content: string;
  parentCommentId?: string;
  replyToName?: string;
  imageUrls?: string[];
}

interface DeleteCommentBody {
  commentId: string;
}

interface UpdateCommentBody {
  commentId: string;
  content: string;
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

export async function GET(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get('postId');
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 100);

    if (!postId) {
      return NextResponse.json(
        { error: 'postId is required' },
        { status: 400 }
      );
    }

    const admin = getAdmin();
    const db = getFirestore(admin);

    // Connect to MongoDB to fetch user badge data
    await connectDB();

    const snapshot = await db
      .collection('forumComments')
      .where('postId', '==', postId)
      .get();

    const allComments = await Promise.all(snapshot.docs.map(async (doc) => {
      const data = doc.data();
      const likedBy = data.likedBy || [];
      const createdAtDate = data.createdAt?.toDate?.();
      const updatedAtDate = data.updatedAt?.toDate?.();
      const isEdited = Boolean(
        data.isEdited ||
        (createdAtDate && updatedAtDate && updatedAtDate.getTime() > createdAtDate.getTime())
      );

      // Use stored badge if available, otherwise fetch from MongoDB
      let authorBadge = data.authorBadge || null;
      if (!authorBadge) {
        try {
          const webUser = await WebUser.findOne({ uid: data.authorUid }).lean();
          if (webUser?.group) {
            const groupLower = webUser.group.toLowerCase();
            
            if (groupLower.includes('vip member')) {
              authorBadge = 'vip_member';
            } else if (groupLower.includes('member plus')) {
              authorBadge = 'member_plus';
            } else {
              const groupToBadge: Record<string, string> = {
                'member': 'member',
                'vip': 'vip',
                'admin': 'admin',
                'moderator': 'moderator',
                'verified': 'verified',
              };
              authorBadge = groupToBadge[groupLower] || null;
            }
          }
        } catch {
          authorBadge = null;
        }
      }

      return {
        id: doc.id,
        postId: data.postId,
        parentCommentId: data.parentCommentId || null,
        authorUid: data.authorUid,
        authorName: data.authorName || 'Người dùng ẩn danh',
        authorAvatar: data.authorAvatar || null,
        authorBadge,
        content: data.content || '',
        replyToName: data.replyToName || null,
        imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        isEdited,
        likes: likedBy.length,
        liked: likedBy.includes(decodedToken.uid),
      };
    }));

    // Sort and organize into parent/reply structure
    const parentComments = allComments
      .filter((c) => !c.parentCommentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit)
      .map((parent) => ({
        ...parent,
        replies: allComments
          .filter((c) => c.parentCommentId === parent.id)
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
      }));

    return NextResponse.json({
      success: true,
      data: parentComments,
    });
  } catch (error) {
    console.error('[API/FORUM/COMMENTS] GET Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as CreateCommentBody;

    if (!body?.postId) {
      return NextResponse.json(
        { error: 'postId is required' },
        { status: 400 }
      );
    }

    const normalizedImageUrls = Array.isArray(body.imageUrls)
      ? body.imageUrls.filter((url) => typeof url === 'string' && url.trim().length > 0)
      : [];

    const trimmedContent = (body.content || '').trim();
    if (trimmedContent.length === 0 && normalizedImageUrls.length === 0) {
      return NextResponse.json(
        { error: 'Comment content or image is required' },
        { status: 400 }
      );
    }

    const admin = getAdmin();
    const db = getFirestore(admin);
    const auth = getAuth(admin);

    // Connect to MongoDB to fetch user badge data
    await connectDB();

    // Get user info
    const userRecord = await auth.getUser(decodedToken.uid);

    // Get user badge from MongoDB WebUser
    let userBadge: string | null = null;
    try {
      const webUser = await WebUser.findOne({ uid: decodedToken.uid }).lean();
      
      if (webUser?.group) {
        const groupLower = webUser.group.toLowerCase();
        
        // Check for multi-word groups first
        if (groupLower.includes('vip member')) {
          userBadge = 'vip_member';
        } else if (groupLower.includes('member plus')) {
          userBadge = 'member_plus';
        } else {
          // Single-word group mapping
          const groupToBadge: Record<string, string> = {
            'member': 'member',
            'vip': 'vip',
            'admin': 'admin',
            'moderator': 'moderator',
            'verified': 'verified',
          };
          userBadge = groupToBadge[groupLower] || null;
        }
      }
    } catch {
      // Ignore error if WebUser not found
      userBadge = null;
    }

    // Verify post exists
    const postRef = db.collection('forumPosts').doc(body.postId);
    const postDoc = await postRef.get();

    if (!postDoc.exists) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    // Create comment
    const now = new Date();
    const commentRef = db.collection('forumComments').doc();

    let parentCommentData: Record<string, unknown> | null = null;

    // If this is a reply, verify parent comment exists
    if (body.parentCommentId) {
      const parentCommentRef = db.collection('forumComments').doc(body.parentCommentId);
      const parentCommentDoc = await parentCommentRef.get();

      if (!parentCommentDoc.exists) {
        return NextResponse.json(
          { error: 'Parent comment not found' },
          { status: 404 }
        );
      }

      parentCommentData = parentCommentDoc.data() as Record<string, unknown>;
      if (parentCommentData?.postId !== body.postId) {
        return NextResponse.json(
          { error: 'Parent comment does not belong to this post' },
          { status: 400 }
        );
      }
    }

    const normalizedReplyToName = body.replyToName?.trim() || '';
    const contentWithMention = body.parentCommentId && normalizedReplyToName
      ? (trimmedContent && trimmedContent.startsWith(`@${normalizedReplyToName}`)
        ? trimmedContent
        : trimmedContent ? `@${normalizedReplyToName} ${trimmedContent}` : '')
      : trimmedContent;

    await commentRef.set({
      postId: body.postId,
      parentCommentId: body.parentCommentId || null,
      replyToName: normalizedReplyToName || null,
      authorUid: decodedToken.uid,
      authorName: userRecord.displayName || 'Người dùng ẩn danh',
      authorAvatar: userRecord.photoURL || null,
      authorBadge: userBadge || null,
      content: contentWithMention,
      imageUrls: normalizedImageUrls,
      createdAt: now,
      updatedAt: now,
      isEdited: false,
    });

    const postData = postDoc.data() as Record<string, unknown> | undefined;
    const postTitle = typeof postData?.title === 'string' ? postData.title : 'bài viết của bạn';

    // Notify post owner when someone comments on their post.
    if (!body.parentCommentId) {
      const postAuthorUid = typeof postData?.authorUid === 'string' ? postData.authorUid : '';
      if (postAuthorUid && postAuthorUid !== decodedToken.uid) {
        await db.collection('forumNotifications').add({
          type: 'post_comment',
          recipientUid: postAuthorUid,
          actorUid: decodedToken.uid,
          actorName: userRecord.displayName || 'Một người dùng',
          actorAvatar: userRecord.photoURL || null,
          postId: body.postId,
          postTitle,
          commentId: commentRef.id,
          isRead: false,
          createdAt: now,
        });
      }
    }

    // Notify parent comment owner when someone replies to their comment.
    if (body.parentCommentId && parentCommentData) {
      const parentAuthorUid = typeof parentCommentData.authorUid === 'string' ? parentCommentData.authorUid : '';
      if (parentAuthorUid && parentAuthorUid !== decodedToken.uid) {
        await db.collection('forumNotifications').add({
          type: 'comment_reply',
          recipientUid: parentAuthorUid,
          actorUid: decodedToken.uid,
          actorName: userRecord.displayName || 'Một người dùng',
          actorAvatar: userRecord.photoURL || null,
          postId: body.postId,
          postTitle,
          commentId: body.parentCommentId,
          isRead: false,
          createdAt: now,
        });
      }
    }

    // Increment comment count on post (keep both fields in sync for backward compatibility)
    const currentCommentCount = Number(postDoc.data()?.commentCount ?? postDoc.data()?.comments ?? 0);
    const nextCommentCount = currentCommentCount + 1;
    await postRef.update({
      commentCount: nextCommentCount,
      comments: nextCommentCount,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: commentRef.id,
        postId: body.postId,
        parentCommentId: body.parentCommentId || null,
        replyToName: normalizedReplyToName || null,
        authorUid: decodedToken.uid,
        authorName: userRecord.displayName || 'Người dùng ẩn danh',
        authorAvatar: userRecord.photoURL || null,
        authorBadge: userBadge || null,
        content: contentWithMention,
        imageUrls: normalizedImageUrls,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        isEdited: false,
        likes: 0,
        liked: false,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/COMMENTS] POST Error:', error);
    return NextResponse.json(
      { error: 'Failed to create comment', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as DeleteCommentBody;

    if (!body?.commentId) {
      return NextResponse.json(
        { error: 'commentId is required' },
        { status: 400 }
      );
    }

    const admin = getAdmin();
    const db = getFirestore(admin);

    const commentRef = db.collection('forumComments').doc(body.commentId);
    const commentDoc = await commentRef.get();

    if (!commentDoc.exists) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      );
    }

    const commentData = commentDoc.data();

    // Verify ownership
    if (commentData?.authorUid !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this comment' },
        { status: 403 }
      );
    }

    // Delete comment
    await commentRef.delete();

    // Decrement comment count on post (keep both fields in sync)
    const postRef = db.collection('forumPosts').doc(commentData.postId);
    const postDoc = await postRef.get();

    if (postDoc.exists) {
      const currentCommentCount = Number(postDoc.data()?.commentCount ?? postDoc.data()?.comments ?? 1);
      const nextCommentCount = Math.max(0, currentCommentCount - 1);
      await postRef.update({
        commentCount: nextCommentCount,
        comments: nextCommentCount,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: body.commentId,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/COMMENTS] DELETE Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete comment', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const decodedToken = await verifyUser(req);
    if (!decodedToken) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as UpdateCommentBody;
    if (!body?.commentId || !body?.content) {
      return NextResponse.json(
        { error: 'commentId and content are required' },
        { status: 400 }
      );
    }

    const trimmedContent = body.content.trim();
    if (!trimmedContent) {
      return NextResponse.json(
        { error: 'Comment content cannot be empty' },
        { status: 400 }
      );
    }

    const admin = getAdmin();
    const db = getFirestore(admin);
    const commentRef = db.collection('forumComments').doc(body.commentId);
    const commentDoc = await commentRef.get();

    if (!commentDoc.exists) {
      return NextResponse.json(
        { error: 'Comment not found' },
        { status: 404 }
      );
    }

    const commentData = commentDoc.data();
    if (commentData?.authorUid !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'You do not have permission to update this comment' },
        { status: 403 }
      );
    }

    const normalizedReplyToName = commentData?.replyToName?.trim() || '';
    const contentWithMention = normalizedReplyToName
      ? (trimmedContent.startsWith(`@${normalizedReplyToName}`)
        ? trimmedContent
        : `@${normalizedReplyToName} ${trimmedContent}`)
      : trimmedContent;

    const now = new Date();
    await commentRef.update({
      content: contentWithMention,
      updatedAt: now,
      isEdited: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: body.commentId,
        content: contentWithMention,
        updatedAt: now.toISOString(),
        isEdited: true,
      },
    });
  } catch (error) {
    console.error('[API/FORUM/COMMENTS] PUT Error:', error);
    return NextResponse.json(
      { error: 'Failed to update comment', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
