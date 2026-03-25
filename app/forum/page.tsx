'use client';
import { useState, useEffect } from 'react';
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

function ForumPage() {
    const { user } = useFirebaseAuth();
    const [posts, setPosts] = useState<Post[]>([]);
    const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);

    // Fetch posts from API on component mount
    useEffect(() => {
        const fetchPosts = async () => {
            try {
                setIsLoading(true);
                const response = await fetch('/api/forum/posts?limit=20&category=all');
                if (!response.ok) {
                    throw new Error('Failed to fetch posts');
                }
                const data = await response.json();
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
                    },
                    createdAt: new Date(post.createdAt as string),
                    updatedAt: post.updatedAt ? new Date(post.updatedAt as string) : undefined,
                    likes: post.likes || 0,
                    likedBy: post.likedBy || [],
                    comments: post.commentCount || 0,
                    liked: false,
                    status: post.status,
                    views: post.views,
                }));
                setPosts(fetchedPosts);
            } catch (error) {
                console.error('[ForumPage] Error fetching posts:', error);
                // Set empty or keep existing posts on error
            } finally {
                setIsLoading(false);
            }
        };

        fetchPosts();
    }, []);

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

    const handleLike = (postId: string) => {
        setLikedPosts((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(postId)) {
                newSet.delete(postId);
            } else {
                newSet.add(postId);
            }
            return newSet;
        });

        setPosts((prevPosts) =>
            prevPosts.map((post) =>
                post.id === postId
                    ? {
                        ...post,
                        liked: !post.liked,
                        likes: post.liked ? post.likes - 1 : post.likes + 1,
                    }
                    : post
            )
        );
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
                throw new Error(errorData.error || 'Không thể xóa bài viết');
            }

            setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
        } catch (error) {
            console.error('[ForumPage] Error deleting post:', error);
            window.alert(error instanceof Error ? error.message : 'Có lỗi khi xóa bài viết');
        }
    };

    const postsWithLikedState = posts.map((post) => ({
        ...post,
        liked: likedPosts.has(post.id),
    }));

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO />

            <main className="py-6">
                <ForumPostForm
                    onPostSubmit={handlePostSubmit}
                    onPostCreated={handlePostCreated}
                    userAvatar={user?.photoURL || undefined}
                    userName={user?.displayName || 'Người dùng'}
                    isAuthenticated={!!user}
                />

                {isLoading ? (
                    <div className="mx-auto max-w-3xl px-4 py-6 text-center">
                        <p className="text-gray-500">Đang tải bài viết...</p>
                    </div>
                ) : (
                    <div className="mt-6">
                        <ForumPostList
                            posts={postsWithLikedState}
                            currentUserUid={user?.uid}
                            onLike={handleLike}
                            onComment={handleComment}
                            onShare={handleShare}
                            onEdit={handleEditPost}
                            onDelete={handleDeletePost}
                        />
                    </div>
                )}
            </main>
        </div>
    );
}
export default ForumPage;