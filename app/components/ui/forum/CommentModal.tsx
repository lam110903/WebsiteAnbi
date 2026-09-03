'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import CommentForm from './CommentForm';
import CommentList from './CommentList';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import { sanitizeDescriptionHTML } from '../../../../lib/htmlSanitizer';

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

interface Comment {
    id: string;
    authorName: string;
    authorAvatar?: string | null;
    authorBadge?: string;
    content: string;
    imageUrls?: string[];
    createdAt: string;
    authorUid: string;
    postId: string;
    updatedAt: string;
    isEdited?: boolean;
    replies?: Array<{
        id: string;
        authorName: string;
        authorAvatar?: string | null;
        authorBadge?: string;
        content: string;
        imageUrls?: string[];
        replyToName?: string | null;
        createdAt: string;
        updatedAt?: string;
        isEdited?: boolean;
        authorUid: string;
    }>;
    likes?: number;
    liked?: boolean;
}

interface CommentModalProps {
    isOpen: boolean;
    postId: string;
    postPreview?: {
        id: string;
        title: string;
        content: string;
        category?: string;
        prefix?: string;
        imageUrls?: string[];
        authorName: string;
        authorAvatar?: string;
    };
    onClose: () => void;
    onCommentSuccess?: (newCommentCount: number) => void;
}

