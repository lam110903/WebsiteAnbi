'use client';

import { useState } from 'react';
import { Trash2, Reply as ReplyIcon, Heart } from 'lucide-react';
import ReplyList from './ReplyList';
import ReplyForm from './ReplyForm';

interface Reply {
    id: string;
    authorName: string;
    authorAvatar?: string | null;
    content: string;
    imageUrls?: string[];
    replyToName?: string | null;
    createdAt: string;
    updatedAt?: string;
    isEdited?: boolean;
    authorUid: string;
    likes?: number;
}

interface CommentItemProps {
    id: string;
    authorName: string;
    authorAvatar?: string | null;
    content: string;
    imageUrls?: string[];
    createdAt: string;
    updatedAt?: string;
    isEdited?: boolean;
    isOwner: boolean;
    onDelete: (commentId: string) => Promise<void>;
    onEdit?: (commentId: string, content: string) => Promise<void>;
    onAddReply?: (commentId: string, content: string, replyToName?: string, files?: File[], gifUrls?: string[]) => Promise<void>;
    onDeleteReply?: (replyId: string) => Promise<void>;
    onEditReply?: (replyId: string, content: string) => Promise<void>;
    onLike?: (commentId: string) => Promise<void>;
    isDeleting?: boolean;
    isEditing?: boolean;
    replies?: Reply[];
    deletingReplyId?: string | null;
    editingReplyId?: string | null;
    currentUserUid?: string;
    userAvatar?: string | null;
    userName?: string;
    likes?: number;
    liked?: boolean;
    isLiking?: boolean;
}

