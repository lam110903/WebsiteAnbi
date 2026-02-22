"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { useWishlist } from '../../hooks/WishlistContext';
import { Heart, Trash2, Star, ChevronRight, ShoppingCart } from 'lucide-react';

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import SidebarUser from "../../components/ui/Slidebar user";
import FavoritesMMO from '@/app/components/ui/sanphamso/FavoritesMMO';

const FavoriteSkeleton = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-white rounded-2xl p-4 h-[350px] border border-gray-100">
                <div className="bg-gray-200 rounded-xl h-40 w-full mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
        ))}
    </div>
);

function FavoritesPage() {
    const { refreshWishlist } = useWishlist();

    type FavoriteEntry = {
        _id?: string;
        productId?: string;
        wishlistKey?: string;
        selectedVersionImage?: string;
        selectedColorImage?: string;
        selectedColorCode?: string;
        selectedVersion?: string;
        selectedColor?: string;
        product?: {
            _id?: string;
            name?: string;
            image?: string;
            slug?: string;
            sellingPrice?: number;
            originalPrice?: number;
        } | null;
        name?: string;
        image?: string;
        sellingPrice?: number;
        originalPrice?: number;
        slug?: string;
    };

    type CartItem = {
        _id?: string;
        name?: string;
        image?: string;
        quantity?: number;
        sellingPrice?: number;
        originalPrice?: number;
        selectedVersion?: string;
        selectedColor?: string;
        selectedVersionImage?: string;
        selectedColorImage?: string;
        selectedColorCode?: string;
    };

    const [favorites, setFavorites] = useState<FavoriteEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [addingToCart, setAddingToCart] = useState<string | null>(null);

    const handleAddToCartFromFavorite = async (fav: FavoriteEntry) => {
        const product = fav.product || fav;
        const id = fav._id ?? product._id ?? fav.productId ?? '';
        setAddingToCart(id);
        try {
            const saved = typeof window !== 'undefined' ? localStorage.getItem('cart') : null;
            const cart: CartItem[] = saved ? JSON.parse(saved) : [];

            const match = cart.find((it) =>
                it._id === (product._id ?? fav._id) &&
                (it.selectedVersion || '') === (fav.selectedVersion || '') &&
                (it.selectedColor || '') === (fav.selectedColor || '')
            );

            const image = fav.selectedVersionImage || fav.selectedColorImage || product.image || '';
            const selling = Number(product.sellingPrice ?? fav.sellingPrice ?? 0);
            const original = Number(product.originalPrice ?? fav.originalPrice ?? 0);

            if (match) {
                match.quantity = (match.quantity || 0) + 1;
            } else {
                const item = {
                    _id: product._id ?? fav._id,
                    name: product.name ?? fav.name,
                    image,
                    quantity: 1,
                    sellingPrice: selling,
                    originalPrice: original,
                    selectedVersion: fav.selectedVersion ?? undefined,
                    selectedColor: fav.selectedColor ?? undefined,
                    selectedVersionImage: fav.selectedVersionImage ?? undefined,
                    selectedColorImage: fav.selectedColorImage ?? undefined,
                    selectedColorCode: fav.selectedColorCode ?? undefined,
                };
                cart.push(item);
            }

            if (typeof window !== 'undefined') localStorage.setItem('cart', JSON.stringify(cart));

            // Sync with backend if logged-in
            try {
                const auth = getAuth();
                const user = auth.currentUser;
                if (user) {
                    const token = await user.getIdToken();
                    await fetch('/api/cart', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            product: {
                                _id: product._id,
                                name: product.name,
                                image,
                                price: selling,
                                originalPrice: original,
                                quantity: 1,
                                selectedVersion: fav.selectedVersion ?? null,
                                selectedColor: fav.selectedColor ?? null,
                                selectedVersionImage: fav.selectedVersionImage ?? null,
                                selectedColorImage: fav.selectedColorImage ?? null,
                                selectedColorCode: fav.selectedColorCode ?? null,
                            }
                        })
                    });
                }
            } catch (error) {
                console.error('Cart sync error', error);
            }

            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cart-updated'));
            setFavoriteToast({ message: 'Đã thêm vào giỏ hàng!', type: 'success' });
            setTimeout(() => setFavoriteToast(null), 2000);
        } catch (error) {
            console.error('Add to cart error', error);
            setFavoriteToast({ message: 'Có lỗi khi thêm vào giỏ!', type: 'error' });
            setTimeout(() => setFavoriteToast(null), 2000);
        } finally {
            setAddingToCart(null);
        }
    };

    // Hàm fetch lại danh sách sản phẩm yêu thích
    const fetchFavorites = async () => {
        setLoading(true);
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) {
            setFavorites([]);
            setLoading(false);
            return;
        }
        try {
            const idToken = await user.getIdToken();
            const res = await fetch('/api/favorites/list', {
                headers: { 'Authorization': `Bearer ${idToken}` },
            });
            if (!res.ok) throw new Error('Failed to fetch');
            const data = await res.json();
            setFavorites(data.favorites || []);
        } catch {
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    };

    // Note: deletion is handled via the Confirm Delete modal which calls the API directly

    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, () => {
            fetchFavorites();
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const res = await fetch('/api/reviews');
                if (!res.ok) return;
                const data = await res.json();
                const reviews: Array<{ productId?: string; rating?: number }> = Array.isArray(data.reviews) ? data.reviews : [];
                const map: Record<string, { count: number; sum: number }> = {};
                reviews.forEach(r => {
                    if (!r.productId) return;
                    if (!map[r.productId]) map[r.productId] = { count: 0, sum: 0 };
                    map[r.productId].count += 1;
                    map[r.productId].sum += (r.rating || 0);
                });
                const out: Record<string, { count: number; avg: number }> = {};
                Object.keys(map).forEach(k => {
                    out[k] = { count: map[k].count, avg: map[k].sum / map[k].count };
                });
                setReviewStats(out);
            } catch { }
        })();
    }, []);

    return (
        <div className="min-h-screen bg-[#f8f9fa]">
            <Header />
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar */}
                    <aside className="lg:w-72 flex-shrink-0">
                        <div className="sticky top-24">
                            <SidebarUser activeItem="favorites" />
                        </div>
                    </aside>

                    {/* Main Content */}
                    <div className="flex-1">
                        <div className="mb-8">
                            <nav className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                                <Link href="/" className="hover:text-orange-600 transition">Trang chủ</Link>
                                <ChevronRight size={14} />
                                <span className="text-gray-900 font-medium">Sản phẩm yêu thích</span>
                            </nav>
                            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                                Danh sách yêu thích <span className="text-orange-500 ml-2">({favorites.length})</span>
                            </h1>
                        </div>

                        {loading ? (
                            <FavoriteSkeleton />
                        ) : favorites.length === 0 ? (
                            <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-gray-100">
                                <div className="bg-orange-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Heart className="text-orange-500 w-10 h-10" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-800 mb-2">Chưa có sản phẩm nào</h3>
                                <p className="text-gray-500 mb-8 max-w-xs mx-auto">Hãy thêm những sản phẩm bạn yêu thích để dễ dàng tìm lại và mua sắm sau nhé!</p>
                                <Link href="/product/linh-kien" className="inline-flex items-center justify-center px-8 py-3 font-semibold text-white bg-orange-600 rounded-full hover:bg-orange-700 transition-all shadow-md hover:shadow-lg">
                                    Khám phá ngay
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
                                {favorites.map((p) => {
                                    const fav = p;
                                    const product = fav.product || fav;
                                    const key = fav._id ?? product._id ?? fav.productId ?? '';
                                    const stats = key ? (reviewStats[key] ?? { count: 0, avg: 0 }) : { count: 0, avg: 0 };
                                    const selling = Number(product.sellingPrice ?? fav.sellingPrice ?? 0);
                                    const original = Number(product.originalPrice ?? fav.originalPrice ?? 0);
                                    const discountPercent = original > 0 ? Math.round(((original - selling) / original) * 100) : 0;

                                    return (
                                        <div key={p._id} className="group relative bg-white rounded-2xl border border-gray-100 hover:border-orange-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden">
                                            {/* Action Buttons */}
                                            <button
                                                className="absolute top-3 right-3 z-10 p-2 bg-white/80 backdrop-blur-md rounded-full text-gray-400 hover:text-red-500 shadow-sm transition-colors"
                                                onClick={e => {
                                                    e.preventDefault();
                                                    // store favorite's wishlistKey or productId for deletion
                                                    const delKey = p.wishlistKey || p.productId || (p._id && p.productId ? p.productId : p._id);
                                                    if (delKey) setConfirmDelete(delKey);
                                                }}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                            {/* Confirm Delete Modal */}
                                            {confirmDelete && (
                                                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
                                                    <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-xs text-center">
                                                        <h3 className="text-lg font-bold mb-2 text-gray-800">Xác nhận xóa sản phẩm?</h3>
                                                        <p className="text-gray-500 mb-4 text-sm">Bạn có chắc chắn muốn xóa sản phẩm này khỏi mục yêu thích?</p>
                                                        <div className="flex gap-3 justify-center">
                                                            <button
                                                                className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200"
                                                                onClick={() => setConfirmDelete(null)}
                                                            >
                                                                Hủy
                                                            </button>
                                                            <button
                                                                className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold hover:bg-red-600"
                                                                onClick={async () => {
                                                                    const raw = confirmDelete;
                                                                    if (!raw) return;
                                                                    let parsed: { key?: string; source?: string } | null = null;
                                                                    try { parsed = JSON.parse(raw); } catch { parsed = { key: raw as string, source: 'default' }; }
                                                                    const key = parsed?.key;
                                                                    const source = parsed?.source || 'default';
                                                                    if (!key) return;
                                                                    setConfirmDelete(null);
                                                                    const auth = getAuth();
                                                                    const user = auth.currentUser;
                                                                    if (!user) return;
                                                                    const idToken = await user.getIdToken();

                                                                    // find favorite entry to send precise identifier
                                                                    const fav = favorites.find(f => String(f._id) === String(key) || String(f.productId) === String(key) || String(f.wishlistKey) === String(key));
                                                                    const payload: { _id?: string; productId?: string; wishlistKey?: string } = {};
                                                                    if (fav?._id) payload._id = String(fav._id);
                                                                    if (fav?.productId) payload.productId = String(fav.productId);
                                                                    if (fav?.wishlistKey) payload.wishlistKey = String(fav.wishlistKey);
                                                                    if (!payload._id && !payload.productId && !payload.wishlistKey) payload.productId = key;

                                                                    const endpoint = source === 'mmo' ? '/api/favoritesMMO' : '/api/favorites';
                                                                    await fetch(endpoint, {
                                                                        method: 'DELETE',
                                                                        headers: {
                                                                            'Content-Type': 'application/json',
                                                                            'Authorization': `Bearer ${idToken}`,
                                                                        },
                                                                        body: JSON.stringify(payload),
                                                                    });

                                                                    // refresh
                                                                    await fetchFavorites();
                                                                    await refreshWishlist();
                                                                    setFavoriteToast({ message: 'Đã xóa khỏi yêu thích', type: 'success' });
                                                                    setTimeout(() => setFavoriteToast(null), 2000);
                                                                }}
                                                            >
                                                                Xóa
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Image */}
                                            {(() => {
                                                const img = fav.selectedVersionImage || fav.selectedColorImage || product.image || '/images/placeholder.png';
                                                const productSlug = product.slug ?? product._id ?? '';
                                                let href = productSlug ? `/product/linh-kien/${productSlug}` : '/product/linh-kien';
                                                const qs: string[] = [];
                                                if (fav.selectedColorCode) qs.push(`color=${encodeURIComponent(fav.selectedColorCode)}`);
                                                if (fav.selectedVersion) qs.push(`version=${encodeURIComponent(fav.selectedVersion)}`);
                                                if (qs.length) href += `?${qs.join('&')}`;
                                                return (
                                                    <Link href={href} className="relative aspect-square overflow-hidden bg-gray-50">
                                                        <Image
                                                            src={img}
                                                            alt={product.name ?? 'product'}
                                                            fill
                                                            className="object-contain p-4 group-hover:scale-110 transition-transform duration-500"
                                                        />
                                                        {discountPercent > 0 && (
                                                            <div className="absolute top-3 left-3 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg">
                                                                -{discountPercent}%
                                                            </div>
                                                        )}
                                                    </Link>
                                                );
                                            })()}

                                            {/* Content */}
                                            <div className="p-4 flex-1 flex flex-col">
                                                <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-2 group-hover:text-orange-600 transition-colors">
                                                    {product.name || fav.name}
                                                </h3>

                                                <div className="flex items-center gap-1 mb-3">
                                                    <Star size={14} className="fill-yellow-400 text-yellow-400" />
                                                    <span className="text-xs font-bold text-gray-700">{stats.avg.toFixed(1)}</span>
                                                    <span className="text-[10px] text-gray-400">({stats.count})</span>
                                                </div>

                                                {(fav.selectedColorCode || fav.selectedVersion) && (
                                                    <div className="flex items-center gap-3 mb-3 text-sm text-gray-500">
                                                        {fav.selectedColorCode && (
                                                            <div className="flex items-center gap-2">
                                                                <span
                                                                    className="w-4 h-4 rounded-full border"
                                                                    style={{ backgroundColor: fav.selectedColorCode }}
                                                                    aria-hidden
                                                                />
                                                                <span className="text-xs">{fav.selectedColorCode}</span>
                                                            </div>
                                                        )}
                                                        {fav.selectedVersion && (
                                                            <div className="text-xs">Phiên bản: {fav.selectedVersion}</div>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="mt-auto">
                                                    <div className="flex flex-wrap items-baseline gap-2 mb-4">
                                                        <span className="text-lg font-bold text-orange-600">
                                                            {selling.toLocaleString('vi-VN')}₫
                                                        </span>
                                                        {original > 0 && original > selling && (
                                                            <span className="text-xs text-gray-400 line-through">
                                                                {original.toLocaleString('vi-VN')}₫
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* <button
                                                        disabled={p.stock === 0 || addingToCart === p._id}
                                                        className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all duration-200 ${p.stock === 0
                                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                            : 'bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white shadow-sm'
                                                            }`}
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            if (p.stock === 0 || addingToCart === p._id) return;
                                                            setAddingToCart(p._id);
                                                            try {
                                                                let idToken = null;
                                                                try {
                                                                    const { getAuth } = await import('firebase/auth');
                                                                    const auth = getAuth();
                                                                    const user = auth.currentUser;
                                                                    if (user) idToken = await user.getIdToken();
                                                                } catch { }
                                                                const res = await fetch('/api/cart', {
                                                                    method: 'POST',
                                                                    headers: {
                                                                        'Content-Type': 'application/json',
                                                                        ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
                                                                    },
                                                                    body: JSON.stringify({
                                                                        product: {
                                                                            _id: p._id,
                                                                            name: p.name,
                                                                            image: p.image,
                                                                            stock: p.stock,
                                                                            quantity: 1,
                                                                            price: p.sellingPrice,
                                                                            originalPrice: p.originalPrice
                                                                        }
                                                                    })
                                                                });
                                                                if (res.ok) {
                                                                    window.dispatchEvent(new Event('cart-updated'));
                                                                    setFavoriteToast({ message: 'Đã thêm vào giỏ hàng!', type: 'success' });
                                                                } else {
                                                                    setFavoriteToast({ message: 'Có lỗi khi thêm vào giỏ!', type: 'error' });
                                                                }
                                                            } catch {
                                                                setFavoriteToast({ message: 'Có lỗi khi thêm vào giỏ!', type: 'error' });
                                                            } finally {
                                                                setAddingToCart(null);
                                                                setTimeout(() => setFavoriteToast(null), 2000);
                                                            }
                                                        }}
                                                    >
                                                        {addingToCart === p._id ? (
                                                            <>
                                                                <span className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin inline-block"></span>
                                                                <span>Đang thêm...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShoppingCart size={16} />
                                                                {p.stock === 0 ? 'Hết hàng' : 'Thêm giỏ hàng'}
                                                            </>
                                                        )}
                                                    </button> */}

                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleAddToCartFromFavorite(fav); }}
                                                        disabled={addingToCart === key}
                                                        className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all duration-200 ${addingToCart === key ? 'opacity-60' : 'bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white shadow-sm'}`}
                                                    >
                                                        {addingToCart === key ? (
                                                            <>
                                                                <span className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin inline-block"></span>
                                                                <span>Đang thêm...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShoppingCart size={16} />
                                                                <span>Thêm giỏ hàng</span>
                                                            </>
                                                        )}
                                                    </button>

                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {/* Toast notification for favorite */}
                        {favoriteToast && (
                            <div
                                className={`fixed top-6 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-sm font-semibold transition-all duration-300
                                    ${favoriteToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                                style={{ minWidth: 200, textAlign: 'center' }}
                            >
                                {favoriteToast.message}
                            </div>
                        )}
                    </div>
                </div>
                <FavoritesMMO />
            </main>
            <Footer />
        </div>
    );
}

export default FavoritesPage;