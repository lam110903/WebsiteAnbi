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
    category: string;
    images: string[];
    inventory: number;
}

interface Category {
    _id: string;
    name: string;
}

function ProductCategory() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

    useEffect(() => {
        fetchCategoriesAndProducts();
    }, []);

    const fetchCategoriesAndProducts = async () => {
        try {
            const [categoriesRes, products] = await Promise.all([
                fetch('/api/admin/categories-mmo'),
                getProductMMORecords()
            ]);

            if (!categoriesRes.ok) throw new Error('Failed to fetch data');

            const categoriesData = await categoriesRes.json();

            setCategories(Array.isArray(categoriesData.data) ? categoriesData.data : []);
            setProducts(products);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getProductsByCategory = (categoryName: string) => {
        return products.filter(p => p.category === categoryName);
    };

    const toggleCategory = (categoryId: string) => {
        const newExpanded = new Set(expandedCategories);
        if (newExpanded.has(categoryId)) {
            newExpanded.delete(categoryId);
        } else {
            newExpanded.add(categoryId);
        }
        setExpandedCategories(newExpanded);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600"></div>
            </div>
        );
    }

    return (
        <div className="w-full py-10 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4">
                {categories.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl shadow-sm">
                        <p className="text-gray-500">Chưa có dữ liệu danh mục</p>
                    </div>
                ) : (
                    <div className="space-y-16">
                        {categories.map((category) => {
                            const categoryProducts = getProductsByCategory(category.name);
                            if (categoryProducts.length === 0) return null; // Ẩn danh mục không có sản phẩm

                            return (
                                <div key={category._id} className="group">
                                    {/* --- CẤU TRÚC HEADER GIỐNG ẢNH MẪU --- */}
                                    <div className="relative mb-8">
                                        <div className="flex items-end">
                                            {/* Khung tên danh mục */}
                                            <div
                                                className="relative bg-red-600 text-white px-5 py-1.5 font-bold uppercase tracking-wider text-base md:text-lg shadow-lg z-10"
                                                style={{ clipPath: 'polygon(0 0, 92% 0, 100% 100%, 0% 100%)' }}
                                            >
                                                {category.name}
                                                {/* Hiệu ứng bóng chéo nhẹ ở cạnh */}
                                                <div className="absolute top-0 right-0 w-3 h-full bg-red-700 opacity-30 transform translate-x-1.5"></div>
                                            </div>

                                            {/* Đường line kẻ dài phía sau */}
                                            <div className="flex-1 h-0.75 bg-red-600 mb-px relative">
                                                <div className="absolute left-0 top-0 h-full w-20 bg-linear-to-r from-red-600 to-transparent"></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Products Grid */}
                                    <div className="space-y-6">
                                        {(() => {
                                            const isExpanded = expandedCategories.has(category._id);
                                            const productsToShow = isExpanded ? categoryProducts : categoryProducts.slice(0, 8); // 2 hàng x 4 cột
                                            const hasMore = categoryProducts.length > 8;

                                            return (
                                                <>
                                                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                                                        {productsToShow.map((product) => {
                                                            const mainImage = product.images?.[0] || '/images/placeholder.jpg';
                                                            const discount = product.originalPrice > product.sellingPrice
                                                                ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
                                                                : 0;

                                                            return (
                                                                <Link key={product._id} href={`/product/san-pham-so/${slugify(product.name)}`}>
                                                                    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden flex flex-col cursor-pointer">
                                                                        <div className="relative h-40 sm:h-48 md:h-56 lg:h-64 bg-gray-100 overflow-hidden flex items-center justify-center">
                                                                            <Image
                                                                                src={optimizeCloudinaryUrl(mainImage)}
                                                                                alt={product.name}
                                                                                fill
                                                                                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                                                                loading="lazy"
                                                                                className="object-contain"
                                                                            />
                                                                            {product.inventory === 0 && (
                                                                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                                                    <span className="text-white font-bold text-xs uppercase tracking-widest border border-white px-3 py-1">Hết hàng</span>
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                        <div className="p-2 sm:p-3 md:p-4 flex flex-col grow">
                                                                            <h3 className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-2 mb-3 min-h-10">
                                                                                {product.name}
                                                                            </h3>
                                                                            <div className="mt-auto">
                                                                                <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                                                                                    <span className="text-sm sm:text-base md:text-lg font-bold text-black">
                                                                                        {product.sellingPrice.toLocaleString('vi-VN')}<span className="text-xs sm:text-sm align-top font-bold">đ</span>
                                                                                    </span>
                                                                                    {discount > 0 && (
                                                                                        <>
                                                                                            <span className="text-gray-400 text-xs sm:text-sm md:text-base line-through align-bottom font-semibold">
                                                                                                {product.originalPrice.toLocaleString('vi-VN')}<span className="text-xs sm:text-sm align-top">đ</span>
                                                                                            </span>
                                                                                            <span className="inline-block bg-[#d32f2f] text-white font-bold px-1.5 sm:px-2 py-0.5 rounded-lg text-xs align-middle" style={{ minWidth: '32px', textAlign: 'center' }}>
                                                                                                -{discount}%
                                                                                            </span>
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </Link>
                                                            );
                                                        })}
                                                    </div>

                                                    {/* Nút Xem thêm */}
                                                    {hasMore && (
                                                        <div className="flex justify-center mt-8">
                                                            <button
                                                                onClick={() => toggleCategory(category._id)}
                                                                className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-red-600 to-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 ring-1 ring-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-600/30 active:translate-y-0"
                                                            >
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2"
                                                                    className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                                                                >
                                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                                                </svg>
                                                                {isExpanded ? 'Thu gọn' : 'Xem thêm'}
                                                            </button>
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ProductCategory;