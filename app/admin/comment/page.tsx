"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { MessageSquare, Search, X, Send } from 'lucide-react';
import Image from 'next/image';

interface Reply {
    _id?: string;
    name: string;
    content: string;
    createdAt: string;
    email?: string;
    photoURL?: string;
    replies?: Reply[];
}

interface AdminReply {
    _id?: string;
    message: string;
    repliedAt: string;
    parentReplyId?: string;
}

interface Comment {
    _id: string;
    productId: string;
    productName: string;
    userName: string;
    userEmail: string;
    userPhotoURL?: string;
    comment: string;
    createdAt: string;
    approved?: boolean;
    adminReplies?: AdminReply[];
    replies?: Reply[];
}

function CommentsPage() {
    const [comments, setComments] = useState<Comment[]>([]);
    const [showAnsweredOnly, setShowAnsweredOnly] = useState(false);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [query, setQuery] = useState('');
    const [selectedProduct, setSelectedProduct] = useState('');
    const [showReplyModal, setShowReplyModal] = useState(false);
    const [selectedComment, setSelectedComment] = useState<Comment | null>(null);
    const [replyText, setReplyText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [selectedReply, setSelectedReply] = useState<Reply | null>(null);
    const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
    const [replyingToReplyId, setReplyingToReplyId] = useState<string | null>(null);

    useEffect(() => {
        fetchComments();
        // Auto-refresh comments every 5 seconds to show new admin replies
        const interval = setInterval(() => {
            fetchComments(true);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    // Debounce the search input to avoid filtering on every keystroke
    useEffect(() => {
        const t = setTimeout(() => setSearchTerm(query.trim()), 300);
        return () => clearTimeout(t);
    }, [query]);

    const fetchComments = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            // Gọi API thực tế lấy bình luận từ MongoDB
            const res = await fetch('/api/comments');
            if (!res.ok) throw new Error('Lỗi khi lấy dữ liệu');
            const data = await res.json();
            console.log('Fetched comments from API:', data);
            // Chuyển đổi dữ liệu từ AskQuestion sang Comment cho UI admin
            type AskQuestionApi = {
                _id: string;
                productId: string;
                productName?: string;
                name: string;
                email?: string;
                photoURL?: string;
                content: string;
                createdAt: string;
                approved?: boolean;
                adminReply?: {
                    content: string;
                    createdAt: string;
                };
                adminReplies?: Array<{
                    content: string;
                    createdAt: string;
                }>;
                replies?: Reply[];
            };
            const mapped = Array.isArray(data)
                ? (data as AskQuestionApi[]).map((item) => {
                    const mappedComment: Comment = {
                        _id: item._id,
                        productId: item.productId,
                        productName: item.productName || '',
                        userName: item.name || '',
                        userEmail: item.email || '',
                        userPhotoURL: item.photoURL || '',
                        comment: item.content || '',
                        createdAt: item.createdAt,
                        approved: item.approved || false,
                        adminReplies: item.adminReplies ? (() => {
                            // Map all admin replies with parentReplyId tracking
                            const allAdminReplies = item.adminReplies.map((r: { _id?: string; content?: string; createdAt?: string; parentReplyId?: string }, adminIdx: number) => {
                                console.log('Mapping adminReply:', r);
                                return {
                                    _id: r._id || `admin-${item._id}-${adminIdx}`,
                                    message: r.content || '',
                                    repliedAt: r.createdAt || new Date().toISOString(),
                                    parentReplyId: r.parentReplyId
                                };
                            });
                            // Filter to keep only top-level admin replies (no parentReplyId)
                            const topLevelAdminReplies = allAdminReplies.filter(ar => !ar.parentReplyId);
                            // Handle nested admin replies by adding them to their parent reply's replies array
                            const nestedAdminReplies = allAdminReplies.filter(ar => ar.parentReplyId);
                            if (nestedAdminReplies.length > 0 && item.replies) {
                                item.replies.forEach((reply, replyIdx) => {
                                    const nestedForThisReply = nestedAdminReplies.filter(ar => ar.parentReplyId === reply._id);
                                    if (nestedForThisReply.length > 0) {
                                        if (!item.replies![replyIdx].replies) {
                                            item.replies![replyIdx].replies = [];
                                        }
                                        item.replies![replyIdx].replies!.push(...nestedForThisReply.map(ar => ({
                                            _id: ar._id,
                                            name: 'Admin',
                                            content: ar.message,
                                            createdAt: ar.repliedAt
                                        })));
                                    }
                                });
                            }
                            return topLevelAdminReplies;
                        })() : (item.adminReply ? [{
                            _id: `admin-${item._id}-0`,
                            message: item.adminReply.content,
                            repliedAt: item.adminReply.createdAt
                        }] : []),
                        replies: item.replies || [],
                    };
                    console.log('Mapped comment with adminReplies:', {
                        commentId: mappedComment._id,
                        adminReplies: mappedComment.adminReplies
                    });
                    return mappedComment;
                })
                : [];
            console.log('Mapped comments:', mapped);
            setComments(mapped);
            console.log('[After setComments] State should be updated with', mapped.length, 'comments');
            return mapped; // Return mapped data for external use
        } catch (error) {
            console.error('Error fetching comments:', error);
            return []; // Return empty array on error
        } finally {
            setLoading(false);
        }
    };

    const handleOpenReply = (comment: Comment) => {
        setSelectedComment(comment);
        setSelectedReply(null);
        setReplyingToCommentId(null);
        setReplyingToReplyId(null);
        setReplyText(`@${comment.userName} `);
        setShowReplyModal(true);
    };

    const handleOpenReplyToReply = (reply: Reply, commentId: string) => {
        setSelectedReply(reply);
        setReplyingToCommentId(commentId);
        setReplyingToReplyId(reply._id || null);
        setReplyText(`@${reply.name} `);
        setShowReplyModal(true);
    };

    const handleSubmitReply = async () => {
        if (!replyText.trim()) return;

        try {
            setSubmitting(true);

            // If replying to a reply (nested)
            if (replyingToCommentId && replyingToReplyId && selectedReply) {
                const requestBody = {
                    commentId: replyingToCommentId,
                    parentReplyId: replyingToReplyId,
                    reply: {
                        message: replyText,
                        repliedAt: new Date().toISOString()
                    }
                };

                console.log('Sending nested reply request:', requestBody);
                const res = await fetch('/api/comments', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody)
                });

                if (!res.ok) {
                    const responseText = await res.text();
                    let errorMsg = 'Lỗi khi lưu phản hồi - Status: ' + res.status;
                    try {
                        const err = JSON.parse(responseText);
                        errorMsg = err?.error || errorMsg;
                    } catch {
                        errorMsg = responseText || errorMsg;
                    }
                    console.error('API Error:', errorMsg);
                    throw new Error(errorMsg);
                }

                // Optimistically add admin reply under the target reply in local state
                const adminNestedReply: Reply = {
                    _id: `admin-nested-${Date.now()}`,
                    name: 'Admin',
                    content: replyText,
                    createdAt: new Date().toISOString()
                };
                setComments(prev => prev.map(c => {
                    if (c._id !== replyingToCommentId) return c;
                    return {
                        ...c,
                        replies: (c.replies || []).map(r => {
                            if (r._id !== replyingToReplyId) return r;
                            return { ...r, replies: [...(r.replies || []), adminNestedReply] };
                        })
                    };
                }));

                setShowReplyModal(false);
                setReplyText('');
                setSelectedReply(null);
                setReplyingToCommentId(null);
                setReplyingToReplyId(null);
                // Silent background sync
                fetchComments(true);
                return;
            }

            // Otherwise, replying to the main comment
            if (!selectedComment) return;

            const newReply: AdminReply = {
                message: replyText,
                repliedAt: new Date().toISOString()
            };

            // Gọi API PATCH để lưu phản hồi admin mới
            const requestBody = {
                commentId: selectedComment._id,
                reply: {
                    message: replyText,
                    repliedAt: new Date().toISOString()
                }
            };
            const res = await fetch('/api/comments', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });

            if (!res.ok) {
                const responseText = await res.text();
                let errorMsg = 'Lỗi khi lưu phản hồi - Status: ' + res.status;
                try {
                    const err = JSON.parse(responseText);
                    errorMsg = err?.error || errorMsg;
                } catch {
                    errorMsg = responseText || errorMsg;
                }
                throw new Error(errorMsg);
            }

            // Optimistically update local state immediately
            setComments(prev => prev.map(c =>
                c._id === selectedComment._id
                    ? { ...c, adminReplies: [...(c.adminReplies || []), newReply] }
                    : c
            ));

            setShowReplyModal(false);
            setReplyText('');
            setSelectedComment(null);

            // Silent background sync to get server-assigned IDs
            fetchComments(true);
        } catch (error) {
            console.error('Error replying to comment:', error);
            alert('Có lỗi xảy ra khi trả lời bình luận: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (commentId: string) => {
        if (!window.confirm('Bạn có chắc muốn xóa bình luận này?')) return;
        try {
            const res = await fetch(`/api/comments?commentId=${commentId}`, {
                method: 'DELETE',
            });
            if (!res.ok) {
                const err = await res.json();
                alert('Xóa bình luận thất bại! ' + (err?.error || ''));
                return;
            }
            setComments(comments.filter(c => c._id !== commentId));
            alert('Đã xóa bình luận thành công!');
        } catch (error) {
            alert('Có lỗi xảy ra khi xóa bình luận!');
            console.error('Error deleting comment:', error);
        }
    };

    const handleApprove = async (commentId: string) => {
        // TODO: Gọi API phê duyệt bình luận
        // await fetch(`/api/comments/${commentId}/approve`, { method: 'PATCH' });
        setComments(comments.map(c => c._id === commentId ? { ...c, approved: true } : c));
    };

    const filteredComments = comments.filter(comment => {
        if (selectedProduct && comment.productId !== selectedProduct) return false;
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            (comment.productName?.toLowerCase() || '').includes(q) ||
            (comment.userName?.toLowerCase() || '').includes(q) ||
            (comment.userEmail?.toLowerCase() || '').includes(q);
        if (showAnsweredOnly) {
            return matchesSearch && ((comment.adminReplies && comment.adminReplies.length > 0) || (comment.replies && comment.replies.length > 0));
        }
        return matchesSearch;
    });

    const productsList = useMemo(() => {
        const map = new Map<string, string>();
        comments.forEach(c => map.set(c.productId, c.productName || c.productId));
        return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [comments]);

    // Nhóm bình luận theo sản phẩm, nhưng dựa trên kết quả đã lọc (filteredComments)
    const commentsByProduct: { [productId: string]: Comment[] } = {};
    filteredComments.forEach(comment => {
        if (!commentsByProduct[comment.productId]) commentsByProduct[comment.productId] = [];
        commentsByProduct[comment.productId].push(comment);
    });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="p-6 flex justify-center items-center min-h-96">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-0 sm:p-6 bg-gray-50 min-h-screen">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
                        <h1 className="text-3xl font-bold text-blue-900 mb-4">Quản lý Bình luận sản phẩm</h1>
                        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                            <div className="flex gap-2">
                                <button
                                    className={`px-4 py-2 rounded-lg font-semibold border transition-all duration-150 ${!showAnsweredOnly ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-gray-100 text-gray-700 border-gray-300'}`}
                                    onClick={() => setShowAnsweredOnly(false)}
                                >Tất cả bình luận</button>
                                <button
                                    className={`px-4 py-2 rounded-lg font-semibold border transition-all duration-150 ${showAnsweredOnly ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-gray-100 text-gray-700 border-gray-300'}`}
                                    onClick={() => setShowAnsweredOnly(true)}
                                >Có trả lời</button>
                            </div>
                            <div className="flex items-center gap-3 w-full">
                                <div className="w-full md:w-64">
                                    <label className="sr-only">Lọc theo sản phẩm</label>
                                    <select
                                        value={selectedProduct}
                                        onChange={(e) => setSelectedProduct(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Tất cả sản phẩm</option>
                                        {productsList.map(p => (
                                            <option key={p.id} value={p.id}>{p.name || p.id}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm theo tên, email, sản phẩm..."
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                                <span>Tổng: <strong>{filteredComments.length}</strong> bình luận</span>
                                <span>|</span>
                                <span>Chưa có trả lời: <strong>{filteredComments.filter(c => (!c.adminReplies || c.adminReplies.length === 0) && (!c.replies || c.replies.length === 0)).length}</strong></span>
                            </div>
                        </div>
                    </div>
                    {/* Comments List */}
                    <div className="divide-y divide-gray-100">
                        {filteredComments.length === 0 && (
                            <div className="p-8 text-center text-gray-600">
                                Không tìm thấy bình luận nào phù hợp với từ khóa: <strong className="text-gray-800">{searchTerm}</strong>
                            </div>
                        )}
                        {Object.entries(commentsByProduct).map(([productId, productComments]) => (
                            <div key={productId} className="mb-12">
                                <div className="sticky top-16 bg-blue-50 z-10 px-6 py-3 rounded-t-xl border-b border-blue-200 shadow-sm">
                                    <h2 className="text-xl font-bold text-blue-700">Sản phẩm: <span className="text-blue-900">{productComments[0]?.productName || productId}</span></h2>
                                </div>
                                <div className="space-y-6 px-6 py-4">
                                    {productComments.map((cmt) => (
                                        <div key={cmt._id} className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all p-6">
                                            <div className="flex items-start justify-between mb-2">
                                                <div className="flex-1 flex items-center gap-3 mb-2">
                                                    {cmt.userPhotoURL ? (
                                                        <Image src={cmt.userPhotoURL} alt={cmt.userName || 'avatar'} width={40} height={40} className="w-10 h-10 rounded-full object-cover border border-gray-300" />
                                                    ) : (
                                                        <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                                                            {(cmt.userName || '').charAt(0).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <span className="font-bold text-gray-900 text-lg">{cmt.userName || '(Không tên)'}</span>
                                                        <div className="text-sm text-gray-600"><span className="font-medium">Email:</span> {cmt.userEmail || '(Không có email)'}</div>
                                                    </div>
                                                </div>
                                                <div className="text-xs text-gray-400 mt-2">{formatDate(cmt.createdAt)}</div>
                                            </div>
                                            <div className="mb-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
                                                <span className="text-sm font-semibold text-gray-700">Nội dung bình luận:</span>
                                                <p className="text-base text-gray-900 mt-2">{cmt.comment || '(Không có nội dung)'}</p>
                                            </div>
                                            {/* Merge admin replies + user replies sorted by time */}
                                            {(() => {
                                                type MergedItem =
                                                    | { kind: 'admin'; data: AdminReply; idx: number }
                                                    | { kind: 'user'; data: Reply; idx: number };
                                                const merged: MergedItem[] = [
                                                    ...(cmt.adminReplies || []).map((r, i): MergedItem => ({ kind: 'admin', data: r, idx: i })),
                                                    ...(cmt.replies || []).map((r, i): MergedItem => ({ kind: 'user', data: r, idx: i })),
                                                ].sort((a, b) => {
                                                    const dateA = a.kind === 'admin' ? a.data.repliedAt : a.data.createdAt;
                                                    const dateB = b.kind === 'admin' ? b.data.repliedAt : b.data.createdAt;
                                                    return new Date(dateA).getTime() - new Date(dateB).getTime();
                                                });
                                                if (merged.length === 0) return null;
                                                return (
                                                    <div className="space-y-2 mb-4">
                                                        {merged.map((item) => {
                                                            if (item.kind === 'admin') {
                                                                const reply = item.data as AdminReply;
                                                                return (
                                                                    <div key={reply._id || `${cmt._id}-admin-${item.idx}`} className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
                                                                        <div className="flex items-start gap-2">
                                                                            <MessageSquare className="w-4 h-4 text-blue-600 mt-1 shrink-0" />
                                                                            <div className="flex-1">
                                                                                <span className="text-xs font-bold text-blue-700 mr-2">Admin</span>
                                                                                <p className="text-sm text-gray-700">{reply.message}</p>
                                                                                <p className="text-xs text-gray-500 mt-1">{formatDate(reply.repliedAt)}</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            } else {
                                                                const reply = item.data as Reply;
                                                                return (
                                                                    <div key={reply._id || `user-${item.idx}`} className="flex items-start gap-2 bg-gray-50 border border-gray-200 rounded-lg p-3">
                                                                        {reply.photoURL ? (
                                                                            <Image src={reply.photoURL} alt={reply.name} width={28} height={28} className="w-7 h-7 rounded-full object-cover mt-1" />
                                                                        ) : (
                                                                            <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-purple-600 mt-1">
                                                                                {reply.name?.charAt(0).toUpperCase()}
                                                                            </div>
                                                                        )}
                                                                        <div className="flex-1">
                                                                            <div className="flex items-center gap-2 mb-1">
                                                                                <span className="font-semibold text-gray-900 text-xs">{reply.name}</span>
                                                                                <span className="text-xs text-gray-400">{formatDate(reply.createdAt)}</span>
                                                                            </div>
                                                                            <div className="text-gray-800 text-xs mb-1">{reply.content}</div>
                                                                            {reply.replies && reply.replies.length > 0 && (
                                                                                <div className="ml-8 mt-2 space-y-2">
                                                                                    {reply.replies.map((rr, rrIdx) => (
                                                                                        <div key={rr._id || rrIdx} className="flex items-start gap-2">
                                                                                            {rr.photoURL ? (
                                                                                                <Image src={rr.photoURL} alt={rr.name} width={24} height={24} className="w-6 h-6 rounded-full object-cover mt-1" />
                                                                                            ) : (
                                                                                                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-purple-600 mt-1">
                                                                                                    {rr.name?.charAt(0).toUpperCase()}
                                                                                                </div>
                                                                                            )}
                                                                                            <div className="flex-1">
                                                                                                <div className="flex items-center gap-2 mb-1">
                                                                                                    <span className="font-semibold text-gray-900 text-xs">{rr.name}</span>
                                                                                                    <span className="text-xs text-gray-400">{formatDate(rr.createdAt)}</span>
                                                                                                </div>
                                                                                                <div className="text-gray-800 text-xs mb-1">{rr.content}</div>
                                                                                            </div>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                            <button
                                                                                onClick={() => handleOpenReplyToReply(reply, cmt._id)}
                                                                                className="text-gray-500 text-xs font-bold flex items-center gap-1.5 hover:text-blue-600 transition-colors mt-2"
                                                                            >
                                                                                <MessageSquare className="w-3.5 h-3.5" />
                                                                                <span>Trả lời</span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            }
                                                        })}
                                                    </div>
                                                );
                                            })()}
                                            <div className="flex gap-2 mt-4">
                                                <button
                                                    onClick={() => handleOpenReply(cmt)}
                                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all flex items-center gap-2 text-sm font-semibold shadow"
                                                >
                                                    <MessageSquare className="w-4 h-4" />
                                                    Thêm trả lời
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(cmt._id)}
                                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all flex items-center gap-2 text-sm font-semibold shadow"
                                                >
                                                    <X className="w-4 h-4" /> Xóa
                                                </button>
                                                {!cmt.approved && (
                                                    <button
                                                        onClick={() => handleApprove(cmt._id)}
                                                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all flex items-center gap-2 text-sm font-semibold shadow"
                                                    >
                                                        ✔ Phê duyệt
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Reply Modal */}
                {showReplyModal && (selectedComment || selectedReply) && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200">
                            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-20">
                                <h2 className="text-xl font-bold text-blue-900">
                                    {selectedReply ? `Trả lời phản hồi của ${selectedReply.name}` : `Thêm trả lời bình luận ${selectedComment?.adminReplies && selectedComment.adminReplies.length > 0 ? `(${selectedComment.adminReplies.length} trả lời)` : '(chưa có trả lời)'}`}
                                </h2>
                                <button
                                    onClick={() => setShowReplyModal(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            {selectedComment && (
                                <div className="p-6 bg-gray-50 border-b border-gray-200">
                                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Bình luận gốc:</h3>
                                    <div className="bg-white rounded-lg p-4 border border-gray-200">
                                        <div className="mb-2">
                                            <span className="font-semibold text-gray-900">{selectedComment.userName}</span>
                                            <span className="text-sm text-gray-500 ml-2">({selectedComment.userEmail})</span>
                                        </div>
                                        <div className="text-sm text-blue-600 font-medium mb-2">{selectedComment.productName}</div>
                                        <p className="text-gray-700 text-sm">{selectedComment.comment}</p>
                                    </div>
                                </div>
                            )}
                            {selectedReply && (
                                <div className="p-6 bg-gray-50 border-b border-gray-200">
                                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Phản hồi cần trả lời:</h3>
                                    <div className="bg-white rounded-lg p-4 border border-gray-200 border-l-4 border-l-blue-500">
                                        <div className="mb-2">
                                            <span className="font-semibold text-blue-600">@{selectedReply.name}</span>
                                        </div>
                                        <p className="text-gray-700 text-sm">{selectedReply.content}</p>
                                    </div>
                                </div>
                            )}
                            {selectedComment && selectedComment.adminReplies && selectedComment.adminReplies.length > 0 && (
                                <div className="p-6 bg-gray-50 border-b border-gray-200">
                                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Các trả lời từ Admin ({selectedComment.adminReplies.length}):</h3>
                                    <div className="space-y-3">
                                        {selectedComment.adminReplies.map((reply, idx) => {
                                            console.log('Rendering adminReply:', reply);
                                            return (
                                                <div key={idx} className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded-r-lg">
                                                    <p className="text-sm text-gray-700">{reply.message}</p>
                                                    <p className="text-xs text-gray-500 mt-2">{formatDate(reply.repliedAt)}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            <div className="p-6">
                                <label className="block text-base font-semibold text-gray-700 mb-2">
                                    Nội dung trả lời:
                                </label>
                                <textarea
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder="Nhập nội dung trả lời..."
                                    rows={6}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-base"
                                />
                            </div>
                            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end bg-gray-50">
                                <button
                                    onClick={() => setShowReplyModal(false)}
                                    disabled={submitting}
                                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-semibold"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleSubmitReply}
                                    disabled={submitting || !replyText.trim()}
                                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow"
                                >
                                    {submitting ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                            Đang gửi...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            Gửi trả lời
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
export default CommentsPage;