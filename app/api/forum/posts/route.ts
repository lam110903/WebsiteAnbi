import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Query, DocumentData, CollectionReference } from 'firebase-admin/firestore';
import connectDB from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';

interface PostData {
  title: string;
  content: string;
  category: string;
  prefix: string;
  imageUrls?: string[];
}

interface DecodedToken {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}

interface LikeRequestBody {
  id: string;
  action?: 'like' | 'unlike' | 'toggle';
}

/**
 * GET /api/forum/posts
 * Retrieve forum posts with optional filtering
 */
export async function GET(req: NextRequest) {
  try {
    const admin = getAdmin();
    const db = getFirestore(admin);
    
    // Connect to MongoDB to fetch user badge data
    await connectDB();
    
    // Get query parameters for filtering
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);
    const offset = Math.max(Number(searchParams.get('offset')) || 0, 0);

    let query: Query<DocumentData> | CollectionReference<DocumentData> = db.collection('forumPosts');

    if (category && category !== 'all') {
      query = db.collection('forumPosts').where('category', '==', category);
    }

    const snapshot = await (query as Query<DocumentData> | CollectionReference<DocumentData>)
      .orderBy('createdAt', 'desc')
      .limit(limit + 1)
      .offset(offset)
      .get();

    const posts = await Promise.all(snapshot.docs.map(async (doc) => {
      const data = doc.data();
      const storedCommentCount = Number(data.commentCount ?? data.comments ?? 0);

      let commentCount = storedCommentCount;
      if (commentCount <= 0) {
        const commentSnapshot = await db
          .collection('forumComments')
          .where('postId', '==', doc.id)
          .get();
        commentCount = commentSnapshot.size;
      }

      // Fetch user badge from MongoDB WebUser
      let badge: string | null = null;
      try {
        const webUser = await WebUser.findOne({ uid: data.authorUid }).lean();
        console.log(`[API/FORUM/POSTS] User ${data.authorUid} - group: ${webUser?.group}`);
        
        if (webUser?.group) {
          // Map group to badge - case insensitive
          const groupLower = webUser.group.toLowerCase();
          
          // Check for multi-word groups first
          if (groupLower.includes('vip member')) {
            badge = 'vip_member';
          } else if (groupLower.includes('member plus')) {
            badge = 'member_plus';
          } else {
            // Single-word group mapping
            const groupToBadge: Record<string, string> = {
              'member': 'member',
              'vip': 'vip',
              'admin': 'admin',
              'moderator': 'moderator',
              'verified': 'verified',
            };
            badge = groupToBadge[groupLower] || null;
          }
          console.log(`[API/FORUM/POSTS] Mapped badge: ${badge}`);
        }
      } catch (err) {
        console.error(`[API/FORUM/POSTS] Error fetching badge for user ${data.authorUid}:`, err);
      }

      return {
        id: doc.id,
        title: data.title,
        content: data.content,
        category: data.category,
        prefix: data.prefix,
        imageUrls: data.imageUrls || [],
        author: {
          uid: data.authorUid,
          name: data.authorName || 'Anonymous',
          avatar: data.authorAvatar || null,
          badge,
        },
        createdAt: data.createdAt?.toDate?.() || new Date(),
        updatedAt: data.updatedAt?.toDate?.() || new Date(),
        likes: data.likes || 0,
        likedBy: data.likedBy || [],
        commentCount,
      };
    }));

    return NextResponse.json({
      success: true,
      data: posts,
      hasMore: snapshot.docs.length > limit,
    });
  } catch (error) {
    console.error('[API/FORUM/POSTS] GET Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch posts', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/forum/posts
 * Create a new forum post
 */
export async function POST(req: NextRequest) {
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
      console.error('[API/FORUM/POSTS] Token verification failed:', authError);
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // 2. Parse request body
    const body = await req.json();
    const { title, content, category, prefix, imageUrls } = body as PostData;

    // 3. Validate input
    if (!title?.trim()) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    if (!content?.trim()) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      );
    }

    if (!category) {
      return NextResponse.json(
        { error: 'Category is required' },
        { status: 400 }
      );
    }

    if (title.length > 200) {
      return NextResponse.json(
        { error: 'Title must be 200 characters or less' },
        { status: 400 }
      );
    }

    // 4. Create post document
    const db = getFirestore(admin);
    const now = new Date();
    const postData = {
      title: title.trim(),
      content: content.trim(),
      category,
      prefix: prefix || 'share',
      imageUrls: Array.isArray(imageUrls) ? imageUrls.slice(0, 4) : [],
      authorUid: decodedToken.uid,
      authorName: decodedToken.name || 'Anonymous',
      authorAvatar: decodedToken.picture || null,
      authorEmail: decodedToken.email,
      createdAt: now,
      updatedAt: now,
      likes: 0,
      likedBy: [],
      commentCount: 0,
      comments: 0,
      status: 'published',
      views: 0,
    };

    const docRef = await db.collection('forumPosts').add(postData);

    // 5. Return created post
    return NextResponse.json(
      {
        success: true,
        data: {
          id: docRef.id,
          ...postData,
          createdAt: postData.createdAt.toISOString(),
          updatedAt: postData.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API/FORUM/POSTS] POST Error:', error);
    return NextResponse.json(
      { error: 'Failed to create post', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/forum/posts/:id
 * Update an existing forum post
 */
export async function PUT(req: NextRequest) {
  try {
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
    } catch {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { id, title, content, category, prefix, imageUrls } = body as PostData & { id: string };

    if (!id) {
      return NextResponse.json(
        { error: 'Post ID is required' },
        { status: 400 }
      );
    }

    const db = getFirestore(admin);
    const postRef = db.collection('forumPosts').doc(id);
    const postDoc = await postRef.get();

    if (!postDoc.exists) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    const postData = postDoc.data();
    if (postData?.authorUid !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'You do not have permission to update this post' },
        { status: 403 }
      );
    }

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (title?.trim()) updateData.title = title.trim();
    if (content?.trim()) updateData.content = content.trim();
    if (category) updateData.category = category;
    if (prefix) updateData.prefix = prefix;
    if (Array.isArray(imageUrls)) updateData.imageUrls = imageUrls.slice(0, 4);

    await postRef.update(updateData);

    const updatedDoc = await postRef.get();
    return NextResponse.json({
      success: true,
      data: {
        id: updatedDoc.id,
        ...updatedDoc.data(),
        createdAt: updatedDoc.data()?.createdAt?.toDate?.()?.toISOString(),
        updatedAt: updatedDoc.data()?.updatedAt?.toDate?.()?.toISOString(),
      },
    });
  } catch (error) {
    console.error('[API/FORUM/POSTS] PUT Error:', error);
    return NextResponse.json(
      { error: 'Failed to update post', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/forum/posts/:id
 * Delete a forum post
 */
export async function DELETE(req: NextRequest) {
  try {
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
    } catch {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get('id');

    if (!postId) {
      return NextResponse.json(
        { error: 'Post ID is required' },
        { status: 400 }
      );
    }

    const db = getFirestore(admin);
    const postRef = db.collection('forumPosts').doc(postId);
    const postDoc = await postRef.get();

    if (!postDoc.exists) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }


    const postData = postDoc.data();
    // Cho phép admin xóa bất kỳ bài viết nào
    // Nếu là người dùng thường, chỉ cho xóa bài của mình
    let isAdmin = false;
    if (decodedToken && typeof decodedToken === 'object' && 'admin' in decodedToken) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      isAdmin = Boolean((decodedToken as Record<string, unknown>).admin);
    } else if (decodedToken && typeof decodedToken === 'object' && 'uid' in decodedToken) {
      // Nếu dùng Firebase custom claims
      const userRecord = await auth.getUser((decodedToken as { uid: string }).uid);
      isAdmin = Boolean(userRecord.customClaims && userRecord.customClaims.admin);
    }
    if (!isAdmin && postData?.authorUid !== decodedToken.uid) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this post' },
        { status: 403 }
      );
    }

    // Gửi notification cho chủ bài viết nếu bị xóa bởi admin hoặc người khác
    if (postData?.authorUid && postData.authorUid !== decodedToken.uid) {
      const notificationRef = db.collection('forumNotifications').doc();
      const notificationData = {
        type: 'post_deleted',
        recipientUid: postData.authorUid,
        actorUid: decodedToken.uid,
        actorName: decodedToken.name || decodedToken.email || 'Quản trị viên',
        actorAvatar: decodedToken.picture || null,
        postId: postId,
        postTitle: postData.title || '',
        message: `đã xóa bài viết của bạn: ${postData.title || 'bài viết'}`,
        isRead: false,
        createdAt: new Date(),
      };
      await notificationRef.set(notificationData);
      console.log('[DEBUG] Notification created:', notificationData);
    }

    await postRef.delete();

    return NextResponse.json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    console.error('[API/FORUM/POSTS] DELETE Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete post', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/forum/posts
 * Toggle like/unlike for a forum post
 */
export async function PATCH(req: NextRequest) {
  try {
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
    } catch {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as LikeRequestBody;
    if (!body?.id) {
      return NextResponse.json(
        { error: 'Post ID is required' },
        { status: 400 }
      );
    }

    const action = body.action || 'toggle';
    if (!['like', 'unlike', 'toggle'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    const db = getFirestore(admin);
    const postRef = db.collection('forumPosts').doc(body.id);

    const result = await db.runTransaction(async (transaction) => {
      const postDoc = await transaction.get(postRef);
      if (!postDoc.exists) {
        throw new Error('POST_NOT_FOUND');
      }

      const postData = postDoc.data() || {};
      const currentLikes = Number(postData.likes) || 0;
      const currentLikedBy = Array.isArray(postData.likedBy)
        ? (postData.likedBy as string[])
        : [];

      const hasLiked = currentLikedBy.includes(decodedToken.uid);
      const shouldLike = action === 'toggle' ? !hasLiked : action === 'like';

      let nextLikedBy = currentLikedBy;
      let nextLikes = currentLikes;

      if (shouldLike && !hasLiked) {
        nextLikedBy = [...currentLikedBy, decodedToken.uid];
        nextLikes = currentLikes + 1;

        const recipientUid = postData.authorUid as string | undefined;
        if (recipientUid && recipientUid !== decodedToken.uid) {
          const notificationRef = db.collection('forumNotifications').doc();
          transaction.set(notificationRef, {
            type: 'post_like',
            recipientUid,
            actorUid: decodedToken.uid,
            actorName: decodedToken.name || decodedToken.email || 'Một người dùng',
            actorAvatar: decodedToken.picture || null,
            postId: body.id,
            postTitle: (postData.title as string | undefined) || 'bài viết của bạn',
            isRead: false,
            createdAt: new Date(),
          });
        }
      } else if (!shouldLike && hasLiked) {
        nextLikedBy = currentLikedBy.filter((uid) => uid !== decodedToken.uid);
        nextLikes = Math.max(0, currentLikes - 1);
      }

      transaction.update(postRef, {
        likedBy: nextLikedBy,
        likes: nextLikes,
        updatedAt: new Date(),
      });

      return {
        likes: nextLikes,
        liked: nextLikedBy.includes(decodedToken.uid),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        id: body.id,
        likes: result.likes,
        liked: result.liked,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'POST_NOT_FOUND') {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    console.error('[API/FORUM/POSTS] PATCH Error:', error);
    return NextResponse.json(
      { error: 'Failed to update like', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
