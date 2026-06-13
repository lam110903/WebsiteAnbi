'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Trophy } from 'lucide-react';
import Image from 'next/image';

interface Product {
    id: number;
    name: string;
    image?: string;
    description?: string;
    price: number;
    rank: 'first' | 'second' | 'third' | 'none';
}

interface PrizesModalProps {
    isOpen: boolean;
    onClose: () => void;
    products: Product[];
    loading?: boolean;
    isMobileView?: boolean;
}

const PrizesModal = ({ isOpen, onClose, products, loading = false, isMobileView = false }: PrizesModalProps) => {
    const [mounted, setMounted] = useState(false);
    const [expandedDescriptions, setExpandedDescriptions] = useState<{ [key: number]: boolean }>({});

    useEffect(() => {
        setMounted(true);
    }, []);

    const toggleExpand = (productId: number) => {
        setExpandedDescriptions(prev => ({
            ...prev,
            [productId]: !prev[productId]
        }));
    };

    const getRankBadge = (rank: string) => {
        switch (rank) {
            case 'first': return { label: '🏆 Giải Đặc Biệt', color: 'from-yellow-500 to-orange-500' };
            case 'second': return { label: '🥇 Giải Nhất', color: 'from-orange-500 to-red-500' };
            case 'third': return { label: '🥈 Giải Nhì', color: 'from-gray-400 to-gray-500' };
            default: return {};
        }
    };

    if (!mounted) return null;

    return createPortal(
        isOpen && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />

                <div className="relative bg-white rounded-2xl md:rounded-[24px] shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100">
                    <div className="p-6 md:p-8">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                            <div>
                                <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">Danh Sách Giải Thưởng</h2>
                                <div className="h-1 w-12 bg-linear-to-r from-orange-500 to-yellow-500 mt-2 rounded-full" />
                            </div>
                            <button onClick={onClose} className="text-slate-400 hover:text-slate-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
                            {loading ? (
                                <div className="text-center py-8">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-orange-500 border-t-transparent"></div>
                                </div>
                            ) : products.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-slate-500">Chưa có giải thưởng nào</p>
                                </div>
                            ) : (
                                [...products]
                                    .sort((a, b) => b.price - a.price)
                                    .map((product, index) => {
                                        const badge = getRankBadge(product.rank);

                                        return (
                                            <div
                                                key={product.id}
                                                className="flex items-center gap-4 p-4 rounded-xl bg-linear-to-br from-slate-50 to-white border border-slate-200 hover:shadow-lg transition-all hover:scale-[1.02]"
                                            >
                                                {/* Rank Number */}
                                                <div className="shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-linear-to-br from-orange-500 to-red-600 text-white font-black text-lg shadow-lg">
                                                    {index + 1}
                                                </div>

                                                {/* Product Image */}
                                                <div className={`${isMobileView ? 'shrink-0 relative w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden bg-white border-2 border-slate-100 shadow-sm' : 'shrink-0 relative w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden bg-white border-2 border-slate-100 shadow-sm'}`}>
                                                    {product.image ? (
                                                        <Image
                                                            src={product.image}
                                                            alt={product.name}
                                                            fill
                                                            className="object-contain p-1"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                            <Trophy size={32} />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Product Info */}
                                                <div className="flex-1 min-w-0">
                                                    <div className={`inline-block px-4 py-2 rounded-full text-sm md:text-base font-black text-white bg-linear-to-r ${badge.color} mb-2 shadow-lg drop-shadow-md hover:shadow-xl border border-white/30 backdrop-blur-sm tracking-wide`}>
                                                        {badge.label}
                                                    </div>
                                                    <h3 className={`${isMobileView ? 'text-lg md:text-xl' : 'text-base md:text-lg'} font-bold text-slate-900 mb-1 truncate`}>
                                                        {product.name}
                                                    </h3>
                                                    {product.description && (
                                                        <div>
                                                            <p className={`text-xs md:text-sm text-slate-600 mb-2 ${expandedDescriptions[product.id] ? '' : 'line-clamp-2'}`}>
                                                                {product.description}
                                                            </p>
                                                            {product.description && product.description.length > 150 && (
                                                                <button
                                                                    onClick={() => toggleExpand(product.id)}
                                                                    className="text-sm text-orange-500 font-semibold"
                                                                >
                                                                    {expandedDescriptions[product.id] ? 'Thu gọn' : 'Xem thêm'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                    <p className="text-sm md:text-base font-bold text-orange-600">
                                                        {product.price > 0
                                                            ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)
                                                            : 'Giá trị đặc biệt'
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })
                            )}
                        </div>

                        {/* Footer */}
                        <div className="mt-6 pt-4 border-t border-slate-100">
                            <button
                                onClick={onClose}
                                className="w-full bg-linear-to-r from-orange-500 to-red-600 text-white py-3 rounded-xl font-bold text-sm tracking-wide hover:shadow-lg hover:shadow-orange-300 transition-all active:scale-95"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        ),
        document.body
    );
};

export default PrizesModal;
