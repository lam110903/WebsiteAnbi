'use client'
import React, { useState, useEffect } from 'react';
import { MessageSquare, Search, X, Send } from 'lucide-react';

interface Comment {
    _id: string;
    productId: string;
    productName: string;
    userName: string;
    userEmail: string;
    comment: string;
    createdAt: string;
    adminReply?: {
        message: string;
        repliedAt: string;
    };
}

function CommentsPage() {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showReplyModal, setShowReplyModal] = useState(false);
    const [selectedComment, setSelectedComment] = useState<Comment | null>(null);
    const [replyText, setReplyText] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchComments();
    }, []);

    const fetchComments = async () => {
        try {
            setLoading(true);
            // Dữ liệu mẫu - thay bằng API thực tế
            const mockComments: Comment[] = [
                {
                    _id: '1',
                    productId: 'prod1',
                    productName: 'iPhone 15 Pro Max 256GB',
                    userName: 'Nguyễn Văn A',
                    userEmail: 'nguyenvana@gmail.com',
                    comment: 'Sản phẩm rất tốt, đóng gói cẩn thận. Shop giao hàng nhanh!',
                    createdAt: '2024-01-05T10:30:00Z',
                },
                {
                    _id: '2',
                    productId: 'prod2',
                    productName: 'Samsung Galaxy S24 Ultra',
                    userName: 'Trần Thị B',
                    userEmail: 'tranthib@gmail.com',
                    comment: 'Máy đẹp, pin trâu. Chỉ có giá hơi cao một chút.',
                    createdAt: '2024-01-04T15:20:00Z',
                    adminReply: {
                        message: 'Cảm ơn bạn đã tin tưởng và mua hàng. Chúng tôi luôn có chương trình khuyến mãi hấp dẫn!',
                        repliedAt: '2024-01-04T16:00:00Z',
                    }
                },
                {
                    _id: '3',
                    productId: 'prod3',
                    productName: 'MacBook Pro M3',
                    userName: 'Lê Văn C',
                    userEmail: 'levanc@gmail.com',
                    comment: 'Máy chạy mượt mà, thiết kế đẹp. Rất hài lòng với sản phẩm.',
                    createdAt: '2024-01-03T09:15:00Z',
                }
            ];
            setComments(mockComments);
        } catch (error) {
            console.error('Error fetching comments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenReply = (comment: Comment) => {
        setSelectedComment(comment);
        setReplyText(comment.adminReply?.message || '');
        setShowReplyModal(true);
    };

    const handleSubmitReply = async () => {
        if (!replyText.trim() || !selectedComment) return;

        try {
            setSubmitting(true);
            // TODO: Gọi API trả lời bình luận
            // await fetch(`/api/comments/${selectedComment._id}/reply`, {
            //     method: 'POST',
            //     body: JSON.stringify({ reply: replyText })
            // });

            setComments(comments.map(c =>
                c._id === selectedComment._id
                    ? {
                        ...c,
                        adminReply: {
                            message: replyText,
                            repliedAt: new Date().toISOString()
                        }
                    }
                    : c
            ));

            alert('Trả lời bình luận thành công!');
            setShowReplyModal(false);
            setSelectedComment(null);
            setReplyText('');
        } catch (error) {
            console.error('Error replying to comment:', error);
            alert('Có lỗi xảy ra khi trả lời bình luận!');
        } finally {
            setSubmitting(false);
        }
    };

    const filteredComments = comments.filter(comment => {
        const matchesSearch =
            comment.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            comment.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            comment.userEmail.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesSearch;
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
            <div className="p-6 flex justify-center items-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                {/* Header */}
                <div className="p-6 border-b border-gray-200">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Quản lý Bình luận</h1>

                    {/* Search */}
                    <div className="flex flex-col gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm theo tên, email, sản phẩm..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>Tổng: <strong>{filteredComments.length}</strong> bình luận</span>
                            <span>|</span>
                            <span>Chưa trả lời: <strong>{filteredComments.filter(c => !c.adminReply).length}</strong></span>
                        </div>
                    </div>
                </div>

                {/* Comments List */}
                <div className="divide-y divide-gray-200">
                    {filteredComments.length === 0 ? (
                        <div className="p-12 text-center text-gray-500">
                            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                            <p>Không tìm thấy bình luận nào</p>
                        </div>
                    ) : (
                        filteredComments.map((comment) => (
                            <div key={comment._id} className="p-6 hover:bg-gray-50 transition-colors">
                                {/* User Info */}
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                                                {comment.userName.charAt(0).toUpperCase()}
                                            </div>
                                            <span className="font-bold text-gray-900 text-lg">{comment.userName}</span>
                                        </div>
                                        <div className="text-sm text-gray-600 mb-1">
                                            <span className="font-medium">Email:</span> {comment.userEmail}
                                        </div>
                                        <div className="text-sm text-gray-600">
                                            <span className="font-medium">Sản phẩm:</span>{' '}
                                            <span className="text-blue-600 font-semibold">{comment.productName}</span>
                                        </div>
                                        <div className="text-xs text-gray-400 mt-2">{formatDate(comment.createdAt)}</div>
                                    </div>
                                </div>

                                {/* Comment Text */}
                                <div className="mb-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
                                    <p className="text-sm font-medium text-gray-500 mb-2">Nội dung bình luận:</p>
                                    <p className="text-gray-700 leading-relaxed">{comment.comment}</p>
                                </div>

                                {/* Admin Reply */}
                                {comment.adminReply && (
                                    <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4 rounded-r">
                                        <div className="flex items-start gap-2">
                                            <MessageSquare className="w-4 h-4 text-blue-600 mt-1 flex-shrink-0" />
                                            <div className="flex-1">
                                                <p className="text-sm font-semibold text-blue-900 mb-1">Phản hồi từ Admin:</p>
                                                <p className="text-sm text-gray-700">{comment.adminReply.message}</p>
                                                <p className="text-xs text-gray-500 mt-2">{formatDate(comment.adminReply.repliedAt)}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleOpenReply(comment)}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                                    >
                                        <MessageSquare className="w-4 h-4" />
                                        {comment.adminReply ? 'Sửa trả lời' : 'Trả lời'}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Reply Modal */}
            {showReplyModal && selectedComment && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-900">
                                {selectedComment.adminReply ? 'Sửa trả lời' : 'Trả lời bình luận'}
                            </h2>
                            <button
                                onClick={() => setShowReplyModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Original Comment */}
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

                        {/* Reply Form */}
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

                        {/* Modal Actions */}
                        <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                            <button
                                onClick={() => setShowReplyModal(false)}
                                disabled={submitting}
                                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleSubmitReply}
                                disabled={submitting || !replyText.trim()}
                                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
    );
}
export default CommentsPage;