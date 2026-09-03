'use client';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Tag } from 'lucide-react';
import useFirebaseAuth from '../hooks/useFirebaseAuth';
import NotifiMMO from '../components/ui/forum/NotifiMMO';
import HeaderMMO from '../components/ui/forum/HeaderMMO';
import ForumPostForm from '../components/ui/forum/ForumPostForm';
import ForumPostList from '../components/ui/forum/ForumPostList';

interface Post {
    id: string;
    title: string;
    content: string;
    category?: string;
    prefix?: string;
    imageUrls?: string[];
    author: {
        uid?: string;
        name: string;
        avatar?: string;
        email?: string;
        badge?: string;
    };
    createdAt: Date;
    updatedAt?: Date;
    likes: number;
    likedBy?: string[];
    comments: number;
    liked?: boolean;
    status?: string;
    views?: number;
}

// Prefix Vietnamese labels mapping
const PREFIX_LABELS: Record<string, string> = {
    guide: 'Hướng dẫn',
    news: 'Tin tức',
    knowledge: 'Kiến thức',
    trade: 'Mua bán',
    share: 'Chia sẻ',
    warning: 'Cảnh báo',
    question: 'Hỏi đáp',
};

function ForumPage() {
    const searchParams = useSearchParams();
    const { user } = useFirebaseAuth();
    const [posts, setPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);
    const [displayLimit, setDisplayLimit] = useState(20); // Pagination
    const [selectedPrefix, setSelectedPrefix] = useState<string | null>(null);
    const [isSearchMode, setIsSearchMode] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [quotaExhausted, setQuotaExhausted] = useState(false);

    const targetPostId = searchParams?.get('postId');
    const tab = searchParams?.get('tab');
    const q = searchParams?.get('q');

    // Listen for avatar updates and reload user data with fresh ID token
    useEffect(() => {
        const handleAvatarUpdated = async () => {
            if (user) {
                try {
                    // Force reload user from Firebase
                    await user.reload();
                    // Force refresh ID token to pick up updated avatar/profile
                    await user.getIdToken(true);
                } catch (err) {
                    console.error('Error reloading user after avatar update:', err);
                }
            }
        };

        window.addEventListener('avatarUpdated', handleAvatarUpdated);
        return () => window.removeEventListener('avatarUpdated', handleAvatarUpdated);
    }, [user]);

    // Fetch posts from API on component mount
    useEffect(() => {
        const fetchPosts = async () => {
            try {
                setIsLoading(true);

                // Determine if in search mode
                const inSearchMode = tab === 'search';
                setIsSearchMode(inSearchMode);

                if (inSearchMode && q) {
                    // Fetch search results
                    setSearchQuery(q);
                    const response = await fetch(`/api/forum/search?q=${encodeURIComponent(q)}&limit=20`);
                    if (!response.ok) {
                        throw new Error('Failed to search posts');
                    }
                    const data = await response.json();

                    // Check if quota is exhausted
                    if (data.quotaExhausted) {
                        setQuotaExhausted(true);
                        console.warn('[ForumPage] Firestore quota exhausted during search');
                    } else {
                        setQuotaExhausted(false);
                    }

                    const fetchedPosts = data.data.map((post: Record<string, unknown>) => ({
                        id: post.id,
                        title: post.title,
                        content: post.content,
                        category: post.category,
                        prefix: post.prefix,
                        imageUrls: post.imageUrls,
                        author: {
                            uid: (post.author as Record<string, unknown>).uid,
                            name: (post.author as Record<string, unknown>).name,
                            avatar: (post.author as Record<string, unknown>).avatar,
                            badge: (post.author as Record<string, unknown>).badge,
                        },
                        createdAt: new Date(post.createdAt as string),
                        updatedAt: post.updatedAt ? new Date(post.updatedAt as string) : undefined,
                        likes: post.likes || 0,
                        likedBy: post.likedBy || [],
                        comments: post.commentCount || 0,
                        liked: user ? ((post.likedBy as string[] | undefined)?.includes(user.uid) ?? false) : false,
                        status: post.status,
                        views: post.views,
                    }));
                    setPosts(fetchedPosts);
                } else {
                    // Fetch all posts
                    const response = await fetch('/api/forum/posts?limit=20&category=all');
                    if (!response.ok) {
                        throw new Error('Failed to fetch posts');
                    }
                    const data = await response.json();

                    // Check if quota is exhausted
                    if (data.quotaExhausted) {
                        setQuotaExhausted(true);
                        console.warn('[ForumPage] Firestore quota exhausted - service temporarily limited');
                    } else {
                        setQuotaExhausted(false);
                    }

                    console.log('[ForumPage] API Response:', {
                        postsCount: data.data?.length,
                        quotaExhausted: data.quotaExhausted,
                        message: data.message,
                    });

                    data.data?.forEach((post: Record<string, unknown>, idx: number) => {
                        console.log(`[ForumPage] Post ${idx + 1}:`, {
                            id: post.id,
                            title: post.title,
                            author: (post.author as Record<string, unknown>)?.name,
                            badge: (post.author as Record<string, unknown>)?.badge,
                        });
                    });
                    const fetchedPosts = data.data.map((post: Record<string, unknown>) => ({
                        id: post.id,
                        title: post.title,
                        content: post.content,
                        category: post.category,
                        prefix: post.prefix,
                        imageUrls: post.imageUrls,
                        author: {
                            uid: (post.author as Record<string, unknown>).uid,
                            name: (post.author as Record<string, unknown>).name,
                            avatar: (post.author as Record<string, unknown>).avatar,
                            email: (post.author as Record<string, unknown>).email,
                            badge: (post.author as Record<string, unknown>).badge,
                        },
                        createdAt: new Date(post.createdAt as string),
                        updatedAt: post.updatedAt ? new Date(post.updatedAt as string) : undefined,
                        likes: post.likes || 0,
                        likedBy: post.likedBy || [],
                        comments: post.commentCount || 0,
                        liked: user ? ((post.likedBy as string[] | undefined)?.includes(user.uid) ?? false) : false,
                        status: post.status,
                        views: post.views,
                    }));
                    setPosts(fetchedPosts);
                }
            } catch (error) {
                console.error('[ForumPage] Error fetching posts:', error);
                // Set empty or keep existing posts on error
            } finally {
                setIsLoading(false);
            }
        };

        fetchPosts();
    }, [user, tab, q]);

    const handlePostSubmit = (content: string, title: string) => {
        if (!user) return;

        const newPost: Post = {
            id: Date.now().toString(),
            title,
            content,
            author: {
                uid: user.uid,
                name: user.displayName || 'Người dùng',
                avatar: user.photoURL || undefined,
                email: user.email || undefined,
            },
            createdAt: new Date(),
            likes: 0,
            likedBy: [],
            comments: 0,
            liked: false,
        };

        setPosts([newPost, ...posts]);
    };

    const handlePostCreated = (newPost: Record<string, unknown>) => {
        // Transform API response to match Post interface
        const post: Post = {
            id: newPost.id as string,
            title: newPost.title as string,
            content: newPost.content as string,
            category: newPost.category as string | undefined,
            prefix: newPost.prefix as string | undefined,
            imageUrls: newPost.imageUrls as string[] | undefined,
            author: {
                uid: newPost.authorUid as string | undefined,
                name: newPost.authorName as string,
                avatar: newPost.authorAvatar as string | undefined,
                email: newPost.authorEmail as string | undefined,
                badge: newPost.authorBadge as string | undefined,
            },
            createdAt: new Date(newPost.createdAt as string),
            updatedAt: newPost.updatedAt ? new Date(newPost.updatedAt as string) : undefined,
            likes: (newPost.likes || 0) as number,
            likedBy: (newPost.likedBy || []) as string[],
            comments: (newPost.commentCount || 0) as number,
            liked: false,
            status: newPost.status as string | undefined,
            views: newPost.views as number | undefined,
        };

        setPosts([post, ...posts]);
    };

    const handleLike = async (postId: string) => {
        if (!user) {
            window.alert('Vui lòng đăng nhập để thích bài viết');
            return;
        }

        const targetPost = posts.find((post) => post.id === postId);
        if (!targetPost) return;

        const prevLiked = !!targetPost.liked;
        const prevLikes = targetPost.likes;
        const optimisticLiked = !prevLiked;
        const optimisticLikes = prevLiked ? Math.max(0, prevLikes - 1) : prevLikes + 1;

        setPosts((prevPosts) =>
            prevPosts.map((post) =>
                post.id === postId
                    ? {
                        ...post,
                        liked: optimisticLiked,
                        likes: optimisticLikes,
                    }
                    : post
            )
        );

        try {
            const idToken = await user.getIdToken();
            const response = await fetch('/api/forum/posts', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    id: postId,
                    action: 'toggle',
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Không thể cập nhật lượt thích');
            }

            const result = await response.json();
            setPosts((prevPosts) =>
                prevPosts.map((post) =>
                    post.id === postId
                        ? {
                            ...post,
                            liked: Boolean(result.data?.liked),
                            likes: Number(result.data?.likes ?? post.likes),
                        }
                        : post
                )
            );
        } catch (error) {
            setPosts((prevPosts) =>
                prevPosts.map((post) =>
                    post.id === postId
                        ? {
                            ...post,
                            liked: prevLiked,
                            likes: prevLikes,
                        }
                        : post
                )
            );

            console.error('[ForumPage] Error liking post:', error);
            window.alert(error instanceof Error ? error.message : 'Có lỗi khi thích bài viết');
        }
    };

    const handleComment = (postId: string) => {
        console.log('Comment on post:', postId);
    };

    const handleShare = (postId: string) => {
        console.log('Share post:', postId);
    };

    const handleEditPost = async (postId: string, nextTitle: string, nextContent: string) => {
        if (!user) return;

        const targetPost = posts.find((post) => post.id === postId);
        if (!targetPost) return;

        try {
            const idToken = await user.getIdToken();
            const response = await fetch('/api/forum/posts', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    id: postId,
                    title: nextTitle.trim(),
                    content: nextContent.trim(),
                    category: targetPost.category,
                    prefix: targetPost.prefix,
                    imageUrls: targetPost.imageUrls || [],
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Không thể cập nhật bài viết');
            }

            const result = await response.json();
            setPosts((prevPosts) =>
                prevPosts.map((post) =>
                    post.id === postId
                        ? {
                            ...post,
                            title: (result.data.title as string) || post.title,
                            content: (result.data.content as string) || post.content,
                            updatedAt: result.data.updatedAt ? new Date(result.data.updatedAt as string) : post.updatedAt,
                        }
                        : post
                )
            );
        } catch (error) {
            console.error('[ForumPage] Error updating post:', error);
            window.alert(error instanceof Error ? error.message : 'Có lỗi khi sửa bài viết');
        }
    };

    const handleDeletePost = async (postId: string) => {
        if (!user) return;

        const confirmed = window.confirm('Bạn có chắc muốn xóa bài viết này?');
        if (!confirmed) return;

        try {
            const idToken = await user.getIdToken();
            const response = await fetch(`/api/forum/posts?id=${encodeURIComponent(postId)}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${idToken}`,
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                if (response.status === 404) {
                    setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
                    throw new Error('Bài viết này đã được xóa hoặc không còn tồn tại');
                }
                throw new Error(errorData.error || 'Không thể xóa bài viết');
            }

            setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
        } catch (error) {
            console.error('[ForumPage] Error deleting post:', error);
            window.alert(error instanceof Error ? error.message : 'Có lỗi khi xóa bài viết');
        }
    };

    const filteredPosts = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();
        let filtered = posts;

        // Filter by prefix if selected
        if (selectedPrefix) {
            filtered = filtered.filter((post) => post.prefix === selectedPrefix);
        }

        // Filter by keyword
        if (keyword) {
            filtered = filtered.filter((post) => {
                const plainContent = post.content.replace(/<[^>]*>/g, ' ');
                const searchableText = [
                    post.title,
                    plainContent,
                    post.author.name,
                    post.category || '',
                    post.prefix || '',
                ]
                    .join(' ')
                    .toLowerCase();

                return searchableText.includes(keyword);
            });
        }

        return filtered;
    }, [posts, searchKeyword, selectedPrefix]);

    // Extract unique prefixes from posts
    const availablePrefixes = useMemo(() => {
        const prefixes = new Set(posts.map((p) => p.prefix).filter((p): p is string => Boolean(p)));
        return Array.from(prefixes).sort();
    }, [posts]);

    // Display only limited posts with pagination
    const displayedPosts = useMemo(() => filteredPosts.slice(0, displayLimit), [filteredPosts, displayLimit]);

    useEffect(() => {
        if (!targetPostId || isLoading) return;

        const postElement = document.getElementById(`post-${targetPostId}`);
        if (!postElement) return;

        setHighlightedPostId(targetPostId);
        postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });

        const timer = window.setTimeout(() => {
            setHighlightedPostId((prev) => (prev === targetPostId ? null : prev));
        }, 2500);

        return () => window.clearTimeout(timer);
    }, [targetPostId, isLoading, displayedPosts]);

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO
                searchKeyword={searchKeyword}
                onSearchChange={setSearchKeyword}
            />

            <main className="py-6">
                {!isSearchMode && (
                    <ForumPostForm
                        onPostSubmit={handlePostSubmit}
                        onPostCreated={handlePostCreated}
                        userAvatar={user?.photoURL || undefined}
                        userName={user?.displayName || 'Người dùng'}
                        isAuthenticated={!!user}
                    />
                )}

                {/* Search Header */}
                {isSearchMode && (
                    <div className="mx-auto max-w-3xl px-4 py-4">
                        <h2 className="text-2xl font-bold text-slate-900 mb-2">
                            Kết quả tìm kiếm cho: <span className="text-orange-600">&quot;{searchQuery}&quot;</span>
                        </h2>
                        <p className="text-slate-600">
                            Tìm thấy <strong>{filteredPosts.length}</strong> kết quả
                        </p>
                    </div>
                )}

                {/* Prefix Filter Section */}
                {!isSearchMode && availablePrefixes.length > 0 && (
                    <div className="mx-auto max-w-3xl px-4 py-4 mt-2">
                        <div className="flex flex-wrap gap-2 items-center">
                            <button
                                onClick={() => setSelectedPrefix(null)}
                                className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-all ${selectedPrefix === null
                                    ? 'bg-orange-500 text-white shadow-md'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                            >
                                Tất cả
                            </button>
                            {availablePrefixes.map((prefix) => (
                                <button
                                    key={prefix}
                                    onClick={() => setSelectedPrefix(prefix)}
                                    className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-all ${selectedPrefix === prefix
                                        ? 'bg-orange-500 text-white shadow-md'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                        }`}
                                >
                                    <Tag size={16} className="mr-1" />
                                    {PREFIX_LABELS[prefix] || prefix}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {isLoading ? (
                    <div className="mx-auto max-w-3xl px-4 py-6 text-center">
                        <p className="text-gray-500">Đang tải bài viết...</p>
                    </div>
                ) : quotaExhausted ? (
                    <div className="mx-auto max-w-3xl px-4 py-10">
                        <div className="rounded-2xl border border-dashed border-yellow-200 bg-yellow-50/40 p-8 text-center">
                            <p className="text-sm font-medium text-yellow-700">
                                ⚠️ Dịch vụ tạm thời bị hạn chế do quá tải
                            </p>
                            <p className="mt-2 text-xs text-yellow-600">
                                Vui lòng thử lại sau vài phút
                            </p>
                        </div>
                    </div>
                ) : filteredPosts.length === 0 ? (
                    <div className="mx-auto max-w-3xl px-4 py-10">
                        <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-8 text-center text-sm font-medium text-slate-600">
                            {isSearchMode
                                ? `Không tìm thấy kết quả nào cho "${searchQuery}"`
                                : "Không có bài viết nào"}
                        </div>
                    </div>
                ) : (
                    <div className="mt-6">
                        <ForumPostList
                            posts={displayedPosts}
                            currentUserUid={user?.uid}
                            highlightedPostId={highlightedPostId}
                            onLike={handleLike}
                            onComment={handleComment}
                            onShare={handleShare}
                            onEdit={handleEditPost}
                            onDelete={handleDeletePost}
                        />

                        {displayedPosts.length > 0 && displayedPosts.length < filteredPosts.length && (
                            <div className="mx-auto max-w-3xl px-4 py-4">
                                <button
                                    onClick={() => setDisplayLimit(prev => prev + 20)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Tải thêm ({filteredPosts.length - displayLimit} bài viết còn lại)
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
export default ForumPage;