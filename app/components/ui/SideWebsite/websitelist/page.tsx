'use client';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Eye, ExternalLink } from 'lucide-react';

type Product = {
    _id: string;
    name: string;
    description: string;
    image?: string;
    isDiscount?: boolean;
    link?: string;
    originalPrice?: number;
    sellingPrice?: number;
    category?: string | { name: string };
};

// Hàm stripHtml đơn giản nếu chưa có utils
function stripHtml(html: string = ""): string {
    return html.replace(/<[^>]+>/g, '');
}

function WebsitelistPage() {
    const [loadingProducts, setLoadingProducts] = useState(true);
    const products: Product[] = [];

    useEffect(() => {
        // Simulate loading products
        setTimeout(() => setLoadingProducts(false), 2000);
    }, []);

    return (
        <div className="relative">
            <button
                type="button"
                aria-label="Cuộn trái"
                className="hidden md:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-blue-500 hover:text-white text-blue-500 shadow-lg rounded-full p-2 transition-all duration-200 border border-blue-100"
                style={{ boxShadow: '0 2px 8px 0 rgba(59,130,246,0.08)' }}
                onClick={() => {
                    const el = document.getElementById('discount-horizontal-scroll');
                    if (el) el.scrollBy({ left: -400, behavior: 'smooth' });
                }}
            >
                <ArrowLeft size={24} />
            </button>
            <div
                id="discount-horizontal-scroll"
                className="flex gap-6 overflow-x-auto scrollbar-hide px-2"
                style={{ scrollBehavior: 'smooth' }}
            >
                {loadingProducts ? (
                    [1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                        <div
                            key={item}
                            className="animate-pulse group bg-white rounded-xl overflow-hidden shadow-md transition-all duration-300 border border-gray-100 min-w-[270px] max-w-xs flex-shrink-0"
                        >
                            <div className="relative h-48 bg-gray-100 flex items-center justify-center">
                                <div className="text-gray-300 text-center">
                                    <div className="w-16 h-16 mx-auto mb-2 bg-gray-200 rounded-lg"></div>
                                    <span className="text-sm">Đang tải...</span>
                                </div>
                            </div>
                            <div className="p-4">
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                                <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                            </div>
                        </div>
                    ))
                ) : (
                    products.filter((p) => p.isDiscount).map((prod) => (
                        <div
                            key={prod._id}
                            className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 flex flex-col h-full mx-auto max-w-xs min-w-[270px] flex-shrink-0"
                            style={{ minHeight: 420 }}
                        >
                            <div className="relative h-44 bg-gray-50 flex items-center justify-center overflow-hidden">
                                <Image
                                    src={prod.image || '/placeholder-templates.png'}
                                    alt={prod.name}
                                    width={400}
                                    height={180}
                                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                    loading="lazy"
                                />
                                {prod.isDiscount && (
                                    <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded shadow">SALE</span>
                                )}
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                    <div className="flex items-center gap-4 px-4">
                                        <a href={`/servicess/design-web/${prod._id}`} className="flex flex-col items-center">
                                            <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-105 hover:bg-orange-500 hover:text-white">
                                                <Eye size={20} />
                                            </span>
                                            <span className="mt-2 text-xs text-white/90">Xem</span>
                                        </a>
                                        {prod.link && (
                                            <a href={prod.link} target="_blank" rel="noreferrer" className="flex flex-col items-center">
                                                <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-105 hover:bg-blue-500 hover:text-white">
                                                    <ExternalLink size={20} />
                                                </span>
                                                <span className="mt-2 text-xs text-white/90">Demo</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="p-5 flex flex-col flex-1 gap-2">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800 leading-tight mb-1 truncate">{prod.name}</h3>
                                        <p className="text-xs text-gray-500">{typeof prod.category === 'object' ? prod.category.name : ''}</p>
                                    </div>
                                    <div className="text-right min-w-[90px]">
                                        <div className="text-xs text-gray-400 line-through">{prod.originalPrice ? prod.originalPrice.toLocaleString() + '₫' : ''}</div>
                                        <div className="text-xl font-extrabold text-orange-600">{prod.sellingPrice ? prod.sellingPrice.toLocaleString() + '₫' : 'Liên hệ'}</div>
                                    </div>
                                </div>
                                <p className="text-sm text-gray-600 mt-1 line-clamp-3 min-h-[48px]">{stripHtml(prod.description)}</p>
                                <div className="mt-auto pt-4 flex gap-2 justify-center">
                                    <a
                                        href={prod.link || '#'}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex-1 px-4 py-2 bg-white border border-orange-600 text-orange-600 rounded-full font-semibold hover:bg-orange-50 text-center transition-all duration-200"
                                        style={{ minWidth: 90 }}
                                    >
                                        Xem thử
                                    </a>
                                    <a
                                        href={`/servicess/design-web/${prod._id}`}
                                        className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-full font-semibold hover:bg-orange-600 text-center transition-all duration-200"
                                        style={{ minWidth: 90 }}
                                    >
                                        Chi tiết
                                    </a>
                                </div>
                            </div>
                        </div>
                    ))
                )}
                <button
                    type="button"
                    aria-label="Cuộn phải"
                    className="hidden md:flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-blue-500 hover:text-white text-blue-500 shadow-lg rounded-full p-2 transition-all duration-200 border border-blue-100"
                    style={{ boxShadow: '0 2px 8px 0 rgba(59,130,246,0.08)' }}
                    onClick={() => {
                        const el = document.getElementById('discount-horizontal-scroll');
                        if (el) el.scrollBy({ left: 400, behavior: 'smooth' });
                    }}
                >
                    <ArrowRight size={24} />
                </button>
            </div>
        </div>
    );
}

export default WebsitelistPage;
