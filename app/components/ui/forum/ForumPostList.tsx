'use client';
import { useEffect, useState } from 'react';
import { Heart, MessageCircle, MoreHorizontal, Share2, X, Shield, CheckCircle, Star, User, Crown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { sanitizeDescriptionHTML } from '../../../../lib/htmlSanitizer';
import CommentModal from './CommentModal';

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
        badge?: string;
    };
    createdAt: Date;
    likes: number;
    comments: number;
    liked?: boolean;
}

interface CommentPostPreview {
    id: string;
    title: string;
    content: string;
    category?: string;
    prefix?: string;
    imageUrls?: string[];
    authorName: string;
    authorAvatar?: string;
    authorBadge?: string;
}

interface AuthorPreview {
    uid?: string;
    name: string;
    badge?: string;
}

interface ForumPostListProps {
    posts: Post[];
    currentUserUid?: string;
    highlightedPostId?: string | null;
    onLike?: (postId: string) => void;
    onComment?: (postId: string) => void;
    onShare?: (postId: string) => void;
    onEdit?: (postId: string, title: string, content: string) => Promise<void> | void;
    onDelete?: (postId: string) => void;
    adminMode?: boolean;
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

const badgeLabelMap: Record<string, { label: string; bgColor: string; textColor: string }> = {
    vip: { label: 'VIP', bgColor: 'bg-purple-100', textColor: 'text-purple-700' },
    vip_member: { label: 'VIP Member', bgColor: 'bg-yellow-100', textColor: 'text-yellow-700' },
    member_plus: { label: 'Member Plus', bgColor: 'bg-cyan-100', textColor: 'text-cyan-700' },
    admin: { label: 'Admin', bgColor: 'bg-red-100', textColor: 'text-red-700' },
    moderator: { label: 'Moderator', bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
    verified: { label: 'Xác thực', bgColor: 'bg-green-100', textColor: 'text-green-700' },
    member: { label: 'Thành viên', bgColor: 'bg-gray-100', textColor: 'text-gray-700' },
};

const getBadgeIcon = (badgeType: string) => {
    switch (badgeType) {
        case 'admin':
            return <Shield size={12} className="inline mr-1" />;
        case 'vip':
            return <Star size={12} className="inline mr-1" />;
        case 'vip_member':
            return <Crown size={12} className="inline mr-1" />;
        case 'member_plus':
            return <Star size={12} className="inline mr-1" />;
        case 'moderator':
            return <CheckCircle size={12} className="inline mr-1" />;
        case 'verified':
            return <CheckCircle size={12} className="inline mr-1" />;
        case 'member':
            return <User size={12} className="inline mr-1" />;
        default:
            return null;
    }
};

// Helper function to dispatch comment count update event
export const dispatchCommentUpdate = (postId: string, newCommentCount: number) => {
    const event = new CustomEvent('commentUpdated', {
        detail: { postId, commentCount: newCommentCount },
    });
    window.dispatchEvent(event);
};

export default function ForumPostList({ posts, currentUserUid, highlightedPostId, onLike, onComment, onShare, onEdit, onDelete, adminMode }: ForumPostListProps) {
    const router = useRouter();
    const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);
    const [editingPostId, setEditingPostId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [nowMs, setNowMs] = useState(Date.now());
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    const [commentingPost, setCommentingPost] = useState<CommentPostPreview | null>(null);
    const [displayPosts, setDisplayPosts] = useState<Post[]>(posts);

    useEffect(() => {
        setDisplayPosts(posts);
    }, [posts]);

    useEffect(() => {
        const timer = setInterval(() => {
            setNowMs(Date.now());
        }, 1000); // Update every second for better relative time accuracy

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPreviewImageUrl(null);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Listen for avatar updates and refresh posts with new avatar
    useEffect(() => {
        const handleAvatarUpdated = (event: Event) => {
            if (!currentUserUid) return;

            const customEvent = event as CustomEvent;
            const newPhotoURL = customEvent.detail?.photoURL;
            if (!newPhotoURL) return;

            // Update all posts by current user with new avatar
            setDisplayPosts((prevPosts) =>
                prevPosts.map((post) =>
                    post.author.uid === currentUserUid
                        ? { ...post, author: { ...post.author, avatar: newPhotoURL } }
                        : post
                )
            );

            // Also update commenting post preview if it's from current user
            setCommentingPost((prev) => {
                if (prev && prev.authorName && currentUserUid) {
                    // Check if this is the same user by comparing with display posts
                    const authorPost = displayPosts.find(
                        (p) => p.author.uid === currentUserUid && p.author.name === prev.authorName
                    );
                    if (authorPost) {
                        return { ...prev, authorAvatar: newPhotoURL };
                    }
                }
                return prev;
            });
        };

        window.addEventListener('avatarUpdated', handleAvatarUpdated);
        return () => window.removeEventListener('avatarUpdated', handleAvatarUpdated);
    }, [currentUserUid, displayPosts]);

    // Listen for comment count updates in real-time
    useEffect(() => {
        const handleCommentUpdated = (event: Event) => {
            const customEvent = event as CustomEvent;
            const postId = customEvent.detail?.postId;
            const newCommentCount = customEvent.detail?.commentCount;

            if (!postId || newCommentCount === undefined) return;

            // Defer state update to avoid React warning about updating parent during child render
            Promise.resolve().then(() => {
                // Update the comment count for the specific post
                setDisplayPosts((prevPosts) =>
                    prevPosts.map((post) =>
                        post.id === postId ? { ...post, comments: newCommentCount } : post
                    )
                );

                // Also update commenting post preview if it's from current user
                setCommentingPost((prev) => {
                    if (prev && prev.id === postId) {
                        return prev; // Just trigger re-render with updated posts
                    }
                    return prev;
                });
            });
        };

        window.addEventListener('commentUpdated', handleCommentUpdated);
        return () => window.removeEventListener('commentUpdated', handleCommentUpdated);
    }, []);

    const formatPostTime = (createdAt: Date) => {
        const createdMs = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime();
        if (Number.isNaN(createdMs)) return '';

        const diffMs = Math.max(0, nowMs - createdMs);
        const diffSeconds = Math.floor(diffMs / 1000);
        const diffMinutes = Math.floor(diffMs / 60_000);
        const diffHours = Math.floor(diffMs / 3_600_000);
        const diffDays = Math.floor(diffMs / 86_400_000);

        // Less than 60 seconds: "vừa xong"
        if (diffSeconds < 60) {
            return 'vừa xong';
        }

        // 60 seconds to 60 minutes: "X phút"
        if (diffMinutes < 60) {
            return `${diffMinutes} phút`;
        }

        // 60 minutes to 24 hours: "X tiếng"
        if (diffHours < 24) {
            return `${diffHours} giờ`;
        }

        // 24 hours to 2 days: "1 ngày"
        if (diffDays === 1) {
            return '1 ngày';
        }

        // More than 1 day: show date and time
        const dateObj = new Date(createdMs);
        const dateText = dateObj.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });
        const timeText = dateObj.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
        });

        return `${dateText} ${timeText}`;
    };

