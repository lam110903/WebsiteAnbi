'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import slugify from '@/lib/slugify';
import { getProductMMORecords } from '@/app/lib/productMMOClient';
import { optimizeCloudinaryUrl } from '@/lib/htmlSanitizer';

interface Product {
    _id?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    isDiscounted: boolean;
    inventory: number;
    discountCode?: string;
    discountStartDate?: string;
    discountEndDate?: string;
}

interface Countdown {
    hours: number;
    minutes: number;
    seconds: number;
}

function Discount() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const [sectionCountdown, setSectionCountdown] = useState<Countdown>({ hours: 0, minutes: 0, seconds: 0 });

    useEffect(() => {
        fetchDiscountedProducts();
    }, []);

    useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date();
            const currentHour = now.getHours();

            // Calculate next 4-hour boundary: 0, 4, 8, 12, 16, 20
            const boundaries = [0, 4, 8, 12, 16, 20];
            let nextBoundaryHour = boundaries[0];

            for (const boundary of boundaries) {
                if (boundary > currentHour) {
                    nextBoundaryHour = boundary;
                    break;
                }
            }

            // If no boundary found in current day, use 00:00 tomorrow
            if (nextBoundaryHour === boundaries[0] && currentHour >= 20) {
                nextBoundaryHour = 0;
            }

            const nextBoundaryTime = new Date(now);
            nextBoundaryTime.setHours(nextBoundaryHour, 0, 0, 0);

            // If the boundary has passed today, use tomorrow's boundary
            if (nextBoundaryTime <= now) {
                nextBoundaryTime.setDate(nextBoundaryTime.getDate() + 1);
            }

            const distance = nextBoundaryTime.getTime() - now.getTime();

            setSectionCountdown({
                hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
                minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
                seconds: Math.floor((distance % (1000 * 60)) / 1000)
            });
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const fetchDiscountedProducts = async () => {
        try {
            const products = await getProductMMORecords();
            const discounted = products.filter((p) => p.isDiscounted === true);
            setProducts(discounted);
        } catch (error) {
            console.error('Error fetching discounted products:', error);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    const calculateDiscount = (originalPrice: number, sellingPrice: number): number => {
        if (originalPrice === 0) return 0;
        return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
    };

    return (
        <div className="w-full py-12 bg-linear-to-b from-red-50 to-white">
            <div className="max-w-7xl mx-auto px-4">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="w-8 h-0.5 bg-red-600"></span>
                            <span className="text-red-600 font-bold uppercase tracking-wider text-sm">Flash Sale</span>
                        </div>
                        <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900">Sản phẩm khuyến mãi</h2>
                    </div>
                    <p className="text-red-600 max-w-md font-bold text-lg">
                        Kết thúc trong: <span className="text-red-700 font-extrabold text-xl">{String(sectionCountdown.hours).padStart(2, '0')}:{String(sectionCountdown.minutes).padStart(2, '0')}:{String(sectionCountdown.seconds).padStart(2, '0')}</span>
                    </p>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-12">
                        <div className="text-gray-500">Đang tải sản phẩm...</div>
                    </div>
                ) : products.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Không có sản phẩm giảm giá</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {(expanded ? products : products.slice(0, 8)).map((product) => {
                                const discountPercent = calculateDiscount(product.originalPrice, product.sellingPrice);
                                const mainImage = product.images && product.images.length > 0 ? product.images[0] : '/images/placeholder.jpg';

                                return (
                                    <Link key={product._id} href={`/product/san-pham-so/${slugify(product.name)}`}>
                                        <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                                            {/* Image Container */}
                                            <div className="relative w-full h-40 sm:h-48 md:h-56 lg:h-64 bg-gray-100 overflow-hidden group flex items-center justify-center">
                                                <Image
                                                    src={optimizeCloudinaryUrl(mainImage)}
                                                    alt={product.name}
                                                    fill
                                                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                                    loading="lazy"
                                                    className={`object-contain transition-all duration-300 ${product.inventory === 0 ? 'opacity-50' : ''}`}
                                                />
                                                {product.inventory === 0 && (
                                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                        <span className="text-white font-bold text-xs uppercase tracking-widest border border-white px-3 py-1">Hết hàng</span>
                                                    </div>
                                                )}
                                                {discountPercent > 0 && (
                                                    <div className="absolute top-2 right-2 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-bold shadow-lg">
                                                        -{discountPercent}%
                                                    </div>
                                                )}
                                                <div className="absolute top-2 left-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
                                                    Giảm giá
                                                </div>
                                            </div>

                                            {/* Product Info */}
                                            <div className="p-4">
                                                <h3 className="text-base font-semibold text-gray-900 mb-2 line-clamp-2 min-h-12">
                                                    {product.name}
                                                </h3>

                                                {/* Prices */}
                                                <div className="mb-3">
                                                    <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                                                        <span className="text-base sm:text-lg font-bold text-red-600">
                                                            {product.sellingPrice.toLocaleString('vi-VN')} đ
                                                        </span>
                                                        {product.originalPrice > product.sellingPrice && (
                                                            <span className="text-xs sm:text-sm text-gray-400 line-through">
                                                                {product.originalPrice.toLocaleString('vi-VN')} đ
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Discount Code and Date */}
                                                {/* {product.discountCode && (
                                            <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                                <div className="font-semibold text-purple-700">Mã: {product.discountCode}</div>
                                                {product.discountStartDate && product.discountEndDate && (
                                                    <div className="text-gray-500">
                                                        {formatDate(product.discountStartDate)} - {formatDate(product.discountEndDate)}
                                                    </div>
                                                )}
                                            </div>
                                        )} */}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>

                        {products.length > 8 && (
                            <div className="flex justify-center mt-8">
                                <button
                                    onClick={() => setExpanded(!expanded)}
                                    className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-red-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 ring-1 ring-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-600/30 active:translate-y-0"
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        className={`h-4 w-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                    </svg>
                                    {expanded ? 'Thu gọn' : 'Xem thêm'}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default Discount;