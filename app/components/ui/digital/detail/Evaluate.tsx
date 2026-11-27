'use client';
import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import dynamic from 'next/dynamic';

interface RatingBreakdown {
    stars: number;
    count: number;
}

interface EvaluateProps {
    productName?: string;
    productId?: string;
}

const WriteReview = dynamic(() => import('./Write Reviews/WriteReviews'), { ssr: false });


import { useEffect } from 'react';

interface Review {
    _id: string;
    productId: string;
    productName?: string;
    rating: number;
    comment: string;
    images: string[];
    email?: string;
    photoURL?: string;
    displayName?: string;
    createdAt?: string;
}

function Evaluate({ productName = 'sản phẩm', productId }: EvaluateProps) {
    const [selectedFilter, setSelectedFilter] = useState<'all' | 'images' | 'purchased' | number>('all');
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAll, setShowAll] = useState(false);
    const [previewImg, setPreviewImg] = useState<string | null>(null);
    const COMMENTS_TO_SHOW = 2;

    useEffect(() => {
        const fetchReviews = async () => {
            setLoading(true);
            try {
                const res = await fetch('/api/reviews');
                const data = await res.json();
                setReviews(data.reviews || []);
            } catch {
                setReviews([]);
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, []);

    // Lọc đánh giá theo sản phẩm (ưu tiên productId, fallback productName)
    const filteredReviews = reviews.filter(r =>
        (productId && r.productId === productId) ||
        (!productId && productName && r.productName === productName)
    );

    // Lọc theo filter
    const displayedReviews = filteredReviews.filter(r => {
        if (selectedFilter === 'all') return true;
        if (selectedFilter === 'images') return r.images && r.images.length > 0;
        if (typeof selectedFilter === 'number') return r.rating === selectedFilter;
        return true;
    });

    const totalReviews = filteredReviews.length;
    const averageRating = totalReviews > 0 ? (filteredReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1) : '0.0';
    const ratingBreakdown: RatingBreakdown[] = [1, 2, 3, 4, 5].reverse().map(star => ({
        stars: star,
        count: filteredReviews.filter(r => r.rating === star).length
    }));

    const getPercentage = (count: number) => {
        return totalReviews > 0 ? (count / totalReviews) * 100 : 0;
    };

    const renderStars = (rating: number) => {
        return (
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={`w-5 h-5 ${star <= Math.floor(rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'fill-gray-200 text-gray-200'
                            }`}
                    />
                ))}
            </div>
        );
    };

    // Thêm callback để nhận review mới và cập nhật danh sách
    const handleReviewSubmitted = (newReview: Review) => {
        setReviews((prev) => [newReview, ...prev]);
        setShowReviewForm(false);
    };

    const ratingLabels: Record<number, string> = {
        1: 'Rất Tệ',
        2: 'Tệ',
        3: 'Bình thường',
        4: 'Tốt',
        5: 'Tuyệt vời',
    };

    useEffect(() => {
        if (showReviewForm) {
            console.log('[DEBUG Evaluate] productId prop:', productId);
        }
    }, [showReviewForm, productId]);
    return (
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Đánh giá và bình luận của {productName}</h2>

            {/* Rating Overview Container */}
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-6 mb-6">
                <div className="flex flex-col md:flex-row md:items-start gap-8">
                    {/* Left Side - Average Rating */}
                    <div className="flex flex-col items-center md:items-start md:w-64">
                        <div className="text-6xl font-bold text-gray-900 mb-2">
                            {averageRating}
                        </div>
                        <div className="text-sm text-gray-600 mb-3">
                            {totalReviews} lượt đánh giá
                        </div>
                        {renderStars(Number(averageRating))}
                        <button
                            className="mt-6 bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors w-full md:w-auto"
                            onClick={() => setShowReviewForm(true)}
                        >
                            Đánh giá sản phẩm
                        </button>
                    </div>

                    {/* Right Side - Rating Breakdown */}
                    <div className="flex-1 space-y-3">
                        {ratingBreakdown.map((item) => (
                            <div key={item.stars} className="flex items-center gap-3">
                                <div className="flex items-center gap-1 w-10">
                                    <span className="text-sm font-medium text-gray-700">{item.stars}</span>
                                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                </div>
                                <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-red-600 rounded-full transition-all"
                                        style={{ width: `${getPercentage(item.count)}%` }}
                                    />
                                </div>
                                <span className="text-sm font-medium text-gray-700 w-6 text-right">
                                    {item.count}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Comments Section */}
            <div className="border-t border-gray-200 pt-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">Lọc đánh giá theo</h3>

                {/* Filter Buttons */}
                <div className="flex flex-wrap gap-2 mb-6">
                    <button
                        onClick={() => setSelectedFilter('all')}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === 'all'
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Tất cả
                    </button>
                    <button
                        onClick={() => setSelectedFilter('images')}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === 'images'
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Có hình ảnh
                    </button>
                    <button
                        onClick={() => setSelectedFilter('purchased')}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === 'purchased'
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-100 text-green-700 hover:bg-gray-200'
                            }`}
                    >
                        Đã mua hàng
                    </button>
                    {[5, 4, 3, 2, 1].map((stars) => (
                        <button
                            key={stars}
                            onClick={() => setSelectedFilter(stars)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === stars
                                ? 'bg-orange-500 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            {stars} sao
                        </button>
                    ))}
                </div>

                {/* Comments List */}
                {loading ? (
                    <div className="text-center py-12 text-gray-500">Đang tải đánh giá...</div>
                ) : displayedReviews.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">Chưa có bình luận nào</div>
                ) : (
                    <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
                        {(showAll ? displayedReviews : displayedReviews.slice(0, COMMENTS_TO_SHOW)).map((review, idx, arr) => (
                            <React.Fragment key={review._id}>
                                <div className="border-none p-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        {review.photoURL && review.displayName ? (
                                            <img src={review.photoURL} alt={review.displayName} className="w-8 h-8 rounded-full border object-cover" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-bold text-xs border">?</div>
                                        )}
                                        <span className="text-sm font-medium text-gray-700 mr-2">
                                            {review.displayName && review.displayName.trim() !== '' ? review.displayName : 'Ẩn danh'}
                                        </span>
                                        {renderStars(review.rating)}
                                        <span className="text-xs text-gray-500 ml-2">{review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}</span>
                                        <span className="ml-2 text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 border border-gray-200">
                                            {ratingLabels[review.rating]}
                                        </span>
                                    </div>
                                    <div className="text-gray-800 text-sm mb-2">{review.comment}</div>
                                    {review.images && review.images.length > 0 && (
                                        <div className="flex gap-2 mt-2 flex-wrap">
                                            {review.images.map((img, idx) => (
                                                <img
                                                    key={idx}
                                                    src={img}
                                                    alt="review-img"
                                                    className="w-16 h-16 object-cover rounded border cursor-pointer"
                                                    onClick={() => setPreviewImg(img)}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {idx < arr.length - 1 && <hr className="my-4 border-t border-gray-300" />}
                            </React.Fragment>
                        ))}
                        {displayedReviews.length > COMMENTS_TO_SHOW && (
                            <div className="text-center mt-4">
                                <button
                                    className="px-4 py-2 rounded-full bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition-all"
                                    onClick={() => setShowAll((prev) => !prev)}
                                >
                                    {showAll ? 'Thu gọn' : `Xem thêm (${displayedReviews.length - COMMENTS_TO_SHOW}) bình luận`}
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Hiện form đánh giá nếu showReviewForm true */}
            {showReviewForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-auto">
                    <div className="bg-white rounded-2xl shadow-lg p-4 max-w-xs w-full relative animate-fade-in">
                        <WriteReview onClose={() => setShowReviewForm(false)} productName={productName} productId={productId} onReviewSubmitted={handleReviewSubmitted} />
                    </div>
                </div>
            )}

            {/* Modal xem ảnh lớn */}
            {previewImg && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
                    <button
                        className="absolute top-6 right-6 bg-white rounded-full p-2 shadow-lg hover:bg-gray-200 z-60"
                        onClick={() => setPreviewImg(null)}
                        aria-label="Đóng ảnh"
                    >
                        <X className="w-6 h-6 text-gray-700" />
                    </button>
                    <img src={previewImg} alt="preview" className="max-w-full max-h-full rounded-lg shadow-lg" />
                </div>
            )}
        </div>
    );
}

export default Evaluate;