    const toPlainText = (html: string) => {
        if (typeof window === 'undefined') return html;
        const temp = document.createElement('div');
        temp.innerHTML = html;
        return (temp.textContent || temp.innerText || '').trim();
    };

    const toHtmlFromPlainText = (text: string) => {
        return text
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
            .map((line) => `<p>${line}</p>`)
            .join('');
    };

    const startEditing = (post: Post) => {
        setEditingPostId(post.id);
        setEditTitle(post.title);
        setEditContent(toPlainText(post.content));
    };

    const cancelEditing = () => {
        setEditingPostId(null);
        setEditTitle('');
        setEditContent('');
    };

    const saveEditing = async (postId: string) => {
        if (!onEdit) return;
        if (!editTitle.trim() || !editContent.trim()) return;

        try {
            setIsSavingEdit(true);
            await onEdit(postId, editTitle.trim(), toHtmlFromPlainText(editContent));
            cancelEditing();
        } finally {
            setIsSavingEdit(false);
        }
    };

    const openCommentSection = (post: Post) => {
        setCommentingPost({
            id: post.id,
            title: post.title,
            content: post.content,
            category: post.category,
            prefix: post.prefix,
            imageUrls: post.imageUrls || [],
            authorName: post.author.name,
            authorAvatar: post.author.avatar,
            authorBadge: post.author.badge,
        });
        onComment?.(post.id);
    };

    const handleShareClick = (postId: string) => {
        window.alert('Tính năng đang phát triển');
        onShare?.(postId);
    };

    const openProfileDetail = (author: AuthorPreview) => {
        if (!author.name?.trim()) {
            window.alert('Không tìm thấy thông tin tài khoản.');
            return;
        }
        router.push(`/forum/profile/${encodeURIComponent(author.name.trim())}`);
    };

