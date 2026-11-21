'use client';

import { useState } from 'react';
import { BadgeCheck, Star, ThumbsUp } from 'lucide-react';

const ratingCounts = [
    { stars: 5, count: 82 },
    { stars: 4, count: 16 },
    { stars: 3, count: 2 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
];

const reviews = [
    {
        id: 1,
        name: 'Minh Anh',
        initials: 'MA',
        color: 'bg-violet-100 text-violet-700',
        rating: 5,
        date: '2 ngày trước',
        title: 'Rất đáng để trải nghiệm',
        comment: 'Sản phẩm đúng mô tả, thao tác dễ dàng và được hỗ trợ rất nhanh. Mình sẽ tiếp tục ủng hộ!',
    },
    {
        id: 2,
        name: 'Quốc Bảo',
        initials: 'QB',
        color: 'bg-sky-100 text-sky-700',
        rating: 5,
        date: '5 ngày trước',
        title: 'Chất lượng vượt mong đợi',
        comment: 'Nhận được sản phẩm ngay sau khi đặt. Hướng dẫn rõ ràng, dùng ổn định.',
    },
    {
        id: 3,
        name: 'Thu Hà',
        initials: 'TH',
        color: 'bg-rose-100 text-rose-700',
        rating: 4,
        date: '1 tuần trước',
        title: 'Hài lòng',
        comment: 'Sản phẩm tốt, giao diện sử dụng thân thiện. Sẽ giới thiệu cho bạn bè.',
    },
    {
        id: 4,
        name: 'Đức Huy',
        initials: 'ĐH',
        color: 'bg-amber-100 text-amber-700',
        rating: 3,
        date: '2 tuần trước',
        title: 'Khá ổn trong tầm giá',
        comment: 'Trải nghiệm nhìn chung ổn, phần hướng dẫn có thể chi tiết hơn một chút.',
    },
];

function RatingStars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
    return (
        <div className="flex items-center gap-0.5" aria-label={`${rating} trên 5 sao`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={`${size === 'md' ? 'h-5 w-5' : 'h-4 w-4'} ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                    }`}
                />
            ))}
        </div>
    );
}

export default function Evaluate() {
    const [selectedRating, setSelectedRating] = useState<number | null>(null);
    const totalReviews = ratingCounts.reduce((total, item) => total + item.count, 0);
    const averageRating =
        ratingCounts.reduce((total, item) => total + item.stars * item.count, 0) / totalReviews;
    const visibleReviews = selectedRating
        ? reviews.filter((review) => review.rating === selectedRating)
        : reviews;

    return (
        <section className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-gradient-to-br from-amber-50 via-white to-orange-50 px-5 py-6 sm:px-8 sm:py-8">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">
                            Khách hàng nói gì?
                        </p>
                        <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                            Đánh giá & nhận xét
                        </h2>
                    </div>
                    <span className="rounded-full border border-orange-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-orange-700">
                        Dữ liệu minh họa
                    </span>
                </div>

                <div className="grid gap-6 md:grid-cols-[minmax(190px,0.8fr)_2fr] md:items-center">
                    <div className="flex items-center gap-4 md:block">
                        <div className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
                            {averageRating.toFixed(1)}
                        </div>
                        <div>
                            <RatingStars rating={Math.round(averageRating)} size="md" />
                            <p className="mt-2 text-sm text-slate-500">
                                Dựa trên <span className="font-semibold text-slate-700">{totalReviews}</span> lượt đánh giá
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        {ratingCounts.map(({ stars, count }) => {
                            const percentage = totalReviews ? (count / totalReviews) * 100 : 0;
                            const isSelected = selectedRating === stars;

                            return (
                                <button
                                    key={stars}
                                    type="button"
                                    onClick={() => setSelectedRating(isSelected ? null : stars)}
                                    aria-pressed={isSelected}
                                    className={`group flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors ${
                                        isSelected ? 'bg-orange-100/80' : 'hover:bg-white/80'
                                    }`}
                                >
                                    <span className="flex w-12 shrink-0 items-center gap-1 text-sm font-medium text-slate-600">
                                        {stars} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                    </span>
                                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                                        <span
                                            className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </span>
                                    <span className="w-8 shrink-0 text-right text-sm tabular-nums text-slate-500">
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="p-5 sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Nhận xét gần đây</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            {selectedRating
                                ? `Đang lọc nhận xét ${selectedRating} sao`
                                : 'Một vài chia sẻ từ khách hàng'}
                        </p>
                    </div>
                    {selectedRating && (
                        <button
                            type="button"
                            onClick={() => setSelectedRating(null)}
                            className="text-sm font-semibold text-orange-600 transition hover:text-orange-700"
                        >
                            Xóa bộ lọc
                        </button>
                    )}
                </div>

                {visibleReviews.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                        {visibleReviews.map((review) => (
                            <article key={review.id} className="flex gap-3 py-5 first:pt-0 last:pb-0 sm:gap-4">
                                <div
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${review.color}`}
                                >
                                    {review.initials}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                        <span className="font-semibold text-slate-800">{review.name}</span>
                                        <BadgeCheck className="h-4 w-4 text-emerald-500" aria-label="Khách hàng đã xác thực" />
                                        <span className="text-xs text-slate-400">{review.date}</span>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                        <RatingStars rating={review.rating} />
                                        <h4 className="text-sm font-semibold text-slate-700">{review.title}</h4>
                                    </div>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">{review.comment}</p>
                                    <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400">
                                        <ThumbsUp className="h-3.5 w-3.5" />
                                        Hữu ích
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl bg-slate-50 px-4 py-10 text-center">
                        <p className="font-medium text-slate-700">Chưa có nhận xét mẫu cho mức sao này.</p>
                        <button
                            type="button"
                            onClick={() => setSelectedRating(null)}
                            className="mt-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
                        >
                            Xem tất cả nhận xét
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
