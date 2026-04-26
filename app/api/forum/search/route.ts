import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getFirestore } from 'firebase-admin/firestore';
import connectDB from '@/lib/mongodb';
import WebUser from '@/lib/models/webUser';
import { queryCache, getCacheKey } from '@/lib/queryCache';

interface Author {
  uid: string;
  name: string;
  avatar: string | null;
  badge: string | null;
}

interface Post {
  id: string;
  title: string;
  content: string;
  category: string;
  prefix: string;
  imageUrls: string[];
  author: Author;
  createdAt: Date;
  updatedAt: Date;
  likes: number;
  likedBy: string[];
  commentCount: number;
}

interface SearchCache {
  posts: Post[];
  hasMore: boolean;
}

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

    // Check cache first
    const cacheKey = getCacheKey('forum_search', { query, limit, offset });
    const cachedData = queryCache.get<SearchCache>(cacheKey);
    if (cachedData) {
      console.log('[API/FORUM/SEARCH] Cache hit for query:', query);
      return NextResponse.json({
        success: true,
        data: cachedData.posts,
        hasMore: cachedData.hasMore,
        query,
        cached: true,
      });
    }

    // CRITICAL: Only fetch limited posts to avoid quota exhaustion
    // (Firestore doesn't support full-text search, so we fetch limited data)
    let snapshot;
    try {
      snapshot = await db
        .collection('forumPosts')
        .limit(500) // Limit to 500 posts max to prevent quota exhaustion
        .get();
    } catch (firestoreError: unknown) {
      // Handle Firestore quota exceeded (error code 8)
      const error = firestoreError as { code?: number; details?: string };
      if (error.code === 8) {
        console.warn('[API/FORUM/SEARCH] Firestore quota exhausted for query:', query);
        // Return empty data when quota exhausted
        return NextResponse.json({
          success: true,
          data: [],
          hasMore: false,
          query,
          quotaExhausted: true,
          message: 'Service temporarily limited, please try again later',
        });
      }
      throw firestoreError;
    }

    // Filter posts by search query on client side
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

    // Apply pagination on filtered results
    const paginatedDocs = filteredDocs.slice(offset, offset + limit + 1);

    // Fetch user badges in batch
    const authorUids = [...new Set(paginatedDocs.slice(0, limit).map(doc => doc.data().authorUid))];
    const userBadgeMap = new Map<string, string | null>();
    
    if (authorUids.length > 0) {
      try {
        const webUsers = await WebUser.find({ uid: { $in: authorUids } }).lean();
        authorUids.forEach(uid => {
          const webUser = webUsers.find(u => u.uid === uid);
          let badge: string | null = null;
          
          if (webUser?.group) {
            const groupLower = webUser.group.toLowerCase();
            if (groupLower.includes('vip member')) {
              badge = 'vip_member';
            } else if (groupLower.includes('member plus')) {
              badge = 'member_plus';
            } else {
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
          userBadgeMap.set(uid, badge);
        });
      } catch (err) {
        console.error('[API/FORUM/SEARCH] Error fetching badges:', err);
      }
    }

    const posts = paginatedDocs.slice(0, limit).map((doc) => {
      const data = doc.data();
      // Use stored comment count only - NO additional queries
      const commentCount = Number(data.commentCount ?? data.comments ?? 0);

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
          badge: userBadgeMap.get(data.authorUid) || null,
        },
        createdAt: data.createdAt?.toDate?.() || new Date(),
        updatedAt: data.updatedAt?.toDate?.() || new Date(),
        likes: data.likes || 0,
        likedBy: data.likedBy || [],
        commentCount,
      };
    });

    const hasMore = paginatedDocs.length > limit;
    const resultData: SearchCache = { posts, hasMore };

    // Cache for 10 minutes to survive quota exhaustion periods
    queryCache.set(cacheKey, resultData, 600);

    return NextResponse.json({
      success: true,
      data: posts,
      hasMore: paginatedDocs.length > limit,
      query,
      totalResults: filteredDocs.length,
      message: posts.length === 0 ? `No posts found matching: "${query}"` : undefined,
    });
  } catch (error) {
    console.error('[API/FORUM/SEARCH] Error:', error);
    return NextResponse.json(
      { error: 'Failed to search posts', message: error instanceof Error ? error.message : '' },
      { status: 500 }
    );
  }
}
