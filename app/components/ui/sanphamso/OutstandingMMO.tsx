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
    isOutstanding: boolean;
    inventory: number;
}

function OutstandingMMO() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        fetchOutstandingProducts();
    }, []);

    const fetchOutstandingProducts = async () => {
        try {
            const products = await getProductMMORecords();
            const outstanding = products.filter((p) => p.isOutstanding === true);
            setProducts(outstanding);
        } catch (error) {
            console.error('Error fetching outstanding products:', error);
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
        <div className="w-full py-12 bg-linear-to-b from-blue-50 to-white">
            <div className="max-w-7xl mx-auto px-4">
                <div className="text-center mb-10">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Sản phẩm số nổi bật</h2>
                    <p className="text-gray-600 max-w-2xl mx-auto">
                        Khám phá những sản phẩm số được đánh giá cao nhất.
                    </p>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center py-12">
                        <div className="text-gray-500">Đang tải sản phẩm...</div>
                    </div>
                ) : products.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Không có sản phẩm nổi bật</p>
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
                                                    <div className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                                                        -{discountPercent}%
                                                    </div>
                                                )}
                                                <div className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-semibold">
                                                    Nổi bật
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
                                                        <span className="text-base sm:text-lg font-bold text-black-600">
                                                            {product.sellingPrice.toLocaleString('vi-VN')} đ
                                                        </span>
                                                        {product.originalPrice > product.sellingPrice && (
                                                            <span className="text-xs sm:text-sm text-gray-400 line-through">
                                                                {product.originalPrice.toLocaleString('vi-VN')} đ
                                                            </span>
                                                        )}

                                                    </div>

                                                    {/* {product.originalPrice > product.sellingPrice && (
                                                <div className="text-xs text-gray-500">
                                                    Tiết kiệm: {(product.originalPrice - product.sellingPrice).toLocaleString('vi-VN')} đ
                                                </div>
                                            )} */}
                                                </div>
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
                                    className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-blue-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 ring-1 ring-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 active:translate-y-0"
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

export default OutstandingMMO;