'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Heart, FileText, X } from 'lucide-react';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';

interface ForumPostItem {
    id: string;
    title: string;
    content: string;
    category?: string;
    prefix?: string;
    imageUrls?: string[];
    createdAt?: string | Date | { seconds?: number; nanoseconds?: number };
    likes?: number;
    commentCount?: number;
    comments?: number;
    author?: {
        uid?: string;
        name?: string;
    };
}

interface ForumPostsResponse {
    success?: boolean;
    data?: ForumPostItem[];
}

interface MyPostsSectionProps {
    userUid: string;
}

const categoryLabelMap: Record<string, string> = {
    general: 'Mạng Xã hội',
    marketing: 'Digital Marketing',
    adsense: 'Google AdSense',
    software: 'Software & Tool',
    database: 'Database',
    game: 'Game',
    webdev: 'Website',
    mobile: 'App Mobile',
    ai: 'AI & Chatbot',
    ecommerce: 'Thương mại điện tử',
    content: 'Tài khoản số',
    seo: 'SEO',
    design: 'UI/UX',
    hosting: 'Hosting & Server',
    security: 'Bảo mật',
    MMO: 'MMO',
    other: 'Khác',
};

const prefixLabelMap: Record<string, string> = {
    guide: 'Hướng dẫn',
    news: 'Tin tức',
    knowledge: 'Kiến thức',
    trade: 'Mua bán',
    share: 'Chia sẻ',
    warning: 'Cảnh báo',
    question: 'Hỏi đáp',
};

const formatPostTime = (value: ForumPostItem['createdAt']) => {
    if (!value) return 'Không xác định';

    if (typeof value === 'string' || value instanceof Date) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'Không xác định';
        return date.toLocaleString('vi-VN');
    }

    if (typeof value === 'object' && typeof value.seconds === 'number') {
        return new Date(value.seconds * 1000).toLocaleString('vi-VN');
    }

    return 'Không xác định';
};

const stripHtml = (html: string) => {
    if (!html) return '';
    if (typeof window === 'undefined') {
        return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    const temp = document.createElement('div');
    temp.innerHTML = html;
    return (temp.textContent || temp.innerText || '').replace(/\s+/g, ' ').trim();
};

const toHtmlFromPlainText = (text: string) => {
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => `<p>${line}</p>`)
        .join('');
};

