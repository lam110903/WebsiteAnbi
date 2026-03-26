'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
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
}

interface ReplyListProps {
    replies: Reply[];
    currentUserUid?: string;
    onAddReplyToReply: (targetReplyAuthorName: string, content: string, files?: File[], gifUrls?: string[]) => Promise<void>;
    onDeleteReply: (replyId: string) => Promise<void>;
    onEditReply: (replyId: string, content: string) => Promise<void>;
    deletingReplyId?: string | null;
    editingReplyId?: string | null;
    userAvatar?: string | null;
    userName?: string;
}

export default function ReplyList({
    replies,
    currentUserUid,
    onAddReplyToReply,
    onDeleteReply,
    onEditReply,
    deletingReplyId = null,
    editingReplyId = null,
    userAvatar,
    userName = 'Người dùng',
}: ReplyListProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [replyingToReplyId, setReplyingToReplyId] = useState<string | null>(null);
    const [replyingToReplyAuthorName, setReplyingToReplyAuthorName] = useState<string>('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState<string>('');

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

    if (replies.length === 0) return null;

    const displayedReplies = isExpanded ? replies : [];

    return (
        <div className="mt-3 ml-2 space-y-3 border-l-2 border-slate-100 pl-4">
            {!isExpanded && (
                <div className="pl-9">
                    <button
                        type="button"
                        onClick={() => setIsExpanded(true)}
                        className="text-sm font-semibold text-slate-600 transition hover:text-slate-800"
                    >
                        Xem tất cả {replies.length} phản hồi
                    </button>
                </div>
            )}

            {displayedReplies.map((reply) => {
                const isOwner = Boolean(currentUserUid && reply.authorUid === currentUserUid);
                const isReallyEdited = Boolean(
                    reply.isEdited || (reply.updatedAt && reply.updatedAt !== reply.createdAt)
                );

                return (
                    <div key={reply.id}>
                        <div className="flex gap-2">
                            <div className="shrink-0">
                                {reply.authorAvatar ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={reply.authorAvatar}
                                        alt={reply.authorName}
                                        className="h-7 w-7 rounded-full object-cover"
                                        loading="lazy"
                                    />
                                ) : (
                                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                                        {reply.authorName.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="rounded-lg bg-slate-100 px-3 py-2">
                                    <p className="text-xs font-semibold text-slate-800">{reply.authorName}</p>
                                    {editingId === reply.id ? (
                                        <div className="mt-1 space-y-2">
                                            <textarea
                                                value={editContent}
                                                onChange={(event) => setEditContent(event.target.value)}
                                                rows={2}
                                                className="w-full resize-none rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-400"
                                                disabled={editingReplyId === reply.id}
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const trimmed = editContent.trim();
                                                        if (!trimmed) return;
                                                        await onEditReply(reply.id, trimmed);
                                                        setEditingId(null);
                                                        setEditContent('');
                                                    }}
                                                    disabled={editingReplyId === reply.id || !editContent.trim()}
                                                    className="rounded bg-blue-500 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
                                                >
                                                    {editingReplyId === reply.id ? 'Đang lưu...' : 'Lưu'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingId(null);
                                                        setEditContent('');
                                                    }}
                                                    disabled={editingReplyId === reply.id}
                                                    className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                                >
                                                    Hủy
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <p className="mt-1 text-xs text-slate-700 whitespace-normal">
                                                {reply.replyToName && (
                                                    <span className="font-semibold text-blue-700">@{reply.replyToName} </span>
                                                )}
                                                {reply.replyToName && reply.content.startsWith(`@${reply.replyToName} `)
                                                    ? reply.content.slice(reply.replyToName.length + 2)
                                                    : reply.content}
                                            </p>
                                            {reply.imageUrls && reply.imageUrls.length > 0 && (
                                                <div className={`mt-2 grid gap-2 ${reply.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                                    {reply.imageUrls.map((url, index) => (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            key={`${reply.id}-media-${index}`}
                                                            src={url}
                                                            alt={`Reply media ${index + 1}`}
                                                            className="max-h-48 w-full rounded-md border border-slate-200 object-cover"
                                                            loading="lazy"
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>

                                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                                    <span>{formatTime(reply.createdAt)}</span>
                                    {isReallyEdited && <span>Đã chỉnh sửa</span>}
                                    {currentUserUid && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setReplyingToReplyId((prev) => (prev === reply.id ? null : reply.id));
                                                setReplyingToReplyAuthorName(reply.authorName);
                                            }}
                                            className="font-semibold text-slate-600 transition hover:text-slate-800"
                                        >
                                            Trả lời
                                        </button>
                                    )}
                                    {isOwner && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingId(reply.id);
                                                setEditContent(
                                                    reply.replyToName && reply.content.startsWith(`@${reply.replyToName} `)
                                                        ? reply.content.slice(reply.replyToName.length + 2)
                                                        : reply.content
                                                );
                                            }}
                                            className="font-semibold text-slate-600 transition hover:text-blue-600"
                                        >
                                            Sửa
                                        </button>
                                    )}
                                    {isOwner && (
                                        <button
                                            type="button"
                                            onClick={() => onDeleteReply(reply.id)}
                                            disabled={deletingReplyId === reply.id}
                                            className="inline-flex items-center gap-1 font-semibold text-slate-600 transition hover:text-red-600 disabled:opacity-50"
                                            aria-label="Xóa trả lời"
                                        >
                                            <Trash2 size={12} />
                                            Xóa
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {replyingToReplyId === reply.id && currentUserUid && (
                            <div className="pl-9">
                                <ReplyForm
                                    onSubmit={(content, files, gifUrls) => onAddReplyToReply(replyingToReplyAuthorName, content, files, gifUrls)}
                                    userAvatar={userAvatar}
                                    userName={userName}
                                    parentAuthorName={replyingToReplyAuthorName}
                                />
                            </div>
                        )}
                    </div>
                );
            })}

            {isExpanded && (
                <div className="pl-9">
                    <button
                        type="button"
                        onClick={() => {
                            setIsExpanded(false);
                            setReplyingToReplyId(null);
                            setEditingId(null);
                            setEditContent('');
                        }}
                        className="text-sm font-semibold text-slate-600 transition hover:text-slate-800"
                    >
                        Ẩn phản hồi
                    </button>
                </div>
            )}
        </div>
    );
}
