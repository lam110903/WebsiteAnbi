'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import slugify from '@/lib/slugify';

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
            const response = await fetch('/api/admin/products-mmo');
            if (!response.ok) throw new Error('Failed to fetch products');
            const data = await response.json();
            const outstanding = Array.isArray(data.data)
                ? data.data.filter((p: Product) => p.isOutstanding === true)
                : [];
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
        <div className="w-full py-12 bg-gradient-to-b from-blue-50 to-white">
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
                                                <img
                                                    src={mainImage}
                                                    alt={product.name}
                                                    className={`w-full h-full object-contain transition-all duration-300 ${product.inventory === 0 ? 'opacity-50' : ''
                                                        }`}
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
                                                <h3 className="text-base font-semibold text-gray-900 mb-2 line-clamp-2 min-h-[3rem]">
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
                                    className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                                >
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