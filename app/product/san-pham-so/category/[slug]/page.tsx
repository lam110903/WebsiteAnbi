"use client";
import React, { useEffect, useState, useMemo } from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Tag, ChevronRight } from 'lucide-react'; // Giả định bạn dùng lucide-react

type Product = {
    id?: string;
    _id?: string;
    title?: string;
    name?: string;
    description?: string;
    price?: number;
    sellingPrice?: number;
    category?: string;
    image?: string;
    images?: string[];
    thumbnail?: string;
    inventory?: number;
    listPrice?: number;
    originalPrice?: number;
    salePrice?: number;
    discountedPrice?: number;
    price_old?: number;
    price_new?: number;
};

export default function CategoryPage() {
    const params = useParams();
    const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
    const category = slug ? decodeURIComponent(String(slug)) : '';

    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    // Filter / Sort state
    const [minPriceInput, setMinPriceInput] = useState<string>('');
    const [maxPriceInput, setMaxPriceInput] = useState<string>('');
    const [sortOrder, setSortOrder] = useState<'default' | 'price-asc' | 'price-desc'>('default');

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        (async () => {
            try {
                const searchParams = new URLSearchParams({
                    page: String(currentPage),
                    limit: '20',
                    category,
                });
                const res = await fetch(`/api/admin/products-mmo?${searchParams}`);
                if (!res.ok) throw new Error('fetch failed');
                const data = await res.json();
                if (mounted) {
                    setProducts(Array.isArray(data.data) ? data.data : []);
                    setTotalPages(data.pagination?.totalPages || 1);
                }
            } catch {
                if (mounted) {
                    setProducts([]);
                    setTotalPages(1);
                }
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, [category, currentPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [category]);

    // Compute filtered + sorted products based on price inputs and sort order
    const displayedProducts = useMemo(() => {
        const min = minPriceInput.trim() === '' ? undefined : Number(minPriceInput);
        const max = maxPriceInput.trim() === '' ? undefined : Number(maxPriceInput);

        const getPrice = (p: Product): number | undefined => {
            const original = p.originalPrice ?? p.listPrice ?? p.price_old ?? p.price_new ?? undefined;
            const sale = p.sellingPrice ?? p.price ?? p.salePrice ?? p.discountedPrice ?? undefined;
            const valRaw = sale ?? original;
            if (typeof valRaw === 'number') return valRaw;
            if (valRaw != null) {
                const s = String(valRaw);
                const n = Number(s.replace(/[^0-9.-]+/g, ''));
                return Number.isFinite(n) ? n : undefined;
            }
            return undefined;
        };

        let arr = products.filter((p) => {
            const price = getPrice(p);
            if (min !== undefined && (price === undefined || price < min)) return false;
            if (max !== undefined && (price === undefined || price > max)) return false;
            return true;
        });

        if (sortOrder === 'price-asc') {
            arr = arr.slice().sort((a, b) => (getPrice(a) ?? 0) - (getPrice(b) ?? 0));
        } else if (sortOrder === 'price-desc') {
            arr = arr.slice().sort((a, b) => (getPrice(b) ?? 0) - (getPrice(a) ?? 0));
        }

        return arr;
    }, [products, minPriceInput, maxPriceInput, sortOrder]);

    return (
        <div className="min-h-screen flex flex-col bg-slate-50/50">
            <Header />

            <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-20">
                {/* Breadcrumb & Title */}
                <div className="mb-8">
                    <nav className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                        <span onClick={() => window.location.href = '/product/san-pham-so'} className="hover:text-blue-600 cursor-pointer">Cửa hàng</span>
                        <ChevronRight size={14} />
                        <span className="text-gray-900 font-medium">{category}</span>
                    </nav>
                    <div className="flex items-end justify-between">
                        <h1 className="text-3xl md:text-4xl font-extrabold text-orange-600 tracking-tight">
                            {category} <span className="text-blue-600">.</span>
                        </h1>
                        <div className="hidden md:flex items-center gap-4">
                            <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-md px-3 py-2 shadow-sm">
                                <span className="text-sm text-gray-600">Giá</span>
                                <div className="flex items-center gap-2">
                                    <div className="relative">
                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₫</span>
                                        <input
                                            value={minPriceInput}
                                            onChange={(e) => setMinPriceInput(e.target.value)}
                                            placeholder="từ"
                                            inputMode="numeric"
                                            className="pl-6 w-24 px-2 py-1 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                                        />
                                    </div>
                                    <span className="text-gray-400">—</span>
                                    <div className="relative">
                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₫</span>
                                        <input
                                            value={maxPriceInput}
                                            onChange={(e) => setMaxPriceInput(e.target.value)}
                                            placeholder="đến"
                                            inputMode="numeric"
                                            className="pl-6 w-24 px-2 py-1 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <label className="sr-only">Sắp xếp</label>
                                <select
                                    aria-label="Sắp xếp sản phẩm"
                                    value={sortOrder}
                                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSortOrder(e.target.value as 'default' | 'price-asc' | 'price-desc')}
                                    className="px-3 py-2 border border-gray-200 rounded-md text-sm bg-white shadow-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                                >
                                    <option value="default">Mặc định</option>
                                    <option value="price-asc">Giá: thấp → cao</option>
                                    <option value="price-desc">Giá: cao → thấp</option>
                                </select>
                            </div>

                            <div className="flex items-center gap-3">
                                <p className="text-gray-500 text-sm">Hiển thị <span className="font-medium text-gray-900">{displayedProducts.length}</span></p>
                                <button
                                    type="button"
                                    onClick={() => { setMinPriceInput(''); setMaxPriceInput(''); setSortOrder('default'); }}
                                    className="text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 px-3 py-1 rounded-md focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                                >
                                    Đặt lại
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile / small screens: compact filter row */}
                <div className="md:hidden mb-6">
                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400">₫</span>
                            <input
                                value={minPriceInput}
                                onChange={(e) => setMinPriceInput(e.target.value)}
                                placeholder="Giá từ"
                                inputMode="numeric"
                                className="pl-6 w-full px-2 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                            />
                        </div>
                        <div className="relative flex-1">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400">₫</span>
                            <input
                                value={maxPriceInput}
                                onChange={(e) => setMaxPriceInput(e.target.value)}
                                placeholder="đến"
                                inputMode="numeric"
                                className="pl-6 w-full px-2 py-2 border border-gray-200 rounded-md text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                            />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                        <select
                            aria-label="Sắp xếp sản phẩm trên di động"
                            value={sortOrder}
                            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSortOrder(e.target.value as 'default' | 'price-asc' | 'price-desc')}
                            className="flex-1 px-3 py-2 border border-gray-200 rounded-md text-sm bg-white focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                        >
                            <option value="default">Mặc định</option>
                            <option value="price-asc">Giá ↑</option>
                            <option value="price-desc">Giá ↓</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => { setMinPriceInput(''); setMaxPriceInput(''); setSortOrder('default'); }}
                            className="px-3 py-2 bg-white border border-gray-200 rounded-md text-sm text-gray-600 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                        >
                            Đặt lại
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="bg-white rounded-md p-4 h-[350px] animate-pulse shadow-sm border border-gray-100" />
                        ))}
                    </div>
                ) : displayedProducts.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-md border border-dashed border-gray-300">
                        <p className="text-gray-400">Không tìm thấy sản phẩm nào trong danh mục này.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
                        {displayedProducts.map((p, i) => {
                            const img = p.image || (p.images && p.images[0]) || p.thumbnail || '/logo2.webp';
                            const original = p.originalPrice ?? p.listPrice ?? p.price_old ?? undefined;
                            const sale = p.sellingPrice ?? p.price ?? p.salePrice ?? p.discountedPrice ?? p.price_new ?? undefined;
                            const hasDiscount = typeof original === 'number' && typeof sale === 'number' && original > sale;
                            const percent = hasDiscount ? Math.round(((original! - sale!) / original!) * 100) : 0;
                            const outOfStock = typeof p.inventory === 'number' ? p.inventory <= 0 : false;

                            const productId = p._id ?? p.id;
                            return (
                                <Link
                                    key={p.id ?? i}
                                    href={productId ? `/product/san-pham-so/${productId}` : '#'}
                                    prefetch={false}
                                    className="group bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col"
                                    aria-label={p.title || p.name || 'Xem sản phẩm'}
                                >
                                    <article>
                                        {/* Image Container (shorter, no hover zoom) */}
                                        <div className="relative h-40 sm:h-48 md:h-56 lg:h-64 overflow-hidden bg-gray-50">
                                            <Image
                                                src={img}
                                                alt={p.title || p.name || 'Sản phẩm'}
                                                fill
                                                className={`object-contain ${outOfStock ? 'opacity-50' : ''}`}
                                                unoptimized
                                            />
                                            {hasDiscount && (
                                                <div className="absolute top-4 left-4 bg-red-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1">
                                                    <Tag size={10} /> -{percent}%
                                                </div>
                                            )}
                                            {outOfStock && (
                                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                                    <span className="text-white font-bold text-sm uppercase tracking-wider bg-red-600 px-3 py-1 rounded">Hết hàng</span>
                                                </div>
                                            )}
                                            {/* (cart icons removed) */}
                                        </div>

                                        {/* Content */}
                                        <div className="p-5 flex flex-col flex-grow">
                                            <h3 className="text-gray-900 font-semibold text-base leading-tight mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                                                {p.title || p.name}
                                            </h3>

                                            {/* <p className="text-gray-500 text-xs line-clamp-2 mb-4 flex-grow">
                                            {p.description || 'Sản phẩm chất lượng cao từ hệ thống.'}
                                        </p> */}

                                            <div className="flex items-center justify-between mt-auto">
                                                <div className="flex items-baseline gap-2 flex-wrap">
                                                    {(() => {
                                                        const mainPrice = sale ?? original;
                                                        if (!mainPrice) return <span className="text-base sm:text-lg font-bold text-gray-900">Liên hệ</span>;
                                                        return (
                                                            <>
                                                                <span className="text-base sm:text-lg font-bold text-gray-900">{mainPrice.toLocaleString('vi-VN')} đ</span>
                                                                {typeof original === 'number' && original !== mainPrice && (
                                                                    <span className={`text-xs sm:text-sm ${hasDiscount ? 'text-gray-400 line-through' : 'text-gray-500'}`}>
                                                                        {original.toLocaleString('vi-VN')} đ
                                                                    </span>
                                                                )}
                                                            </>
                                                        );
                                                    })()}
                                                </div>

                                                {outOfStock ? (
                                                    <div className="hidden md:flex items-center justify-center px-3 py-1 bg-red-50 text-red-600 rounded-md text-sm font-semibold">
                                                        Hết hàng
                                                    </div>
                                                ) : (
                                                    <div >
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                </Link>
                            );
                        })}
                    </div>
                )}
                {!loading && totalPages > 1 && (
                    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Phân trang sản phẩm">
                        <button
                            type="button"
                            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                            disabled={currentPage === 1}
                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Trang trước
                        </button>
                        <span className="text-sm text-gray-600">Trang {currentPage}/{totalPages}</span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                            disabled={currentPage === totalPages}
                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Trang sau
                        </button>
                    </nav>
                )}
            </main>

            <Footer />
        </div>
    );
}