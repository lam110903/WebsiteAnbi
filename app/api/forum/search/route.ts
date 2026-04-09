import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getFirestore } from 'firebase-admin/firestore';
import connectDB from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';

/**
 * GET /api/forum/search
 * Search forum posts by keyword (title, content)
 * Query params: q (search query), limit (default 20), offset (default 0)
 */
export async function GET(req: NextRequest) {
  try {
    const admin = getAdmin();
    const db = getFirestore(admin);
    
    // Connect to MongoDB to fetch user badge data
    await connectDB();
    
    // Get query parameters
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.trim().toLowerCase() || '';
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);
    const offset = Math.max(Number(searchParams.get('offset')) || 0, 0);

    if (!query) {
      return NextResponse.json({
        success: true,
        data: [],
        hasMore: false,
        message: 'Vui lòng nhập từ khóa tìm kiếm',
      });
    }

    // Fetch all posts and filter in memory (Firestore doesn't support full-text search)
    const snapshot = await db
      .collection('forumPosts')
      .orderBy('createdAt', 'desc')
      .get();

    // Filter posts by search query
    const filteredDocs = snapshot.docs.filter((doc) => {
      const data = doc.data();
      const title = (data.title || '').toLowerCase();
      const content = (data.content || '').toLowerCase();
      const authorName = (data.authorName || '').toLowerCase();

      return (
        title.includes(query) ||
        content.includes(query) ||
        authorName.includes(query)
      );
    });

    // Apply pagination
    const paginatedDocs = filteredDocs.slice(offset, offset + limit + 1);

    const posts = await Promise.all(paginatedDocs.slice(0, limit).map(async (doc) => {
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
        
        if (webUser?.group) {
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
        }
      } catch (err) {
        console.error(`[API/FORUM/SEARCH] Error fetching badge for user ${data.authorUid}:`, err);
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
      hasMore: paginatedDocs.length > limit,
      query,
      totalResults: filteredDocs.length,
    });
  } catch (error) {
    console.error('[API/FORUM/SEARCH] Error:', error);
    return NextResponse.json(
      { error: 'Failed to search posts', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