export default function MyPostsSection({ userUid }: MyPostsSectionProps) {
    const { user } = useFirebaseAuth();
    const [myPosts, setMyPosts] = useState<ForumPostItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);
    const [editingPostId, setEditingPostId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [processingPostId, setProcessingPostId] = useState<string | null>(null);
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

    const loadMyPosts = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`/api/forum/posts?limit=100&t=${Date.now()}`, {
                cache: 'no-store',
            });

            if (!response.ok) {
                throw new Error('Không thể tải bài đăng');
            }

            const payload = (await response.json()) as ForumPostsResponse;
            const allPosts = Array.isArray(payload.data) ? payload.data : [];
            const ownedPosts = allPosts.filter((post) => post.author?.uid === userUid);
            setMyPosts(ownedPosts);
        } catch (fetchError) {
            setError(fetchError instanceof Error ? fetchError.message : 'Đã xảy ra lỗi khi tải bài đăng');
        } finally {
            setLoading(false);
        }
    }, [userUid]);

    useEffect(() => {
        void loadMyPosts();
    }, [loadMyPosts]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPreviewImageUrl(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const startEditing = (post: ForumPostItem) => {
        setEditingPostId(post.id);
        setEditTitle(post.title || '');
        setEditContent(stripHtml(post.content || ''));
        setActionError(null);
        setActionSuccess(null);
    };

    const cancelEditing = () => {
        setEditingPostId(null);
        setEditTitle('');
        setEditContent('');
    };

    const handleSaveEdit = async (postId: string) => {
        if (!user) {
            setActionError('Vui lòng đăng nhập lại để sửa bài viết.');
            return;
        }

        if (!editTitle.trim() || !editContent.trim()) {
            setActionError('Tiêu đề và nội dung không được để trống.');
            return;
        }

        setProcessingPostId(postId);
        setActionError(null);
        setActionSuccess(null);

        try {
            const token = await user.getIdToken();
            const response = await fetch('/api/forum/posts', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    id: postId,
                    title: editTitle.trim(),
                    content: toHtmlFromPlainText(editContent),
                }),
            });

            const result = await response.json();
            if (!response.ok || !result?.success) {
                throw new Error(result?.error || 'Không thể cập nhật bài viết');
            }

            setMyPosts((prev) =>
                prev.map((post) =>
                    post.id === postId
                        ? {
                            ...post,
                            title: editTitle.trim(),
                            content: toHtmlFromPlainText(editContent),
                        }
                        : post
                )
            );
            cancelEditing();
            setActionSuccess('Đã cập nhật bài viết thành công.');
        } catch (saveError) {
            setActionError(saveError instanceof Error ? saveError.message : 'Không thể cập nhật bài viết.');
        } finally {
            setProcessingPostId(null);
        }
    };

    const handleDeletePost = async (postId: string) => {
        if (!user) {
            setActionError('Vui lòng đăng nhập lại để xóa bài viết.');
            return;
        }

        const confirmDelete = window.confirm('Bạn có chắc chắn muốn xóa bài viết này?');
        if (!confirmDelete) {
            return;
        }

        setProcessingPostId(postId);
        setActionError(null);
        setActionSuccess(null);

        try {
            const token = await user.getIdToken();
            const response = await fetch(`/api/forum/posts?id=${postId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const result = await response.json();
            if (!response.ok || !result?.success) {
                throw new Error(result?.error || 'Không thể xóa bài viết');
            }

            setMyPosts((prev) => prev.filter((post) => post.id !== postId));
            if (editingPostId === postId) {
                cancelEditing();
            }
            setActionSuccess('Đã xóa bài viết thành công.');
        } catch (deleteError) {
            setActionError(deleteError instanceof Error ? deleteError.message : 'Không thể xóa bài viết.');
        } finally {
            setProcessingPostId(null);
        }
    };

    const totalLikes = useMemo(() => {
        return myPosts.reduce((sum, post) => sum + Number(post.likes || 0), 0);
    }, [myPosts]);

    return (
        <section className="bg-white rounded-lg shadow-md p-6 mt-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">Bài đăng của tôi</h2>
                    <p className="text-sm text-gray-500 mt-1">Quản lý và theo dõi toàn bộ bài viết bạn đã đăng trên diễn đàn.</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 w-fit">
                    <FileText size={16} />
                    {myPosts.length} bài viết • {totalLikes} lượt thích
                </div>
            </div>

            {actionError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {actionError}
                </div>
            )}

            {actionSuccess && (
                <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {actionSuccess}
                </div>
            )}

            {loading && (
                <div className="space-y-3">
                    <div className="h-20 rounded-xl bg-gray-100 animate-pulse" />
                    <div className="h-20 rounded-xl bg-gray-100 animate-pulse" />
                </div>
            )}

            {!loading && error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {!loading && !error && myPosts.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600">
                    Bạn chưa có bài đăng nào trên diễn đàn.
                </div>
            )}

            {!loading && !error && myPosts.length > 0 && (
                <div className="space-y-4">
                    {myPosts.map((post) => {
                        const previewText = stripHtml(post.content).slice(0, 180);
                        const commentTotal = Number(post.commentCount ?? post.comments ?? 0);
                        const isEditing = editingPostId === post.id;
                        const isProcessing = processingPostId === post.id;

                        return (
                            <article key={post.id} className="rounded-xl border border-gray-200 p-4 transition hover:border-orange-300 hover:shadow-sm">
                                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                    <div className="min-w-0 flex-1">
                                        {isEditing ? (
                                            <div className="space-y-2">
                                                <input
                                                    type="text"
                                                    value={editTitle}
                                                    onChange={(event) => setEditTitle(event.target.value)}
                                                    className="w-full rounded-lg border border-orange-200 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-orange-400"
                                                    placeholder="Tiêu đề"
                                                />
                                                <textarea
                                                    value={editContent}
                                                    onChange={(event) => setEditContent(event.target.value)}
                                                    className="min-h-28 w-full rounded-lg border border-orange-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-400"
                                                    placeholder="Nội dung"
                                                />
                                            </div>
                                        ) : (
                                            <>
                                                <h3 className="text-base font-semibold text-gray-900 line-clamp-2">{post.title}</h3>
                                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                                    {post.category && (
                                                        <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                                                            #{categoryLabelMap[post.category] || post.category}
                                                        </span>
                                                    )}
                                                    {post.prefix && (
                                                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                                            #{prefixLabelMap[post.prefix] || post.prefix}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">Đăng lúc: {formatPostTime(post.createdAt)}</p>
                                                <p className="text-sm text-gray-700 mt-2 line-clamp-3">
                                                    {previewText || 'Bài viết không có mô tả.'}
                                                </p>
                                            </>
                                        )}
                                        <div className="mt-3 flex items-center gap-4 text-xs text-gray-600">
                                            <span className="inline-flex items-center gap-1">
                                                <Heart size={14} className="text-red-500" />
                                                {post.likes || 0} lượt thích
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <MessageCircle size={14} className="text-blue-500" />
                                                {commentTotal} bình luận
                                            </span>
                                        </div>
                                    </div>

                                    {post.imageUrls && post.imageUrls.length > 0 && (
                                        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 md:w-52">
                                            {post.imageUrls.map((imageUrl, imageIndex) => (
                                                <button
                                                    key={`${post.id}-image-${imageIndex}`}
                                                    type="button"
                                                    onClick={() => setPreviewImageUrl(imageUrl)}
                                                    className="overflow-hidden rounded-lg border border-orange-100 bg-gray-50"
                                                    aria-label={`Phóng lớn ảnh ${imageIndex + 1} của ${post.title}`}
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={imageUrl}
                                                        alt={`${post.title} - Ảnh ${imageIndex + 1}`}
                                                        className="h-20 w-full object-cover transition hover:scale-105"
                                                        loading="lazy"
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {isEditing ? (
                                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={cancelEditing}
                                            disabled={isProcessing}
                                            className="inline-flex items-center rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleSaveEdit(post.id)}
                                            disabled={isProcessing || !editTitle.trim() || !editContent.trim()}
                                            className="inline-flex items-center rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isProcessing ? 'Đang lưu...' : 'Lưu chỉnh sửa'}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => startEditing(post)}
                                            disabled={Boolean(processingPostId)}
                                            className="inline-flex items-center rounded-md border border-orange-300 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeletePost(post.id)}
                                            disabled={Boolean(processingPostId)}
                                            className="inline-flex items-center rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isProcessing ? 'Đang xóa...' : 'Xóa'}
                                        </button>
                                        <Link
                                            href={`/forum?postId=${post.id}`}
                                            className="inline-flex items-center rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-600"
                                        >
                                            Xem bài viết
                                        </Link>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {previewImageUrl && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() => setPreviewImageUrl(null)}
                >
                    <button
                        type="button"
                        onClick={() => setPreviewImageUrl(null)}
                        className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
                        aria-label="Đóng xem ảnh"
                    >
                        <X size={20} />
                    </button>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={previewImageUrl}
                        alt="Ảnh phóng lớn"
                        className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
                        onClick={(event) => event.stopPropagation()}
                    />
                </div>
            )}
        </section>
    );
}