    if (posts.length === 0) {
        return (
            <div className="mx-auto w-full max-w-3xl px-4 py-10">
                <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/40 p-8 text-center text-sm font-medium text-slate-600">
                    Chưa có bài viết nào. Hãy là người đầu tiên chia sẻ.
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-2">
            {displayPosts.map((post) => {
                const isOwner = Boolean(currentUserUid && post.author.uid && currentUserUid === post.author.uid);
                const isHighlighted = highlightedPostId === post.id;

                return (
                    <article
                        id={`post-${post.id}`}
                        key={post.id}
                        className={`rounded-2xl border bg-white p-4 shadow-sm transition ${isHighlighted ? 'border-orange-400 ring-2 ring-orange-200' : 'border-orange-200'} sm:p-5`}
                    >
                        <div className="mb-2 flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => openProfileDetail(post.author)}
                                    className="rounded-full"
                                    aria-label={`Xem hồ sơ ${post.author.name}`}
                                >
                                    {post.author.avatar ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={post.author.avatar}
                                            alt={post.author.name}
                                            className="h-10 w-10 rounded-full object-cover"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-700">
                                            {post.author.name.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                </button>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openProfileDetail(post.author)}
                                            className="text-sm font-semibold text-slate-700 transition hover:text-orange-700"
                                        >
                                            {post.author.name}
                                        </button>
                                        {post.author.badge && badgeLabelMap[post.author.badge] ? (
                                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeLabelMap[post.author.badge].bgColor} ${badgeLabelMap[post.author.badge].textColor}`}>
                                                {getBadgeIcon(post.author.badge)}
                                                {badgeLabelMap[post.author.badge].label}
                                            </span>
                                        ) : post.author.badge ? (
                                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700">
                                                {getBadgeIcon(post.author.badge)}
                                                {post.author.badge}
                                            </span>
                                        ) : null}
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
                                    <div className="text-[11px] text-gray-500">{formatPostTime(post.createdAt)}</div>
                                </div>
                            </div>

                            {(isOwner || adminMode) && (
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpenMenuPostId((prev) => (prev === post.id ? null : post.id))}
                                        className="rounded-md border border-gray-200 p-1.5 text-slate-600 transition hover:bg-gray-50"
                                        aria-label="Tùy chọn bài viết"
                                    >
                                        <MoreHorizontal size={16} />
                                    </button>

                                    {openMenuPostId === post.id && (
                                        <div className="absolute right-0 top-9 z-10 w-28 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpenMenuPostId(null);
                                                    startEditing(post);
                                                }}
                                                className="w-full px-3 py-2 text-left text-xs font-semibold text-orange-700 transition hover:bg-orange-50"
                                            >
                                                Sửa
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpenMenuPostId(null);
                                                    onDelete?.(post.id);
                                                }}
                                                className="w-full px-3 py-2 text-left text-xs font-semibold text-red-600 transition hover:bg-red-50"
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        {editingPostId === post.id ? (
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
                            <h3 className="text-base font-bold text-slate-800">{post.title}</h3>
                        )}

                        {editingPostId === post.id ? (
                            <div className="mt-2 flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={cancelEditing}
                                    disabled={isSavingEdit}
                                    className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={() => saveEditing(post.id)}
                                    disabled={isSavingEdit || !editTitle.trim() || !editContent.trim()}
                                    className="rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isSavingEdit ? 'Đang lưu...' : 'Lưu'}
                                </button>
                            </div>
                        ) : (
                            <div
                                className="prose prose-sm mt-2 max-w-none text-slate-700 prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-blockquote:my-2 prose-pre:my-2"
                                dangerouslySetInnerHTML={{ __html: sanitizeDescriptionHTML(post.content) }}
                            />
                        )}

                        {post.imageUrls && post.imageUrls.length > 0 && (
                            <div className={`mt-3 grid gap-2 ${post.imageUrls.length === 1 ? 'grid-cols-1 justify-items-center' : 'grid-cols-1 sm:grid-cols-2'}`}>
                                {post.imageUrls.map((url, index) => (
                                    <div
                                        key={`${post.id}-image-${index}`}
                                        className={`overflow-hidden rounded-xl border border-orange-100 bg-gray-50 ${post.imageUrls?.length === 1 ? 'w-full max-w-md' : 'w-full'}`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={url}
                                            alt={`Post image ${index + 1}`}
                                            className="h-48 w-full cursor-zoom-in object-cover"
                                            onClick={() => setPreviewImageUrl(url)}
                                            loading="lazy"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                            {post.likes > 0 ? <span>❤️{post.likes} lượt thích</span> : <span />}
                            <button
                                type="button"
                                onClick={() => openCommentSection(post)}
                                className="font-medium text-orange-600 transition hover:text-orange-700"
                            >
                                {post.comments} bình luận
                            </button>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => onLike?.(post.id)}
                                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${post.liked ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-slate-600 hover:bg-gray-100'}`}
                            >
                                <Heart size={14} className={post.liked ? 'fill-current' : ''} />
                                Thích
                            </button>
                            <button
                                type="button"
                                onClick={() => openCommentSection(post)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-gray-100"
                            >
                                <MessageCircle size={14} />
                                Bình luận ({post.comments})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleShareClick(post.id)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-gray-100"
                            >
                                <Share2 size={14} />
                                Chia sẻ
                            </button>
                        </div>
                    </article>
                );
            })}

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
                        alt="Preview"
                        className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
                        onClick={(event) => event.stopPropagation()}
                    />
                </div>
            )}

            {commentingPost && (
                <CommentModal
                    isOpen={Boolean(commentingPost)}
                    postId={commentingPost.id}
                    postPreview={commentingPost}
                    onClose={() => setCommentingPost(null)}
                    onCommentSuccess={(newCommentCount: number) => {
                        // Update comment count in real-time without page reload
                        dispatchCommentUpdate(commentingPost.id, newCommentCount);
                    }}
                />
            )}

        </div>
    );
}
