'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Send, MessageCircle, Trash2, Edit2, Star, ChevronDown, ChevronLeft, ChevronRight, Check, X, LogIn } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInWithRedirect } from 'firebase/auth';
import LoginModal from '@/app/components/ui/LoginModal';
import Image from 'next/image';

const ADMIN_NAME = 'CSKH - Anbi';
const PAGE_SIZE = 6;
const MAX_LENGTH = 1000;
const REPLIES_PREVIEW = 2;
const RATING_LABELS = ['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Tuyệt vời'];
const AVATAR_GRADIENTS = [
    'from-rose-400 to-pink-600',
    'from-orange-400 to-amber-600',
    'from-emerald-400 to-teal-600',
    'from-cyan-400 to-blue-600',
    'from-violet-400 to-purple-600',
    'from-fuchsia-400 to-rose-600',
    'from-lime-400 to-green-600',
    'from-indigo-400 to-blue-600',
];

interface Comment {
    _id: string;
    userId: string;
    userName: string;
    userEmail: string;
    userAvatar?: string;
    content: string;
    rating?: number;
    isPurchased?: boolean;
    replies?: Reply[];
    isEdited?: boolean;
    createdAt: string;
}

interface Reply {
    _id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    content: string;
    isEdited?: boolean;
    createdAt: string;
}

interface CommentProps {
    productId: string;
    productName?: string;
}

type SortKey = 'newest' | 'highest' | 'lowest';

/* ---------- Helpers ---------- */

function timeAgo(dateString: string) {
    const diff = Date.now() - new Date(dateString).getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'Vừa xong';
    if (min < 60) return `${min} phút trước`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} giờ trước`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day} ngày trước`;
    return new Date(dateString).toLocaleDateString('vi-VN');
}

