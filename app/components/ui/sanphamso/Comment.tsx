'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Send, MessageCircle, Trash2, Edit2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInWithRedirect } from 'firebase/auth';
import LoginModal from '@/app/components/ui/LoginModal';
import Image from 'next/image';

const ADMIN_NAME = 'CSKH - Anbi';

interface Comment {
    _id: string;
    userId: string;
    userName: string;
    userEmail: string;
    userAvatar?: string;
    content: string;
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

function Comment({ productId, productName }: CommentProps) {
    const [comment, setComment] = useState('');
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [comments, setComments] = useState<Comment[]>([]);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [replyingToReply, setReplyingToReply] = useState<string | null>(null);
    const [replyToReplyText, setReplyToReplyText] = useState('');
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editingContent, setEditingContent] = useState('');
    const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
    const [editingReplyContent, setEditingReplyContent] = useState('');
    const [displayedCommentsCount, setDisplayedCommentsCount] = useState(5);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth!, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    // Fetch comments
    const fetchComments = useCallback(async () => {
        if (!productId) {
            console.warn('productId không được cung cấp');
            return;
        }
        try {
            const res = await fetch(`/api/commentMMO?productId=${productId}`);
            if (res.ok) {
                const data = await res.json();
                setComments(data);
            } else {
                console.error('Lỗi fetch:', res.status, res.statusText);
            }
        } catch (err) {
            console.error('Lỗi khi tải bình luận:', err);
        }
    }, [productId]);

    useEffect(() => {
        if (productId) {
            fetchComments();
        }
    }, [productId, fetchComments]);

    const handleGoogleSignIn = async () => {
        try {
            const provider = new GoogleAuthProvider();
            await signInWithPopup(auth!, provider);
            setShowLoginModal(false);
        } catch (error) {
            console.error('Google Sign-In error:', error);
        }
    };