export default function CommentModal({
    isOpen,
    postId,
    postPreview,
    onClose,
    onCommentSuccess,
}: CommentModalProps) {
    const { user } = useFirebaseAuth();
    const [comments, setComments] = useState<Comment[]>([]);
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
    const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
    const [lisingCommentId, setIsLikingCommentId] = useState<string | null>(null);
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Helper function to calculate total comment count (main comments + replies)
    const getTotalCommentCount = (commentList: Comment[]) => {
        let total = 0;
        commentList.forEach((comment) => {
            total += 1;
            if (comment.replies) total += comment.replies.length;
        });
        return total;
    };

    // Fetch comments
    useEffect(() => {
        if (!isOpen || !user) return;

        const fetchComments = async () => {
            try {
                setIsLoadingComments(true);
                setError(null);
                const idToken = await user.getIdToken();

                const response = await fetch(`/api/forum/comments?postId=${postId}`, {
                    headers: {
                        Authorization: `Bearer ${idToken}`,
                    },
                });

                if (!response.ok) {
                    const errorBody = await response.json().catch(() => null);
                    console.error('[CommentModal] Fetch failed:', {
                        status: response.status,
                        statusText: response.statusText,
                        body: errorBody,
                    });
                    throw new Error(
                        errorBody?.error || `Failed to fetch comments (${response.status})`
                    );
                }

                const result = await response.json();
                setComments(result.data || []);
            } catch (err) {
                console.error('Error fetching comments:', err);
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Không thể tải bình luận'
                );
            } finally {
                setIsLoadingComments(false);
            }
        };

        fetchComments();
    }, [isOpen, postId, user]);

    const uploadCommentMedia = async (files: File[]) => {
        if (files.length === 0) return [] as string[];

        const formData = new FormData();
        files.forEach((file) => {
            formData.append('files', file);
        });

        const uploadResponse = await fetch('/api/forum/upload-images', {
            method: 'POST',
            body: formData,
        });

        if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json().catch(() => null);
            throw new Error(errorData?.error || 'Failed to upload media');
        }

        const uploadData = await uploadResponse.json();
        return (uploadData?.data?.urls || []) as string[];
    };

    const handleAddComment = async (content: string, files: File[] = [], gifUrls: string[] = []) => {
        if (!user) return;

        try {
            setIsSubmitting(true);
            setError(null);
            const idToken = await user.getIdToken();
            const uploadedUrls = await uploadCommentMedia(files);
            const imageUrls = [...gifUrls, ...uploadedUrls];

            const response = await fetch('/api/forum/comments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    postId,
                    content,
                    imageUrls,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to add comment');
            }

            const result = await response.json();
            const updated = [result.data, ...comments];
            setComments(updated);

            // Notify parent component of new comment count (outside state setter)
            if (onCommentSuccess) {
                const totalCount = getTotalCommentCount(updated);
                onCommentSuccess(totalCount);
            }
        } catch (err) {
            console.error('Error adding comment:', err);
            setError('Không thể gửi bình luận');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteComment = async (commentId: string) => {
        if (!user || !window.confirm('Bạn chắc chắn muốn xóa bình luận này?')) return;

        try {
            setDeletingCommentId(commentId);
            setError(null);
            const idToken = await user.getIdToken();

            const response = await fetch('/api/forum/comments', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    commentId,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to delete comment');
            }

            setComments((prev: Comment[]) => {
                return prev.filter((c) => c.id !== commentId);
            });

            // Notify parent component of updated comment count (outside state setter)
            if (onCommentSuccess) {
                const updated = comments.filter((c) => c.id !== commentId);
                const totalCount = getTotalCommentCount(updated);
                onCommentSuccess(totalCount);
            }
        } catch (err) {
            console.error('Error deleting comment:', err);
            setError('Không thể xóa bình luận');
        } finally {
            setDeletingCommentId(null);
        }
    };

    const handleAddReply = async (commentId: string, content: string, replyToName?: string, files: File[] = [], gifUrls: string[] = []) => {
        if (!user) return;

        try {
            setError(null);
            const idToken = await user.getIdToken();
            const uploadedUrls = await uploadCommentMedia(files);
            const imageUrls = [...gifUrls, ...uploadedUrls];

            const response = await fetch('/api/forum/comments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    postId,
                    parentCommentId: commentId,
                    content,
                    replyToName,
                    imageUrls,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to add reply');
            }

            const result = await response.json();
            setComments((prev: Comment[]) => {
                return prev.map((comment) =>
                    comment.id === commentId
                        ? {
                            ...comment,
                            replies: [result.data, ...(comment.replies || [])],
                        }
                        : comment
                );
            });

            // Notify parent component of updated comment count (outside state setter)
            if (onCommentSuccess) {
                const updated = comments.map((comment) =>
                    comment.id === commentId
                        ? {
                            ...comment,
                            replies: [result.data, ...(comment.replies || [])],
                        }
                        : comment
                );
                const totalCount = getTotalCommentCount(updated);
                onCommentSuccess(totalCount);
            }
        } catch (err) {
            console.error('Error adding reply:', err);
            setError('Không thể gửi trả lời');
        }
    };

    const handleDeleteReply = async (replyId: string) => {
        if (!user || !window.confirm('Bạn chắc chắn muốn xóa trả lời này?')) return;

        try {
            setDeletingReplyId(replyId);
            setError(null);
            const idToken = await user.getIdToken();

            const response = await fetch('/api/forum/comments', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    commentId: replyId,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to delete reply');
            }

            setComments((prev: Comment[]) => {
                return prev.map((comment) => ({
                    ...comment,
                    replies: (comment.replies || []).filter((r) => r.id !== replyId),
                }));
            });

            // Notify parent component of updated comment count (outside state setter)
            if (onCommentSuccess) {
                const updated = comments.map((comment) => ({
                    ...comment,
                    replies: (comment.replies || []).filter((r) => r.id !== replyId),
                }));
                const totalCount = getTotalCommentCount(updated);
                onCommentSuccess(totalCount);
            }
        } catch (err) {
            console.error('Error deleting reply:', err);
            setError('Không thể xóa trả lời');
        } finally {
            setDeletingReplyId(null);
        }
    };

    const handleEditComment = async (commentId: string, content: string) => {
        if (!user) return;

        try {
            setEditingCommentId(commentId);
            setError(null);
            const idToken = await user.getIdToken();

            const response = await fetch('/api/forum/comments', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    commentId,
                    content,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to edit comment');
            }

            const result = await response.json();
            setComments((prev: Comment[]) =>
                prev.map((comment) =>
                    comment.id === commentId
                        ? {
                            ...comment,
                            content: result.data.content,
                            updatedAt: result.data.updatedAt,
                            isEdited: true,
                        }
                        : comment
                )
            );
        } catch (err) {
            console.error('Error editing comment:', err);
            setError('Không thể sửa bình luận');
        } finally {
            setEditingCommentId(null);
        }
    };

    const handleEditReply = async (replyId: string, content: string) => {
        if (!user) return;

        try {
            setEditingReplyId(replyId);
            setError(null);
            const idToken = await user.getIdToken();

            const response = await fetch('/api/forum/comments', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    commentId: replyId,
                    content,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to edit reply');
            }

            const result = await response.json();
            setComments((prev: Comment[]) =>
                prev.map((comment) => ({
                    ...comment,
                    replies: (comment.replies || []).map((reply) =>
                        reply.id === replyId
                            ? {
                                ...reply,
                                content: result.data.content,
                                updatedAt: result.data.updatedAt,
                                isEdited: true,
                            }
                            : reply
                    ),
                }))
            );
        } catch (err) {
            console.error('Error editing reply:', err);
            setError('Không thể sửa trả lời');
        } finally {
            setEditingReplyId(null);
        }
    };

    const handleLikeComment = async (commentId: string) => {
        if (!user) return;

        try {
            setIsLikingCommentId(commentId);
            setError(null);
            const idToken = await user.getIdToken();

            const response = await fetch('/api/forum/comment-like', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    commentId,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to like comment');
            }

            const result = await response.json();
            setComments((prev: Comment[]) =>
                prev.map((comment) =>
                    comment.id === commentId
                        ? {
                            ...comment,
                            likes: result.data.likes,
                            liked: result.data.liked,
                        }
                        : comment
                )
            );
        } catch (err) {
            console.error('Error liking comment:', err);
            setError('Không thể thích bình luận');
        } finally {
            setIsLikingCommentId(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h2 className="text-lg font-bold text-slate-900">Bình luận</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Đóng"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-4">
                    {postPreview && (
                        <article className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            <div className="p-4">
                                <div className="mb-3 flex items-center gap-2">
                                    {postPreview.authorAvatar ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={postPreview.authorAvatar}
                                            alt={postPreview.authorName}
                                            className="h-8 w-8 rounded-full object-cover"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                                            {postPreview.authorName.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    <p className="text-sm font-semibold text-slate-800">{postPreview.authorName}</p>
                                </div>

                                {(postPreview.category || postPreview.prefix) && (
                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                                        {postPreview.category && (
                                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                                #{categoryLabelMap[postPreview.category] || postPreview.category}
                                            </span>
                                        )}
                                        {postPreview.prefix && (
                                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                                #{prefixLabelMap[postPreview.prefix] || postPreview.prefix}
                                            </span>
                                        )}
                                    </div>
                                )}
                                <h3 className="mt-1 text-base font-bold text-slate-900">
                                    {postPreview.title}
                                </h3>
                                {postPreview.content && (
                                    <div
                                        className="prose prose-sm mt-2 max-w-none whitespace-pre-wrap text-slate-700 prose-a:font-medium prose-a:text-orange-600 prose-a:underline prose-a:decoration-orange-300 prose-a:underline-offset-2 prose-a:hover:text-orange-700 prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-blockquote:my-2 prose-pre:my-2"
                                        dangerouslySetInnerHTML={{ __html: sanitizeDescriptionHTML(postPreview.content) }}
                                    />
                                )}
                            </div>
                            {postPreview.imageUrls && postPreview.imageUrls.length > 0 && (
                                <div className="grid grid-cols-1 gap-2 border-t border-slate-200 p-2 sm:grid-cols-2">
                                    {postPreview.imageUrls.map((imageUrl, index) => (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            key={`${postPreview.id}-preview-image-${index}`}
                                            src={imageUrl}
                                            alt={`${postPreview.title} ${index + 1}`}
                                            className="max-h-64 w-full rounded-lg object-cover"
                                            loading="lazy"
                                        />
                                    ))}
                                </div>
                            )}
                        </article>
                    )}

                    {error && (
                        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {!user && (
                        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-600">
                            Vui lòng đăng nhập để bình luận.
                        </div>
                    )}

                    {user && (
                        <CommentList
                            comments={comments}
                            currentUserUid={user.uid}
                            onDelete={handleDeleteComment}
                            onEdit={handleEditComment}
                            onAddReply={handleAddReply}
                            onDeleteReply={handleDeleteReply}
                            onEditReply={handleEditReply}
                            onLike={handleLikeComment}
                            isLoading={isLoadingComments}
                            deletingCommentId={deletingCommentId}
                            deletingReplyId={deletingReplyId}
                            editingCommentId={editingCommentId}
                            editingReplyId={editingReplyId}
                            userAvatar={user.photoURL}
                            userName={user.displayName || 'Người dùng'}
                            isLiking={lisingCommentId}
                        />
                    )}
                </div>

                {/* Footer - Comment Form */}
                {user && (
                    <div className="border-t border-slate-200 px-6 py-4">
                        <CommentForm
                            onSubmit={handleAddComment}
                            isSubmitting={isSubmitting}
                            userAvatar={user.photoURL}
                            userName={user.displayName || 'Người dùng'}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