function fullDate(dateString: string) {
    return new Date(dateString).toLocaleString('vi-VN', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getAvatarGradient(seed: string) {
    let hash = 0;
    for (let index = 0; index < seed.length; index++) {
        hash = (hash * 31 + seed.charCodeAt(index)) | 0;
    }
    return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

/* ---------- Small UI pieces ---------- */

function Avatar({ src, name, seed, size = 40, admin = false }: { src?: string; name: string; seed?: string; size?: number; admin?: boolean }) {
    const ring = admin ? 'ring-2 ring-blue-500 ring-offset-2' : '';
    const style = { width: size, height: size };
    if (src) {
        return (
            <Image
                src={src}
                alt={name}
                width={size}
                height={size}
                style={style}
                className={`rounded-full object-cover shrink-0 ${ring}`}
            />
        );
    }
    return (
        <div
            style={style}
            className={`rounded-full bg-linear-to-br ${getAvatarGradient(seed || name)} flex items-center justify-center shrink-0 ${ring}`}
        >
            <span className="font-semibold text-white" style={{ fontSize: size * 0.4 }}>
                {(name?.[0] || '?').toUpperCase()}
            </span>
        </div>
    );
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
    return (
        <div className="flex items-center gap-0.5" role="img" aria-label={`${value} trên 5 sao`}>
            {[1, 2, 3, 4, 5].map((s) => (
                <Star
                    key={s}
                    size={size}
                    className={s <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-gray-100 text-gray-300'}
                />
            ))}
        </div>
    );
}

function AdminBadge() {
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
            <Image src="/tichxanh.png" alt="" width={16} height={16} className="h-4 w-4" />
            Hỗ trợ viên
        </span>
    );
}

/** Ô nhập dùng chung cho: trả lời, sửa bình luận, sửa trả lời */
function InlineEditor({
    value,
    onChange,
    onCancel,
    onSubmit,
    submitLabel,
    placeholder,
    busy = false,
}: {
    value: string;
    onChange: (v: string) => void;
    onCancel: () => void;
    onSubmit: () => void;
    submitLabel: string;
    placeholder?: string;
    busy?: boolean;
}) {
    const ref = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (el) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
        }
    }, []);

    return (
        <div className="mt-3 rounded-xl border border-gray-200 bg-white p-2 shadow-sm focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <textarea
                ref={ref}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') onCancel();
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSubmit();
                }}
                placeholder={placeholder}
                maxLength={MAX_LENGTH}
                rows={3}
                className="w-full resize-none bg-transparent p-1 text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
            />
            <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-gray-400 hidden sm:inline">Ctrl + Enter để gửi · Esc để hủy</span>
                <div className="ml-auto flex gap-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
                    >
                        Hủy
                    </button>
                    <button
                        type="button"
                        onClick={onSubmit}
                        disabled={busy || !value.trim()}
                        className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                        {submitLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

/** Nút sửa / xóa, xóa có xác nhận ngay tại chỗ thay cho confirm() */
function OwnerActions({
    confirming,
    onEdit,
    onAskDelete,
    onCancelDelete,
    onConfirmDelete,
}: {
    confirming: boolean;
    onEdit: () => void;
    onAskDelete: () => void;
    onCancelDelete: () => void;
    onConfirmDelete: () => void;
}) {
    if (confirming) {
        return (
            <div className="flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-xs">
                <span className="font-medium text-red-700">Xóa?</span>
                <button onClick={onConfirmDelete} className="rounded p-1 text-red-600 hover:bg-red-100" title="Xác nhận xóa">
                    <Check size={14} />
                </button>
                <button onClick={onCancelDelete} className="rounded p-1 text-gray-500 hover:bg-gray-100" title="Hủy">
                    <X size={14} />
                </button>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-1">
            <button
                onClick={onEdit}
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                title="Sửa"
                aria-label="Sửa"
            >
                <Edit2 size={15} />
            </button>
            <button
                onClick={onAskDelete}
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                title="Xóa"
                aria-label="Xóa"
            >
                <Trash2 size={15} />
            </button>
        </div>
    );
}

/* ---------- Main component ---------- */

function Comment({ productId, productName }: CommentProps) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [comments, setComments] = useState<Comment[]>([]);
    const [fetching, setFetching] = useState(true);

    // Form gửi bình luận
    const [comment, setComment] = useState('');
    const [selectedRating, setSelectedRating] = useState<number | null>(null);
    const [hoveredRating, setHoveredRating] = useState<number | null>(null);
    const [ratingError, setRatingError] = useState(false);
    const [submitLoading, setSubmitLoading] = useState(false);

    // Trả lời / sửa / xóa (mỗi thứ chỉ mở một chỗ tại một thời điểm)
    const [replyTarget, setReplyTarget] = useState<{ key: string; commentId: string; text: string } | null>(null);
    const [editing, setEditing] = useState<{ commentId: string; replyId?: string; text: string } | null>(null);
    const [deleteKey, setDeleteKey] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // Hiển thị
    const [currentPage, setCurrentPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [sort, setSort] = useState<SortKey>('newest');
    const [filterStar, setFilterStar] = useState<number | null>(null);
    const [toast, setToast] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

    const showToast = useCallback((message: string, type: 'error' | 'success' = 'error') => {
        setToast({ type, message });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3500);
        return () => clearTimeout(t);
    }, [toast]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth!, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const fetchComments = useCallback(async () => {
        if (!productId) {
            console.warn('productId không được cung cấp');
            return;
        }
        try {
            const res = await fetch(`/api/commentMMO?productId=${productId}`);
            if (res.ok) {
                setComments(await res.json());
            } else {
                console.error('Lỗi fetch:', res.status, res.statusText);
            }
        } catch (err) {
            console.error('Lỗi khi tải bình luận:', err);
        } finally {
            setFetching(false);
        }
    }, [productId]);

    useEffect(() => {
        if (productId) fetchComments();
    }, [productId, fetchComments]);

    const handleGoogleSignIn = async () => {
        try {
            await signInWithPopup(auth!, new GoogleAuthProvider());
            setShowLoginModal(false);
        } catch (error) {
            console.error('Google Sign-In error:', error);
        }
    };

    const handleGoogleSignInRedirect = async () => {
        try {
            await signInWithRedirect(auth!, new GoogleAuthProvider());
        } catch (error) {
            console.error('Google Sign-In Redirect error:', error);
        }
    };

    /* ----- Thống kê đánh giá ----- */
    const stats = useMemo(() => {
        const dist = [0, 0, 0, 0, 0, 0];
        let total = 0;
        let sum = 0;
        comments.forEach((c) => {
            if (typeof c.rating === 'number' && c.rating >= 1 && c.rating <= 5) {
                dist[c.rating]++;
                total++;
                sum += c.rating;
            }
        });
        return { dist, total, avg: total ? sum / total : 0 };
    }, [comments]);

    const visibleList = useMemo(() => {
        const list = filterStar ? comments.filter((c) => c.rating === filterStar) : [...comments];
        if (sort === 'highest') list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        else if (sort === 'lowest') list.sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0));
        else list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return list;
    }, [comments, sort, filterStar]);
    const pageCount = Math.max(1, Math.ceil(visibleList.length / PAGE_SIZE));
    const safeCurrentPage = Math.min(currentPage, pageCount);
    const pageNumbers = Array.from(
        { length: Math.min(5, pageCount) },
        (_, index) => Math.max(1, Math.min(safeCurrentPage - 2, pageCount - 4)) + index
    );
    const pageComments = visibleList.slice(
        (safeCurrentPage - 1) * PAGE_SIZE,
        safeCurrentPage * PAGE_SIZE
    );

    /* ----- Actions ----- */

    const requireLogin = () => {
        if (!user) {
            setShowLoginModal(true);
            return true;
        }
        return false;
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();

        if (!productId) {
            showToast('Không thể xác định sản phẩm');
            return;
        }
        if (requireLogin() || !user) return;
        if (selectedRating === null) {
            setRatingError(true);
            return;
        }
        if (!comment.trim()) return;

        setSubmitLoading(true);
        try {
            const res = await fetch('/api/commentMMO', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId,
                    productName,
                    userId: user.uid,
                    userName: user.displayName || 'Anonymous',
                    userEmail: user.email,
                    userAvatar: user.photoURL,
                    content: comment,
                    rating: selectedRating,
                }),
            });

            if (res.ok) {
                const data = await res.json();
                setComments((prev) => [data.comment, ...prev]);
                setComment('');
                setSelectedRating(null);
                setRatingError(false);
                setSort('newest');
                setFilterStar(null);
                setCurrentPage(1);
                showToast('Đã gửi bình luận', 'success');
            } else {
                const errorData = await res.json().catch(() => ({}));
                showToast(errorData.error || 'Không thể gửi bình luận');
            }
        } catch (err) {
            showToast('Lỗi kết nối: ' + (err instanceof Error ? err.message : 'Không xác định'));
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleReply = async () => {
        if (!replyTarget || requireLogin() || !user) return;
        if (!replyTarget.text.trim()) return;

        setBusy(true);
        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId: replyTarget.commentId,
                    userId: user.uid,
                    userName: user.displayName || 'Anonymous',
                    userAvatar: user.photoURL,
                    content: replyTarget.text,
                }),
            });

            if (res.ok) {
                const data = await res.json();
                const id = replyTarget.commentId;
                setComments((prev) => prev.map((c) => (c._id === id ? data.comment : c)));
                setExpanded((prev) => new Set(prev).add(id));
                setReplyTarget(null);
            } else {
                const errorData = await res.json().catch(() => ({}));
                showToast(errorData.error || 'Không thể gửi trả lời');
            }
        } catch (err) {
            console.error('Lỗi khi gửi trả lời:', err);
            showToast('Không thể gửi trả lời');
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteComment = async (commentId: string) => {
        setDeleteKey(null);
        try {
            const res = await fetch(`/api/commentMMO?commentId=${commentId}`, { method: 'DELETE' });
            if (res.ok) {
                setComments((prev) => prev.filter((c) => c._id !== commentId));
                showToast('Đã xóa bình luận', 'success');
            } else {
                showToast('Không thể xóa bình luận');
            }
        } catch (err) {
            console.error('Lỗi khi xóa bình luận:', err);
            showToast('Không thể xóa bình luận');
        }
    };

    const handleDeleteReply = async (commentId: string, replyId: string) => {
        setDeleteKey(null);
        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ commentId, replyId }),
            });
            if (res.ok) {
                setComments((prev) =>
                    prev.map((c) =>
                        c._id === commentId ? { ...c, replies: c.replies?.filter((r) => r._id !== replyId) } : c
                    )
                );
                showToast('Đã xóa trả lời', 'success');
            } else {
                showToast('Không thể xóa trả lời');
            }
        } catch (err) {
            console.error('Lỗi khi xóa trả lời:', err);
            showToast('Không thể xóa trả lời');
        }
    };

    const handleSaveEdit = async () => {
        if (!editing || !editing.text.trim()) return;
        const { commentId, replyId, text } = editing;

        setBusy(true);
        try {
            if (replyId) {
                const res = await fetch('/api/commentMMO/reply', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ commentId, replyId, content: text }),
                });
                if (res.ok) {
                    const data = await res.json();
                    setComments((prev) => prev.map((c) => (c._id === commentId ? data.comment : c)));
                    setEditing(null);
                } else {
                    const errorData = await res.json().catch(() => ({}));
                    showToast(errorData.error || 'Không thể cập nhật trả lời');
                }
            } else {
                const res = await fetch('/api/commentMMO', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ commentId, content: text }),
                });
                if (res.ok) {
                    setComments((prev) =>
                        prev.map((c) => (c._id === commentId ? { ...c, content: text, isEdited: true } : c))
                    );
                    setEditing(null);
                } else {
                    const errorData = await res.json().catch(() => ({}));
                    showToast(errorData.error || 'Không thể cập nhật bình luận');
                }
            }
        } catch (err) {
            showToast('Lỗi kết nối: ' + (err instanceof Error ? err.message : 'Không xác định'));
        } finally {
            setBusy(false);
        }
    };

    const startReply = (key: string, commentId: string, mention: string) => {
        if (requireLogin()) return;
        setEditing(null);
        setReplyTarget((prev) => (prev?.key === key ? null : { key, commentId, text: `@${mention} ` }));
    };

    const previewRating = hoveredRating ?? selectedRating ?? 0;
    const canWrite = !!user && !loading;

    /* ---------- Render ---------- */

    return (
        <>
            <section className="comment-section rounded-2xl bg-white p-4 sm:p-6 md:ml-8">
                {/* Tiêu đề */}
                <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">
                            Đánh giá &amp; bình luận
                            {comments.length > 0 && (
                                <span className="ml-2 text-base font-medium text-gray-400">({comments.length})</span>
                            )}
                        </h2>

                    </div>
                </div>

                {/* Tổng quan đánh giá */}
                {stats.total > 0 && (
                    <div className="mb-6 flex flex-col gap-5 rounded-xl bg-gray-50 p-4 sm:flex-row sm:items-center sm:gap-8">
                        <div className="flex flex-col items-center sm:min-w-30">
                            <span className="text-4xl font-bold text-gray-900">{stats.avg.toFixed(1)}</span>
                            <Stars value={stats.avg} size={16} />
                            <span className="mt-1 text-xs text-gray-500">{stats.total} đánh giá</span>
                        </div>
                        <div className="flex-1 space-y-1">
                            {[5, 4, 3, 2, 1].map((star) => {
                                const count = stats.dist[star];
                                const pct = stats.total ? (count / stats.total) * 100 : 0;
                                const active = filterStar === star;
                                return (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => {
                                            setFilterStar(active ? null : star);
                                            setCurrentPage(1);
                                        }}
                                        className={`flex w-full items-center gap-2 rounded px-1 py-0.5 text-xs transition hover:bg-white ${active ? 'bg-white ring-1 ring-blue-300' : ''}`}
                                        aria-pressed={active}
                                    >
                                        <span className="flex w-8 items-center gap-0.5 text-gray-600">
                                            {star} <Star size={11} className="fill-amber-400 text-amber-400" />
                                        </span>
                                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                                            <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                                        </span>
                                        <span className="w-6 text-right text-gray-500">{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Form gửi bình luận */}
                <form onSubmit={handleSubmit} className="mb-8 rounded-xl border border-gray-200 p-4">
                    <div className="flex gap-3">
                        <div className="hidden sm:block">
                            <Avatar
                                src={user?.photoURL || undefined}
                                name={user?.displayName || '?'}
                                seed={user?.uid || user?.displayName || '?'}
                                size={40}
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="text-sm font-semibold text-gray-700">
                                    Bạn thấy sản phẩm thế nào? <span className="text-red-500">*</span>
                                </span>
                                <div className="flex items-center" onMouseLeave={() => setHoveredRating(null)}>
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <button
                                            key={rating}
                                            type="button"
                                            disabled={submitLoading}
                                            onMouseEnter={() => setHoveredRating(rating)}
                                            onFocus={() => setHoveredRating(rating)}
                                            onBlur={() => setHoveredRating(null)}
                                            onClick={() => {
                                                if (requireLogin()) return;
                                                setSelectedRating(rating);
                                                setRatingError(false);
                                            }}
                                            aria-label={`${rating} sao - ${RATING_LABELS[rating]}`}
                                            aria-pressed={selectedRating === rating}
                                            className="rounded p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-50"
                                        >
                                            <Star
                                                size={28}
                                                className={`transition-colors ${rating <= previewRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                                            />
                                        </button>
                                    ))}
                                    <span className={`ml-2 min-w-20 text-sm ${previewRating ? 'font-medium text-amber-600' : 'text-gray-400'}`}>
                                        {previewRating ? RATING_LABELS[previewRating] : 'Chọn số sao'}
                                    </span>
                                </div>
                            </div>
                            {ratingError && (
                                <p className="mb-2 text-sm text-red-600" role="alert">
                                    Vui lòng chọn số sao trước khi gửi.
                                </p>
                            )}

                            <div className="relative">
                                <textarea
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    onFocus={() => {
                                        if (!loading && !user) setShowLoginModal(true);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit();
                                    }}
                                    readOnly={!canWrite}
                                    maxLength={MAX_LENGTH}
                                    placeholder={!user ? 'Đăng nhập để chia sẻ cảm nhận của bạn' : 'Chia sẻ cảm nhận của bạn về sản phẩm...'}
                                    rows={4}
                                    className={`w-full resize-none rounded-lg border border-gray-300 p-3 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 ${!canWrite ? 'cursor-pointer bg-gray-50' : ''}`}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-3">
                                <span className="text-xs text-gray-400">
                                    {comment.length}/{MAX_LENGTH}
                                </span>
                                {user || loading ? (
                                    <button
                                        type="submit"
                                        disabled={loading || submitLoading || !comment.trim()}
                                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                                    >
                                        <Send size={16} />
                                        {loading ? 'Đang kiểm tra...' : submitLoading ? 'Đang gửi...' : 'Gửi bình luận'}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowLoginModal(true)}
                                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white transition hover:bg-blue-700"
                                    >
                                        <LogIn size={16} /> Đăng nhập để bình luận
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </form>

                {/* Thanh sắp xếp / lọc */}
                {comments.length > 1 && (
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                        <div className="flex rounded-lg bg-gray-100 p-1 text-sm">
                            {([
                                ['newest', 'Mới nhất'],
                                ['highest', 'Sao cao'],
                                ['lowest', 'Sao thấp'],
                            ] as [SortKey, string][]).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => {
                                        setSort(key);
                                        setCurrentPage(1);
                                    }}
                                    className={`rounded-md px-3 py-1 font-medium transition ${sort === key ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {filterStar && (
                            <button
                                type="button"
                                onClick={() => {
                                    setFilterStar(null);
                                    setCurrentPage(1);
                                }}
                                className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700 hover:bg-amber-100"
                            >
                                {filterStar} sao <X size={14} />
                            </button>
                        )}
                    </div>
                )}

                {/* Danh sách bình luận */}
                <div>
                    {fetching && (
                        <div className="space-y-6 pt-6">
                            {[0, 1].map((i) => (
                                <div key={i} className="flex animate-pulse gap-4">
                                    <div className="h-10 w-10 rounded-full bg-gray-200" />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-3 w-1/4 rounded bg-gray-200" />
                                        <div className="h-3 w-3/4 rounded bg-gray-200" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {pageComments.map((c) => {
                        const isAdmin = c.userName === ADMIN_NAME;
                        const isOwner = user?.uid === c.userId;
                        const replies = c.replies ?? [];
                        const isExpanded = expanded.has(c._id);
                        const shownReplies = isExpanded ? replies : replies.slice(0, REPLIES_PREVIEW);
                        const hiddenCount = replies.length - shownReplies.length;
                        const isEditingThis = editing?.commentId === c._id && !editing.replyId;

                        return (
                            <article key={c._id} className="border-t border-gray-100 py-5 first:border-t-0">
                                <div className="flex gap-3 sm:gap-4">
                                    <Avatar src={c.userAvatar} name={c.userName} seed={c.userId} size={40} admin={isAdmin} />

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className={`font-semibold ${isAdmin ? 'text-green-600' : 'text-gray-900'}`}>{c.userName}</p>
                                                    {isAdmin && <AdminBadge />}
                                                    {c.isPurchased && (
                                                        <span className="text-xs font-medium text-green-600">Đã mua hàng</span>
                                                    )}
                                                </div>
                                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                                                    {typeof c.rating === 'number' && c.rating >= 1 && c.rating <= 5 && (
                                                        <>
                                                            <Stars value={c.rating} />
                                                            <span className="font-medium text-amber-600">{RATING_LABELS[c.rating]}</span>
                                                        </>
                                                    )}
                                                    <span title={fullDate(c.createdAt)}>{timeAgo(c.createdAt)}</span>
                                                    {c.isEdited && <span className="text-gray-400">(đã chỉnh sửa)</span>}
                                                </div>
                                            </div>

                                            {isOwner && (
                                                <OwnerActions
                                                    confirming={deleteKey === `c:${c._id}`}
                                                    onEdit={() => {
                                                        setReplyTarget(null);
                                                        setEditing({ commentId: c._id, text: c.content });
                                                    }}
                                                    onAskDelete={() => setDeleteKey(`c:${c._id}`)}
                                                    onCancelDelete={() => setDeleteKey(null)}
                                                    onConfirmDelete={() => handleDeleteComment(c._id)}
                                                />
                                            )}
                                        </div>

                                        {isEditingThis ? (
                                            <InlineEditor
                                                value={editing!.text}
                                                onChange={(v) => setEditing({ ...editing!, text: v })}
                                                onCancel={() => setEditing(null)}
                                                onSubmit={handleSaveEdit}
                                                submitLabel="Lưu"
                                                placeholder="Sửa nội dung bình luận..."
                                                busy={busy}
                                            />
                                        ) : (
                                            <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-gray-700">{c.content}</p>
                                        )}

                                        <button
                                            onClick={() => startReply(`c:${c._id}`, c._id, c.userName)}
                                            className="mt-2 flex items-center gap-1 rounded-lg px-2 py-1 -ml-2 text-sm font-medium text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                                        >
                                            <MessageCircle size={14} /> Trả lời
                                        </button>

                                        {replyTarget?.key === `c:${c._id}` && (
                                            <InlineEditor
                                                value={replyTarget.text}
                                                onChange={(v) => setReplyTarget({ ...replyTarget, text: v })}
                                                onCancel={() => setReplyTarget(null)}
                                                onSubmit={handleReply}
                                                submitLabel="Gửi trả lời"
                                                placeholder="Nhập trả lời..."
                                                busy={busy}
                                            />
                                        )}

                                        {/* Trả lời */}
                                        {replies.length > 0 && (
                                            <div className="mt-3 space-y-3 border-l-2 border-gray-100 pl-3 sm:pl-4">
                                                {shownReplies.map((reply) => {
                                                    const replyKey = `r:${c._id}:${reply._id}`;
                                                    const replyAdmin = reply.userName === ADMIN_NAME;
                                                    const replyOwner = user?.uid === reply.userId;
                                                    const isEditingReply = editing?.replyId === reply._id;

                                                    return (
                                                        <div key={reply._id} className="flex gap-3 rounded-xl bg-gray-50 p-3">
                                                            <Avatar src={reply.userAvatar} name={reply.userName} seed={reply.userId} size={32} admin={replyAdmin} />
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-start justify-between gap-2">
                                                                    <div>
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <p className={`text-sm font-semibold ${replyAdmin ? 'text-blue-600' : 'text-gray-900'}`}>
                                                                                {reply.userName}
                                                                            </p>
                                                                            {replyAdmin && <AdminBadge />}
                                                                        </div>
                                                                        <p className="text-xs text-gray-500">
                                                                            <span title={fullDate(reply.createdAt)}>{timeAgo(reply.createdAt)}</span>
                                                                            {reply.isEdited && <span className="ml-2 text-gray-400">(đã chỉnh sửa)</span>}
                                                                        </p>
                                                                    </div>
                                                                    {replyOwner && (
                                                                        <OwnerActions
                                                                            confirming={deleteKey === replyKey}
                                                                            onEdit={() => {
                                                                                setReplyTarget(null);
                                                                                setEditing({ commentId: c._id, replyId: reply._id, text: reply.content });
                                                                            }}
                                                                            onAskDelete={() => setDeleteKey(replyKey)}
                                                                            onCancelDelete={() => setDeleteKey(null)}
                                                                            onConfirmDelete={() => handleDeleteReply(c._id, reply._id)}
                                                                        />
                                                                    )}
                                                                </div>

                                                                {isEditingReply ? (
                                                                    <InlineEditor
                                                                        value={editing!.text}
                                                                        onChange={(v) => setEditing({ ...editing!, text: v })}
                                                                        onCancel={() => setEditing(null)}
                                                                        onSubmit={handleSaveEdit}
                                                                        submitLabel="Lưu"
                                                                        placeholder="Sửa nội dung trả lời..."
                                                                        busy={busy}
                                                                    />
                                                                ) : (
                                                                    <p className="mt-1.5 whitespace-pre-wrap wrap-break-word text-sm text-gray-700">{reply.content}</p>
                                                                )}

                                                                <button
                                                                    onClick={() => startReply(replyKey, c._id, reply.userName)}
                                                                    className="mt-1.5 flex items-center gap-1 rounded px-1.5 py-0.5 -ml-1.5 text-xs font-medium text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
                                                                >
                                                                    <MessageCircle size={12} /> Trả lời
                                                                </button>

                                                                {replyTarget?.key === replyKey && (
                                                                    <InlineEditor
                                                                        value={replyTarget.text}
                                                                        onChange={(v) => setReplyTarget({ ...replyTarget, text: v })}
                                                                        onCancel={() => setReplyTarget(null)}
                                                                        onSubmit={handleReply}
                                                                        submitLabel="Gửi"
                                                                        placeholder="Nhập trả lời..."
                                                                        busy={busy}
                                                                    />
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}

                                                {replies.length > REPLIES_PREVIEW && (
                                                    <button
                                                        onClick={() =>
                                                            setExpanded((prev) => {
                                                                const next = new Set(prev);
                                                                if (next.has(c._id)) next.delete(c._id);
                                                                else next.add(c._id);
                                                                return next;
                                                            })
                                                        }
                                                        className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                                                    >
                                                        <ChevronDown size={16} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                                        {isExpanded ? 'Thu gọn' : `Xem thêm ${hiddenCount} trả lời`}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </article>
                        );
                    })}

                    {pageCount > 1 && (
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row">
                            <p className="text-sm text-gray-500">
                                Trang {safeCurrentPage}/{pageCount}
                                <span className="ml-2 text-gray-400">
                                    ({(safeCurrentPage - 1) * PAGE_SIZE + 1}–{Math.min(safeCurrentPage * PAGE_SIZE, visibleList.length)} trong {visibleList.length})
                                </span>
                            </p>
                            <nav aria-label="Phân trang bình luận" className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(safeCurrentPage - 1)}
                                    disabled={safeCurrentPage === 1}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={16} />
                                    <span className="hidden sm:inline">Trước</span>
                                </button>
                                {pageNumbers[0] > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage(1)}
                                            className="h-9 min-w-9 rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                                        >
                                            1
                                        </button>
                                        {pageNumbers[0] > 2 && <span className="px-1 text-gray-400">…</span>}
                                    </>
                                )}
                                {pageNumbers.map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        onClick={() => setCurrentPage(page)}
                                        aria-current={safeCurrentPage === page ? 'page' : undefined}
                                        className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition ${safeCurrentPage === page
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-600 hover:bg-gray-100'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                {pageNumbers[pageNumbers.length - 1] < pageCount && (
                                    <>
                                        {pageNumbers[pageNumbers.length - 1] < pageCount - 1 && (
                                            <span className="px-1 text-gray-400">…</span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage(pageCount)}
                                            className="h-9 min-w-9 rounded-lg px-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                                        >
                                            {pageCount}
                                        </button>
                                    </>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(safeCurrentPage + 1)}
                                    disabled={safeCurrentPage === pageCount}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <span className="hidden sm:inline">Sau</span>
                                    <ChevronRight size={16} />
                                </button>
                            </nav>
                        </div>
                    )}

                    {!fetching && comments.length === 0 && (
                        <div className="py-10 text-center">
                            <MessageCircle size={36} className="mx-auto mb-2 text-gray-300" />
                            <p className="text-gray-500">Chưa có bình luận nào. Hãy là người đầu tiên đánh giá sản phẩm này!</p>
                        </div>
                    )}

                    {!fetching && comments.length > 0 && visibleList.length === 0 && (
                        <p className="py-8 text-center text-gray-500">Không có đánh giá {filterStar} sao nào.</p>
                    )}
                </div>
            </section>

            {/* Thông báo */}
            {toast && (
                <div
                    role="status"
                    className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}
                >
                    {toast.message}
                </div>
            )}

            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={handleGoogleSignInRedirect}
            />
        </>
    );
}

export default Comment;