    const handleGoogleSignInRedirect = async () => {
        try {
            const provider = new GoogleAuthProvider();
            await signInWithRedirect(auth!, provider);
        } catch (error) {
            console.error('Google Sign-In Redirect error:', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!productId) {
            console.error('Lỗi: productId không được cung cấp');
            alert('Lỗi: Không thể xác định sản phẩm');
            return;
        }

        if (!user) {
            setShowLoginModal(true);
            return;
        }

        if (!comment.trim()) {
            return;
        }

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
                }),
            });

            if (res.ok) {
                const responseData = await res.json();
                setComments([responseData.comment, ...comments]);
                setComment('');
            } else {
                const errorData = await res.json();
                console.error('Lỗi API:', res.status, errorData);
                alert('Lỗi: ' + (errorData.error || 'Không thể gửi bình luận'));
            }
        } catch (err) {
            console.error('Lỗi khi gửi bình luận:', err);
            alert('Lỗi server: ' + (err instanceof Error ? err.message : 'Không xác định'));
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleReply = async (commentId: string) => {
        if (!user) {
            setShowLoginModal(true);
            return;
        }

        const isReplyingToReply = replyingToReply !== null;
        const textToSend = isReplyingToReply ? replyToReplyText : replyText;

        if (!textToSend.trim()) {
            return;
        }

        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId,
                    userId: user.uid,
                    userName: user.displayName || 'Anonymous',
                    userAvatar: user.photoURL,
                    content: textToSend,
                }),
            });

            if (res.ok) {
                const updatedComment = await res.json();
                setComments(
                    comments.map((c) =>
                        c._id === commentId ? updatedComment.comment : c
                    )
                );
                setReplyText('');
                setReplyToReplyText('');
                setReplyingTo(null);
                setReplyingToReply(null);
            }
        } catch (err) {
            console.error('Lỗi khi gửi trả lời:', err);
        }
    };

    const handleDeleteComment = async (commentId: string) => {
        if (!confirm('Bạn chắc chắn muốn xóa bình luận này?')) return;

        try {
            const res = await fetch(`/api/commentMMO?commentId=${commentId}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                setComments(comments.filter((c) => c._id !== commentId));
            }
        } catch (err) {
            console.error('Lỗi khi xóa bình luận:', err);
        }
    };

    const handleEditComment = async (commentId: string) => {
        if (!editingContent.trim()) {
            return;
        }

        try {
            const res = await fetch('/api/commentMMO', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId,
                    content: editingContent,
                }),
            });

            if (res.ok) {
                setComments(
                    comments.map((c) =>
                        c._id === commentId ? { ...c, content: editingContent } : c
                    )
                );
                setEditingCommentId(null);
                setEditingContent('');
            } else {
                const errorData = await res.json();
                console.error('Lỗi API:', res.status, errorData);
                alert('Lỗi: ' + (errorData.error || 'Không thể cập nhật bình luận'));
            }
        } catch (err) {
            console.error('Lỗi khi cập nhật bình luận:', err);
            alert('Lỗi server: ' + (err instanceof Error ? err.message : 'Không xác định'));
        }
    };

    const handleEditReply = async (commentId: string, replyId: string) => {
        if (!editingReplyContent.trim()) {
            return;
        }

        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId,
                    replyId,
                    content: editingReplyContent,
                }),
            });

            if (res.ok) {
                const responseData = await res.json();
                setComments(
                    comments.map((c) =>
                        c._id === commentId ? responseData.comment : c
                    )
                );
                setEditingReplyId(null);
                setEditingReplyContent('');
            } else {
                const errorData = await res.json();
                console.error('Lỗi API:', res.status, errorData);
                alert('Lỗi: ' + (errorData.error || 'Không thể cập nhật trả lời'));
            }
        } catch (err) {
            console.error('Lỗi khi cập nhật trả lời:', err);
            alert('Lỗi server: ' + (err instanceof Error ? err.message : 'Không xác định'));
        }
    };

    const handleDeleteReply = async (commentId: string, replyId: string) => {
        if (!confirm('Bạn chắc chắn muốn xóa trả lời này?')) return;

        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId,
                    replyId,
                }),
            });

            if (res.ok) {
                setComments(
                    comments.map((c) =>
                        c._id === commentId
                            ? { ...c, replies: c.replies?.filter((r) => r._id !== replyId) }
                            : c
                    )
                );
            }
        } catch (err) {
            console.error('Lỗi khi xóa trả lời:', err);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <>
            <div className="comment-section p-2 bg-white rounded-lg ml-8">
                <h2 className="text-xl font-semibold mb-2">Bình luận</h2>
                <p className="text-sm text-gray-600 mb-6">
                    Thời gian phản hồi trung bình: <span className="font-semibold text-red-500">5 phút!</span>
                </p>

                {/* Form gửi bình luận */}
                <form onSubmit={handleSubmit} className="mb-8">
                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        disabled={loading || !user}
                        placeholder={!user ? "Vui lòng đăng nhập để bình luận" : "Nhập nội dung bình luận"}
                        className={`w-full p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 ${loading || !user ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                        rows={5}
                    />

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={loading || submitLoading}
                            className={`${loading || submitLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600'} text-white font-semibold py-2 px-6 rounded-lg flex items-center gap-2 transition-colors`}
                        >
                            <Send size={18} /> {loading ? 'Đang kiểm tra...' : submitLoading ? 'Đang gửi...' : 'Gửi bình luận'}
                        </button>
                    </div>
                </form>

                {/* Danh sách bình luận */}
                <div className="space-y-6">
                    {comments.slice(0, displayedCommentsCount).map((c) => (
                        <div key={c._id} className="border-t pt-6">
                            {/* Bình luận chính */}
                            <div className="flex gap-4">
                                <div className="flex-shrink-0">
                                    {c.userAvatar ? (
                                        <Image
                                            src={c.userAvatar}
                                            alt={c.userName}
                                            width={40}
                                            height={40}
                                            className={`w-10 h-10 rounded-full object-cover ${c.userName === ADMIN_NAME ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                                                }`}
                                        />
                                    ) : (
                                        <div className={`w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center ${c.userName === ADMIN_NAME ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                                            }`}>
                                            <span className="text-sm font-semibold text-white">{c.userName[0]}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex-grow">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className={`font-semibold ${c.userName === ADMIN_NAME ? 'text-blue-600' : 'text-gray-900'}`}>
                                                    {c.userName}
                                                </p>
                                                {c.userName === ADMIN_NAME && (
                                                    <div className="flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-full">
                                                        <Image src="/tichxanh.png" alt="Nhân viên CSKH" width={20} height={20} className="w-5 h-5 brightness-110" />
                                                        <span className="text-xs font-semibold text-blue-600">Hỗ trợ viên</span>
                                                    </div>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500">
                                                {formatDate(c.createdAt)}
                                                {c.isEdited && <span className="ml-2 text-gray-400">(đã chỉnh sửa)</span>}
                                            </p>
                                        </div>
                                        {user?.uid === c.userId && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => {
                                                        setEditingCommentId(c._id);
                                                        setEditingContent(c.content);
                                                    }}
                                                    className="text-blue-500 hover:text-blue-700 transition"
                                                    title="Sửa bình luận"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteComment(c._id)}
                                                    className="text-red-500 hover:text-red-700 transition"
                                                    title="Xóa bình luận"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <p className="text-gray-700 mt-3 text-sm">{c.content}</p>

                                    {/* Form sửa bình luận */}
                                    {editingCommentId === c._id && (
                                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                            <textarea
                                                value={editingContent}
                                                onChange={(e) => setEditingContent(e.target.value)}
                                                placeholder="Sửa nội dung bình luận..."
                                                className="w-full p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                                                rows={3}
                                            />
                                            <div className="flex gap-2 justify-end">
                                                <button
                                                    onClick={() => {
                                                        setEditingCommentId(null);
                                                        setEditingContent('');
                                                    }}
                                                    className="px-3 py-1 text-sm bg-gray-300 hover:bg-gray-400 rounded transition"
                                                >
                                                    Hủy
                                                </button>
                                                <button
                                                    onClick={() => handleEditComment(c._id)}
                                                    className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition"
                                                >
                                                    Lưu
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        onClick={() => {
                                            if (replyingTo === c._id) {
                                                setReplyingTo(null);
                                                setReplyText('');
                                            } else {
                                                setReplyingTo(c._id);
                                                setReplyText(`@${c.userName} `);
                                            }
                                        }}
                                        className="text-blue-500 hover:text-blue-700 text-sm font-medium mt-3 flex items-center gap-1 transition"
                                    >
                                        <MessageCircle size={14} /> Trả lời
                                    </button>
                                </div>
                            </div>

                            {/* Form trả lời */}
                            {replyingTo === c._id && (
                                <div className="mt-4 ml-14 p-3 bg-gray-50 rounded-lg">
                                    <textarea
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Nhập trả lời..."
                                        className="w-full p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                                        rows={3}
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <button
                                            onClick={() => {
                                                setReplyingTo(null);
                                                setReplyText('');
                                            }}
                                            className="px-3 py-1 text-sm bg-gray-300 hover:bg-gray-400 rounded transition"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={() => handleReply(c._id)}
                                            className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition"
                                        >
                                            Gửi trả lời
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Danh sách trả lời */}
                            {c.replies && c.replies.length > 0 && (
                                <div className="mt-4 ml-14 space-y-4">
                                    {c.replies.map((reply) => {
                                        const replyKey = `${c._id}-${reply._id}`;
                                        return (
                                            <div key={reply._id} className="space-y-3">
                                                <div className="flex gap-3 p-3 bg-gray-50 rounded">
                                                    <div className="flex-shrink-0">
                                                        {reply.userAvatar ? (
                                                            <Image
                                                                src={reply.userAvatar}
                                                                alt={reply.userName}
                                                                width={32}
                                                                height={32}
                                                                className={`w-8 h-8 rounded-full object-cover ${reply.userName === ADMIN_NAME ? 'ring-2 ring-blue-500' : ''
                                                                    }`}
                                                            />
                                                        ) : (
                                                            <div className={`w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center ${reply.userName === ADMIN_NAME ? 'ring-2 ring-blue-500' : ''
                                                                }`}>
                                                                <span className="text-xs font-semibold text-white">{reply.userName[0]}</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex-grow">
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <p className={`font-semibold text-sm ${reply.userName === ADMIN_NAME ? 'text-blue-600' : 'text-gray-900'}`}>
                                                                        {reply.userName}
                                                                    </p>
                                                                    {reply.userName === ADMIN_NAME && (
                                                                        <div className="flex items-center gap-1">
                                                                            <Image src="/tichxanh.png" alt="Nhân viên CSKH" width={16} height={16} className="w-4 h-4 brightness-110" />
                                                                            <span className="text-xs font-semibold text-blue-600">Hỗ trợ viên</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-gray-500">
                                                                    {formatDate(reply.createdAt)}
                                                                    {reply.isEdited && <span className="ml-2 text-gray-400">(đã chỉnh sửa)</span>}
                                                                </p>
                                                            </div>
                                                            {user?.uid === reply.userId && (
                                                                <div className="flex gap-2">
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditingReplyId(reply._id);
                                                                            setEditingReplyContent(reply.content);
                                                                        }}
                                                                        className="text-blue-500 hover:text-blue-700 transition"
                                                                        title="Sửa trả lời"
                                                                    >
                                                                        <Edit2 size={14} />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleDeleteReply(c._id, reply._id)}
                                                                        className="text-red-500 hover:text-red-700 transition"
                                                                        title="Xóa trả lời"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <p className="text-gray-700 text-sm mt-2">{reply.content}</p>

                                                        {/* Form sửa trả lời */}
                                                        {editingReplyId === reply._id && (
                                                            <div className="mt-3 p-3 bg-gray-100 rounded-lg">
                                                                <textarea
                                                                    value={editingReplyContent}
                                                                    onChange={(e) => setEditingReplyContent(e.target.value)}
                                                                    placeholder="Sửa nội dung trả lời..."
                                                                    className="w-full p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                                                                    rows={2}
                                                                />
                                                                <div className="flex gap-2 justify-end">
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditingReplyId(null);
                                                                            setEditingReplyContent('');
                                                                        }}
                                                                        className="px-3 py-1 text-sm bg-gray-300 hover:bg-gray-400 rounded transition"
                                                                    >
                                                                        Hủy
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleEditReply(c._id, reply._id)}
                                                                        className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition"
                                                                    >
                                                                        Lưu
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}

                                                        <button
                                                            onClick={() => {
                                                                if (replyingToReply === replyKey) {
                                                                    setReplyingToReply(null);
                                                                    setReplyToReplyText('');
                                                                } else {
                                                                    setReplyingToReply(replyKey);
                                                                    setReplyToReplyText(`@${reply.userName} `);
                                                                }
                                                            }}
                                                            className="text-blue-500 hover:text-blue-700 text-xs font-medium mt-2 flex items-center gap-1 transition"
                                                        >
                                                            <MessageCircle size={12} /> Trả lời
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Form trả lời cho reply */}
                                                {replyingToReply === replyKey && (
                                                    <div className="ml-8 p-3 bg-gray-100 rounded-lg">
                                                        <textarea
                                                            value={replyToReplyText}
                                                            onChange={(e) => setReplyToReplyText(e.target.value)}
                                                            placeholder="Nhập trả lời..."
                                                            className="w-full p-2 border border-gray-300 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                                                            rows={3}
                                                        />
                                                        <div className="flex gap-2 justify-end">
                                                            <button
                                                                onClick={() => {
                                                                    setReplyingToReply(null);
                                                                    setReplyToReplyText('');
                                                                }}
                                                                className="px-3 py-1 text-sm bg-gray-300 hover:bg-gray-400 rounded transition"
                                                            >
                                                                Hủy
                                                            </button>
                                                            <button
                                                                onClick={() => handleReply(c._id)}
                                                                className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded transition"
                                                            >
                                                                Gửi
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ))}

                    {/* Show more button */}
                    {displayedCommentsCount < comments.length && (
                        <div className="flex justify-center pt-4">
                            <button
                                onClick={() => setDisplayedCommentsCount(prev => prev + 5)}
                                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition"
                            >
                                Xem thêm ({comments.length - displayedCommentsCount} bình luận còn lại)
                            </button>
                        </div>
                    )}

                    {comments.length === 0 && (
                        <p className="text-center text-gray-500 py-8">Chưa có bình luận nào. Hãy là người đầu tiên bình luận!</p>
                    )}
                </div>
            </div >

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