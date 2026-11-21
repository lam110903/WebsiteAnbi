'use client';
import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Plus, X, Star } from 'lucide-react';
import Image from 'next/image';

// Admin constants
const ADMIN_NAME = 'CSKH - Anbi';
const ADMIN_AVATAR_URL = '/logo1.png';
const RATING_LABELS = ['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Tuyệt vời'];

function getLocalDateTimeValue(date: Date = new Date()) {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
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

interface Comment {
    _id: string;
    productId: string;
    productName?: string;
    userId: string;
    userName: string;
    userEmail: string;
    userAvatar?: string;
    content: string;
    rating?: number;
    replies?: Reply[];
    isEdited?: boolean;
    createdAt: string;
}

interface Product {
    _id: string;
    name: string;
}

function CommentMMOAdminPage() {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingContent, setEditingContent] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [newComment, setNewComment] = useState({
        productId: '',
        productName: '',
        userName: 'Admin User',
        userEmail: 'admin@test.com',
        content: '',
        rating: 5,
        createdAt: getLocalDateTimeValue(),
    });
    const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
    const [replyingToId, setReplyingToId] = useState<string | null>(null);
    const [replyingToReplyId, setReplyingToReplyId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [products, setProducts] = useState<Product[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [selectedProductFilter, setSelectedProductFilter] = useState<string>('');

    useEffect(() => {
        fetchAllComments();
        fetchProducts();
    }, []);

    useEffect(() => {
        if (showAddModal && products.length === 0) {
            fetchProducts();
        }
    }, [showAddModal, products.length]);

    const fetchAllComments = async () => {
        try {
            setLoading(true);
            // Fetch all comments by getting a large limit
            // Since there's no direct "get all" endpoint, we'll fetch with a general query
            const response = await fetch('/api/comment-admin', {
                method: 'GET',
            });

            if (response.ok) {
                const data = await response.json();
                setComments(data);
            } else if (response.status === 404) {
                // Endpoint doesn't exist yet, we'll create it
                console.log('Endpoint not found, creating admin endpoint...');
            }
        } catch (err) {
            console.error('Lỗi khi tải bình luận:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            setLoadingProducts(true);
            console.log('Fetching MMO products...');

            const response = await fetch('/api/admin/products-mmo');
            console.log('Response status:', response.status);

            if (!response.ok) {
                console.error(`API returned ${response.status}`);
                setLoadingProducts(false);
                return;
            }

            const result = await response.json();
            console.log('API response:', result);

            let productList: Product[] = [];

            if (result.data && Array.isArray(result.data)) {
                productList = result.data as Product[];
            } else if (Array.isArray(result)) {
                productList = result as Product[];
            }

            const filteredProducts = productList
                .filter((p) => p._id && p.name)
                .map((p) => ({
                    _id: p._id,
                    name: p.name
                }));

            // Sắp xếp theo tên sản phẩm
            filteredProducts.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

            console.log(`Total products loaded: ${filteredProducts.length}`, filteredProducts);

            setProducts(filteredProducts);
            setLoadingProducts(false);
        } catch (err) {
            console.error('Error fetching products:', err);
            setLoadingProducts(false);
        }
    };

    const handleUpdateComment = async (commentId: string) => {
        if (!editingContent.trim()) return;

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
                        c._id === commentId
                            ? { ...c, content: editingContent, isEdited: true }
                            : c
                    )
                );
                setEditingId(null);
                setEditingContent('');
                alert('Cập nhật bình luận thành công');
            }
        } catch (err) {
            console.error('Lỗi khi cập nhật:', err);
            alert('Lỗi khi cập nhật bình luận');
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
                alert('Xóa bình luận thành công');
            }
        } catch (err) {
            console.error('Lỗi khi xóa:', err);
            alert('Lỗi khi xóa bình luận');
        }
    };

    const handleAddComment = async () => {
        if (!newComment.productId.trim() || !newComment.content.trim()) {
            alert('Vui lòng nhập Product ID và nội dung');
            return;
        }

        const createdAt = new Date(newComment.createdAt);
        if (Number.isNaN(createdAt.getTime())) {
            alert('Vui lòng chọn ngày giờ hợp lệ');
            return;
        }

        try {
            const res = await fetch('/api/commentMMO', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    productId: newComment.productId,
                    productName: newComment.productName || newComment.productId,
                    userId: 'admin-' + Date.now(),
                    userName: newComment.userName,
                    userEmail: newComment.userEmail,
                    userAvatar: '',
                    content: newComment.content,
                    rating: newComment.rating,
                    createdAt: createdAt.toISOString(),
                }),
            });

            if (res.ok) {
                const responseData = await res.json();
                setComments([responseData.comment, ...comments]);
                setNewComment({
                    productId: '',
                    productName: '',
                    userName: 'Admin User',
                    userEmail: 'admin@test.com',
                    content: '',
                    rating: 5,
                    createdAt: getLocalDateTimeValue(),
                });
                setShowAddModal(false);
                alert('Thêm bình luận thành công');
            }
        } catch (err) {
            console.error('Lỗi khi thêm:', err);
            alert('Lỗi khi thêm bình luận');
        }
    };

    const handleReply = async (commentId: string) => {
        if (!replyText.trim()) {
            alert('Vui lòng nhập nội dung trả lời');
            return;
        }

        try {
            const res = await fetch('/api/commentMMO/reply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commentId,
                    userId: 'admin-' + Date.now(),
                    userName: ADMIN_NAME,
                    userAvatar: ADMIN_AVATAR_URL,
                    content: replyText,
                }),
            });

            if (res.ok) {
                const responseData = await res.json();
                setComments(
                    comments.map((c) =>
                        c._id === commentId ? responseData.comment : c
                    )
                );
                setReplyText('');
                setReplyingToId(null);
                alert('Thêm trả lời thành công');
            }
        } catch (err) {
            console.error('Lỗi khi trả lời:', err);
            alert('Lỗi khi thêm trả lời');
        }
    };

    const toggleExpandComment = (commentId: string) => {
        const newExpanded = new Set(expandedComments);
        if (newExpanded.has(commentId)) {
            newExpanded.delete(commentId);
        } else {
            newExpanded.add(commentId);
        }
        setExpandedComments(newExpanded);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN');
    };

    if (loading) {
        return (
            <div className="p-4 bg-white rounded-lg shadow-md">
                <p className="text-center">Đang tải bình luận...</p>
            </div>
        );
    }

    const filteredComments = selectedProductFilter
        ? comments.filter((c) => c.productId === selectedProductFilter)
        : comments;

    return (
        <div className="p-6 bg-white rounded-lg shadow-md">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Quản lý bình luận MMO</h2>
                <button
                    onClick={() => {
                        setNewComment((current) => ({
                            ...current,
                            createdAt: getLocalDateTimeValue(),
                        }));
                        setShowAddModal(true);
                    }}
                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition"
                >
                    <Plus size={18} /> Thêm bình luận ảo
                </button>
            </div>

            {/* Product Filter */}
            <div className="mb-6 p-4 bg-gray-100 rounded-lg">
                <label className="block text-sm font-medium mb-2">Lọc theo sản phẩm</label>
                <select
                    value={selectedProductFilter}
                    onChange={(e) => setSelectedProductFilter(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded text-sm"
                >
                    <option value="">Tất cả sản phẩm</option>
                    {loadingProducts ? (
                        <option disabled>Đang tải...</option>
                    ) : (
                        products.map((product) => (
                            <option key={product._id} value={product._id}>
                                {product.name}
                            </option>
                        ))
                    )}
                </select>
            </div>

            {/* Add Comment Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-2xl w-full max-h-screen overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
                            <h3 className="text-lg font-bold">Thêm bình luận ảo</h3>
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Chọn sản phẩm</label>
                                {loadingProducts ? (
                                    <div className="text-center py-8 text-gray-500">Đang tải sản phẩm...</div>
                                ) : (
                                    <div className="border border-gray-300 rounded max-h-96 overflow-y-auto bg-white">
                                        {products.length === 0 ? (
                                            <div className="p-4 text-center text-gray-500">Không có sản phẩm nào</div>
                                        ) : (
                                            <div className="space-y-1 p-2">
                                                {products.map((product) => (
                                                    <button
                                                        key={product._id}
                                                        onClick={() => {
                                                            setNewComment({
                                                                ...newComment,
                                                                productId: product._id,
                                                                productName: product.name
                                                            });
                                                        }}
                                                        className={`w-full text-left px-3 py-2 rounded transition text-sm ${newComment.productId === product._id
                                                            ? 'bg-blue-500 text-white font-semibold'
                                                            : 'hover:bg-gray-200 text-gray-900'
                                                            }`}
                                                    >
                                                        {product.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Hoặc nhập Product ID</label>
                                <input
                                    type="text"
                                    placeholder="Nhập Product ID tuỳ ý"
                                    value={newComment.productId}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, productId: e.target.value })
                                    }
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Tên sản phẩm</label>
                                <input
                                    type="text"
                                    placeholder="Tên sản phẩm (tuỳ chọn)"
                                    value={newComment.productName}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, productName: e.target.value })
                                    }
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Tên người bình luận</label>
                                <input
                                    type="text"
                                    value={newComment.userName}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, userName: e.target.value })
                                    }
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Email</label>
                                <input
                                    type="email"
                                    value={newComment.userEmail}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, userEmail: e.target.value })
                                    }
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Đánh giá</label>
                                <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <button
                                            key={rating}
                                            type="button"
                                            onClick={() => setNewComment({ ...newComment, rating })}
                                            aria-label={`${rating} sao - ${RATING_LABELS[rating]}`}
                                            aria-pressed={newComment.rating === rating}
                                            className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                                        >
                                            <Star
                                                size={26}
                                                className={rating <= newComment.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
                                            />
                                        </button>
                                    ))}
                                    <span className="ml-2 text-sm font-medium text-amber-700">
                                        {newComment.rating} sao - {RATING_LABELS[newComment.rating]}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="comment-created-at" className="block text-sm font-medium mb-1">
                                    Ngày giờ hiển thị
                                </label>
                                <input
                                    id="comment-created-at"
                                    type="datetime-local"
                                    required
                                    value={newComment.createdAt}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, createdAt: e.target.value })
                                    }
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                                <p className="mt-1 text-xs text-gray-500">
                                    Mặc định là thời điểm hiện tại; có thể chỉnh lại trước khi thêm.
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Nội dung bình luận</label>
                                <textarea
                                    value={newComment.content}
                                    onChange={(e) =>
                                        setNewComment({ ...newComment, content: e.target.value })
                                    }
                                    placeholder="Nhập nội dung"
                                    rows={4}
                                    className="w-full p-2 border border-gray-300 rounded text-sm"
                                />
                            </div>

                            <div className="flex gap-2 justify-end pt-4 border-t">
                                <button
                                    onClick={() => {
                                        setShowAddModal(false);
                                    }}
                                    className="px-4 py-2 bg-gray-300 hover:bg-gray-400 rounded transition"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleAddComment}
                                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition"
                                >
                                    Thêm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Comments List */}
            <div className="space-y-4">
                {filteredComments.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">{selectedProductFilter ? 'Không có bình luận nào cho sản phẩm này' : 'Không có bình luận nào'}</p>
                ) : (
                    filteredComments.map((comment) => (
                        <div key={comment._id} className="border rounded-lg p-4 bg-gray-50">
                            {/* Comment Header */}
                            <div className="flex justify-between items-start mb-3">
                                <div className="flex-grow">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-gray-900">{comment.userName}</h3>
                                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded max-w-xs truncate" title={comment.productName || comment.productId}>
                                            {comment.productName || comment.productId}
                                        </span>
                                        {comment.isEdited && (
                                            <span className="text-xs text-gray-500">(đã chỉnh sửa)</span>
                                        )}
                                    </div>
                                    {typeof comment.rating === 'number' && comment.rating >= 1 && comment.rating <= 5 && (
                                        <div className="mt-1 flex items-center gap-1" aria-label={`${comment.rating} trên 5 sao`}>
                                            <div className="flex items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Star
                                                        key={star}
                                                        size={14}
                                                        className={star <= (comment.rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
                                                    />
                                                ))}
                                            </div>
                                            <span className="text-xs font-medium text-amber-700">
                                                {comment.rating}/5 · {RATING_LABELS[comment.rating]}
                                            </span>
                                        </div>
                                    )}
                                    <p className="text-xs text-gray-500 mt-1">{formatDate(comment.createdAt)}</p>
                                    <p className="text-xs text-gray-400">{comment.userEmail}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            setEditingId(comment._id);
                                            setEditingContent(comment.content);
                                        }}
                                        className="p-2 text-blue-500 hover:bg-blue-100 rounded transition"
                                        title="Sửa"
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteComment(comment._id)}
                                        className="p-2 text-red-500 hover:bg-red-100 rounded transition"
                                        title="Xóa"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Comment Content */}
                            {editingId === comment._id ? (
                                <div className="space-y-2 mb-3">
                                    <textarea
                                        value={editingContent}
                                        onChange={(e) => setEditingContent(e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded text-sm"
                                        rows={3}
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setEditingId(null);
                                                setEditingContent('');
                                            }}
                                            className="px-3 py-1 bg-gray-300 hover:bg-gray-400 rounded text-sm transition"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={() => handleUpdateComment(comment._id)}
                                            className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm transition"
                                        >
                                            Lưu
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-gray-700 mb-3">{comment.content}</p>
                            )}

                            {/* Reply Button */}
                            {replyingToId !== comment._id && (
                                <button
                                    onClick={() => {
                                        setReplyingToId(comment._id);
                                        setReplyText(`@${comment.userName} `);
                                    }}
                                    className="text-sm text-blue-500 hover:text-blue-700 font-medium mb-3"
                                >
                                    + Trả lời
                                </button>
                            )}

                            {/* Reply Form */}
                            {replyingToId === comment._id && (
                                <div className="bg-white p-3 rounded mb-3 border border-blue-200">
                                    <textarea
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Nhập trả lời..."
                                        className="w-full p-2 border border-gray-300 rounded text-sm mb-2"
                                        rows={3}
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setReplyingToId(null);
                                                setReplyText('');
                                            }}
                                            className="px-3 py-1 bg-gray-300 hover:bg-gray-400 rounded text-sm transition"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            onClick={() => handleReply(comment._id)}
                                            className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm transition"
                                        >
                                            Gửi trả lời
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Replies Section */}
                            {comment.replies && comment.replies.length > 0 && (
                                <div className="mt-3 pt-3 border-t">
                                    <button
                                        onClick={() => toggleExpandComment(comment._id)}
                                        className="text-sm text-blue-500 hover:text-blue-700 font-medium"
                                    >
                                        {expandedComments.has(comment._id) ? '▼' : '▶'} Trả lời ({comment.replies.length})
                                    </button>

                                    {expandedComments.has(comment._id) && (
                                        <div className="mt-3 ml-4 space-y-3">
                                            {comment.replies.map((reply) => {
                                                const replyKey = `${comment._id}-${reply._id}`;
                                                return (
                                                    <div key={reply._id} className="space-y-2">
                                                        <div className="bg-white p-2 rounded border-l-2 border-blue-300">
                                                            <div className="flex justify-between items-start gap-2">
                                                                <div className="flex items-start gap-2">
                                                                    {reply.userAvatar && (
                                                                        <Image
                                                                            src={reply.userAvatar}
                                                                            alt={reply.userName}
                                                                            width={32}
                                                                            height={32}
                                                                            className="w-8 h-8 rounded-full object-cover flex-shrink-0 opacity-100"
                                                                        />
                                                                    )}
                                                                    <div>
                                                                        <div className="flex items-center gap-1">
                                                                            <p className="font-semibold text-sm text-gray-900">{reply.userName}</p>
                                                                            {reply.userName === ADMIN_NAME && (
                                                                                <Image src="/tichxanh.png" alt="Nhân viên CSKH" width={20} height={20} className="w-5 h-5" />
                                                                            )}
                                                                        </div>
                                                                        <p className="text-xs text-gray-500">{formatDate(reply.createdAt)}</p>
                                                                        {reply.isEdited && (
                                                                            <span className="text-xs text-gray-400">(đã chỉnh sửa)</span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <p className="text-sm text-gray-700 mt-1">{reply.content}</p>

                                                            {/* Reply to reply button */}
                                                            {replyingToReplyId !== replyKey && (
                                                                <button
                                                                    onClick={() => {
                                                                        setReplyingToReplyId(replyKey);
                                                                        setReplyText(`@${reply.userName} `);
                                                                    }}
                                                                    className="text-xs text-blue-500 hover:text-blue-700 font-medium mt-2"
                                                                >
                                                                    + Trả lời
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Reply to reply form */}
                                                        {replyingToReplyId === replyKey && (
                                                            <div className="bg-blue-50 p-2 rounded ml-4 border border-blue-200">
                                                                <textarea
                                                                    value={replyText}
                                                                    onChange={(e) => setReplyText(e.target.value)}
                                                                    placeholder="Nhập trả lời..."
                                                                    className="w-full p-2 border border-gray-300 rounded text-sm mb-2"
                                                                    rows={2}
                                                                />
                                                                <div className="flex gap-2">
                                                                    <button
                                                                        onClick={() => {
                                                                            setReplyingToReplyId(null);
                                                                            setReplyText('');
                                                                        }}
                                                                        className="px-2 py-1 bg-gray-300 hover:bg-gray-400 rounded text-xs transition"
                                                                    >
                                                                        Hủy
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleReply(comment._id)}
                                                                        className="px-2 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs transition"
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
                            )}
                        </div>
                    ))
                )}
            </div>

            <div className="mt-4 text-sm text-gray-600">
                Tổng bình luận: <span className="font-bold">{filteredComments.length}</span>
                {selectedProductFilter && <span> (lọc từ {comments.length})</span>}
            </div>
        </div>
    );
}

export default CommentMMOAdminPage;