export default function CommentItem({
    id,
    authorName,
    authorAvatar,
    content,
    imageUrls = [],
    createdAt,
    updatedAt,
    isEdited = false,
    isOwner,
    onDelete,
    onEdit,
    onAddReply,
    onDeleteReply,
    onEditReply,
    onLike,
    isDeleting = false,
    isEditing = false,
    replies = [],
    deletingReplyId = null,
    editingReplyId = null,
    currentUserUid,
    userAvatar,
    userName = 'Người dùng',
    likes = 0,
    liked = false,
    isLiking = false,
}: CommentItemProps) {
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [isSubmittingReply, setIsSubmittingReply] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editContent, setEditContent] = useState(content);
    const [localLikes, setLocalLikes] = useState(likes);
    const [localLiked, setLocalLiked] = useState(liked);

    const isReallyEdited = Boolean(isEdited || (updatedAt && updatedAt !== createdAt));

    const formatTime = (isoDate: string) => {
        const createdMs = new Date(isoDate).getTime();
        if (Number.isNaN(createdMs)) return '';

        const diffMs = Math.max(0, Date.now() - createdMs);
        const diffMinutes = Math.floor(diffMs / 60_000);
        const diffHours = Math.floor(diffMs / 3_600_000);

        if (diffMinutes < 1) return 'Vừa xong';
        if (diffMinutes < 60) return `${diffMinutes}p`;
        if (diffHours < 24) return `${diffHours}h`;

        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d`;
    };

    const handleLike = async () => {
        if (!onLike || !currentUserUid) return;

        const newLiked = !localLiked;
        const newLikes = newLiked ? localLikes + 1 : Math.max(0, localLikes - 1);

        setLocalLiked(newLiked);
        setLocalLikes(newLikes);

        try {
            await onLike(id);
        } catch {
            setLocalLiked(!newLiked);
            setLocalLikes(localLikes);
        }
    };

    const handleSubmitReply = async (replyContent: string, files: File[] = [], gifUrls: string[] = []) => {
        if (!onAddReply) return;

        try {
            setIsSubmittingReply(true);
            await onAddReply(id, replyContent, authorName, files, gifUrls);
            setShowReplyForm(false);
        } finally {
            setIsSubmittingReply(false);
        }
    };

    const handleSubmitReplyToReply = async (targetReplyAuthorName: string, replyContent: string, files: File[] = [], gifUrls: string[] = []) => {
        if (!onAddReply) return;
        await onAddReply(id, replyContent, targetReplyAuthorName, files, gifUrls);
    };

    const handleSaveEdit = async () => {
        if (!onEdit) return;
        const trimmed = editContent.trim();
        if (!trimmed) return;
        await onEdit(id, trimmed);
        setIsEditMode(false);
    };

    const handleCancelEdit = () => {
        setEditContent(content);
        setIsEditMode(false);
    };

    return (
        <div className="flex gap-3">
            <div className="shrink-0">
                {authorAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={authorAvatar}
                        alt={authorName}
                        className="h-9 w-9 rounded-full object-cover"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                        {authorName.charAt(0).toUpperCase()}
                    </div>
                )}
            </div>

            <div className="flex-1 min-w-0">
                {/* Comment Box */}
                <div className="rounded-lg bg-slate-100 px-3 py-2">
                    <p className="text-xs font-semibold text-slate-900">{authorName}</p>
                    {isEditMode ? (
                        <div className="mt-2 space-y-2">
                            <textarea
                                value={editContent}
                                onChange={(event) => setEditContent(event.target.value)}
                                rows={3}
                                className="w-full resize-none rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 outline-none focus:border-blue-400"
                                disabled={isEditing}
                            />
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleSaveEdit}
                                    disabled={isEditing || !editContent.trim()}
                                    className="rounded bg-blue-500 px-2 py-1 text-xs font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
                                >
                                    {isEditing ? 'Đang lưu...' : 'Lưu'}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    disabled={isEditing}
                                    className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <p className="mt-1 text-sm text-slate-800 whitespace-normal">{content}</p>
                            {imageUrls.length > 0 && (
                                <div className={`mt-2 grid gap-2 ${imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                    {imageUrls.map((url, index) => (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            key={`${id}-media-${index}`}
                                            src={url}
                                            alt={`Comment media ${index + 1}`}
                                            className="max-h-56 w-full rounded-lg border border-slate-200 object-cover"
                                            loading="lazy"
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Comment Meta & Actions */}
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                    <div className="flex items-center gap-3">
                        <span>{formatTime(createdAt)}</span>
                        {isReallyEdited && <span>Đã chỉnh sửa</span>}
                        {localLikes > 0 && (
                            <div className="flex items-center gap-1">
                                <Heart size={12} className="fill-red-500 text-red-500" />
                                <span>{localLikes}</span>
                            </div>
                        )}
                    </div>
                    {replies.length > 0 && (
                        <span>{replies.length} trả lời</span>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="mt-2 flex gap-4 border-t border-slate-200 pt-1">
                    <button
                        type="button"
                        onClick={handleLike}
                        disabled={isLiking || !currentUserUid}
                        className={`inline-flex items-center gap-1 text-xs font-semibold transition ${localLiked
                            ? 'text-red-500 hover:text-red-600'
                            : 'text-slate-600 hover:text-slate-800'
                            } disabled:opacity-50`}
                    >
                        <Heart size={12} className={localLiked ? 'fill-current' : ''} />
                        Thích
                    </button>

                    {currentUserUid && onAddReply && (
                        <button
                            type="button"
                            onClick={() => setShowReplyForm(!showReplyForm)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-slate-800"
                        >
                            <ReplyIcon size={12} />
                            Trả lời
                        </button>
                    )}

                    {isOwner && (
                        <button
                            type="button"
                            onClick={() => setIsEditMode(true)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-blue-600"
                        >
                            Sửa
                        </button>
                    )}

                    {isOwner && (
                        <button
                            type="button"
                            onClick={() => onDelete(id)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-red-600 disabled:opacity-50"
                            aria-label="Xóa bình luận"
                        >
                            <Trash2 size={12} />
                            Xóa
                        </button>
                    )}
                </div>

                {/* Reply Form */}
                {showReplyForm && currentUserUid && (
                    <ReplyForm
                        onSubmit={handleSubmitReply}
                        isSubmitting={isSubmittingReply}
                        userAvatar={userAvatar}
                        userName={userName}
                        parentAuthorName={authorName}
                    />
                )}

                {/* Replies List */}
                {replies.length > 0 && (
                    <ReplyList
                        replies={replies}
                        currentUserUid={currentUserUid}
                        onAddReplyToReply={handleSubmitReplyToReply}
                        onDeleteReply={onDeleteReply || (() => Promise.resolve())}
                        onEditReply={onEditReply || (async () => { })}
                        deletingReplyId={deletingReplyId}
                        editingReplyId={editingReplyId}
                        userAvatar={userAvatar}
                        userName={userName}
                    />
                )}
            </div>
        </div>
    );
}
