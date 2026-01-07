'use client';
import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface RatingBreakdown {
    stars: number;
    count: number;
}

interface EvaluateProps {
    productName?: string;
}

function Evaluate({ productName = 'sản phẩm' }: EvaluateProps) {
    const [selectedFilter, setSelectedFilter] = useState<'all' | 'images' | 'purchased' | number>('all');

    // Dữ liệu mẫu
    const averageRating = 4.8;
    const totalReviews = 6;
    const totalComments = 5;

    const ratingBreakdown: RatingBreakdown[] = [
        { stars: 5, count: 5 },
        { stars: 4, count: 1 },
        { stars: 3, count: 0 },
        { stars: 2, count: 0 },
        { stars: 1, count: 0 },
    ];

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
                        {renderStars(averageRating)}
                        <button className="mt-6 bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors w-full md:w-auto">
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
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Tất cả
                    </button>
                    <button
                        onClick={() => setSelectedFilter('images')}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === 'images'
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Có hình ảnh
                    </button>
                    <button
                        onClick={() => setSelectedFilter('purchased')}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === 'purchased'
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                    >
                        Đã mua hàng
                    </button>
                    {[5, 4, 3, 2, 1].map((stars) => (
                        <button
                            key={stars}
                            onClick={() => setSelectedFilter(stars)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedFilter === stars
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                        >
                            {stars} sao
                        </button>
                    ))}
                </div>

                {/* Comments List - Placeholder */}
                <div className="text-center py-12 text-gray-500">
                    <p>Chưa có bình luận nào</p>
                </div>
            </div>
        </div>
    );
}

export default Evaluate;