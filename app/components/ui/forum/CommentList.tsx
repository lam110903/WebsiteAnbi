'use client';

import CommentItem from './CommentItem';

interface Reply {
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
    likes?: number;
}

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
    replies?: Reply[];
    likes?: number;
    liked?: boolean;
}

interface CommentListProps {
    comments: Comment[];
    currentUserUid?: string;
    onDelete: (commentId: string) => Promise<void>;
    onEdit?: (commentId: string, content: string) => Promise<void>;
    onAddReply?: (commentId: string, content: string, replyToName?: string, files?: File[], gifUrls?: string[]) => Promise<void>;
    onDeleteReply?: (replyId: string) => Promise<void>;
    onEditReply?: (replyId: string, content: string) => Promise<void>;
    onLike?: (commentId: string) => Promise<void>;
    isLoading?: boolean;
    deletingCommentId?: string | null;
    deletingReplyId?: string | null;
    editingCommentId?: string | null;
    editingReplyId?: string | null;
    userAvatar?: string | null;
    userName?: string;
    isLiking?: string | null;
}

export default function CommentList({
    comments,
    currentUserUid,
    onDelete,
    onEdit,
    onAddReply,
    onDeleteReply,
    onEditReply,
    onLike,
    isLoading = false,
    deletingCommentId = null,
    deletingReplyId = null,
    editingCommentId = null,
    editingReplyId = null,
    userAvatar,
    userName = 'Người dùng',
    isLiking = null,
}: CommentListProps) {
    if (isLoading) {
        return (
            <div className="py-4 text-center text-sm text-slate-500">
                Đang tải bình luận...
            </div>
        );
    }

    if (comments.length === 0) {
        return (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-sm text-slate-500">
                Chưa có bình luận nào. Hãy là người đầu tiên bình luận!
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {comments.map((comment) => {
                const isOwner = Boolean(
                    currentUserUid && comment.authorUid === currentUserUid
                );

                return (
                    <div key={comment.id} className="border-b border-slate-100 pb-4 last:border-b-0">
                        <CommentItem
                            id={comment.id}
                            authorName={comment.authorName}
                            authorAvatar={comment.authorAvatar}
                            authorBadge={comment.authorBadge}
                            content={comment.content}
                            imageUrls={comment.imageUrls || []}
                            createdAt={comment.createdAt}
                            updatedAt={comment.updatedAt}
                            isEdited={comment.isEdited}
                            isOwner={isOwner}
                            onDelete={onDelete}
                            onEdit={onEdit}
                            onAddReply={onAddReply}
                            onDeleteReply={onDeleteReply}
                            onEditReply={onEditReply}
                            onLike={onLike}
                            isDeleting={deletingCommentId === comment.id}
                            isEditing={editingCommentId === comment.id}
                            replies={comment.replies || []}
                            deletingReplyId={deletingReplyId}
                            editingReplyId={editingReplyId}
                            currentUserUid={currentUserUid}
                            userAvatar={userAvatar}
                            userName={userName}
                            likes={comment.likes || 0}
                            liked={comment.liked || false}
                            isLiking={isLiking === comment.id}
                        />
                    </div>
                );
            })}
        </div>
    );
}
