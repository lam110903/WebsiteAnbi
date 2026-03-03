'use client';
import React, { useEffect, useState } from "react";
import { Heart, Trash2, Star, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import slugify from '@/lib/slugify';
import Image from 'next/image';
import { getAuth, onAuthStateChanged } from 'firebase/auth';

type Product = {
    _id?: string;
    name?: string;
    image?: string;
    images?: string[];
    sellingPrice?: number;
    originalPrice?: number;
    slug?: string;
    variants?: Array<{
        _id?: string;
        name?: string;
        sellingPrice?: number;
        originalPrice?: number;
    }>;
};

type Variant = {
    _id?: string;
    name?: string;
    sellingPrice?: number;
    originalPrice?: number;
};

type FavoriteEntry = {
    _id?: string;
    productId?: string;
    wishlistKey?: string | null;
    selectedVersionImage?: string | null;
    selectedColorImage?: string | null;
    selectedColorCode?: string | null;
    selectedVersion?: string | null;
    selectedColor?: string | null;
    product?: Product | null;
    name?: string;
    image?: string;
    sellingPrice?: number;
    originalPrice?: number;
    slug?: string;
    // legacy/optional
    variantId?: string | null;
    variantName?: string | null;
    productImage?: string | null;
};

export default function FavoritesMMO() {
    const [favorites, setFavorites] = useState<FavoriteEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [addingToCart, setAddingToCart] = useState<string | null>(null);

    const fetchFavorites = async () => {
        setLoading(true);
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            let token: string | undefined;
            if (user) token = await user.getIdToken();
            const headers: Record<string, string> = {};
            if (token) headers.Authorization = `Bearer ${token}`;
            const res = await fetch('/api/favoritesMMO/list', { headers });
            if (!res.ok) throw new Error('Failed to load favorites');
            const data = await res.json();
            setFavorites(Array.isArray(data?.favorites) ? data.favorites : []);
        } catch (err) {
            console.error('Failed to fetch favorites', err);
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (key: string) => {
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) {
                setToast({ message: 'Vui lòng đăng nhập', type: 'error' });
                setTimeout(() => setToast(null), 2000);
                return;
            }
            const token = await user.getIdToken();

            // try to find the favorite entry in local state to send the correct identifier
            const fav = favorites.find(f => String(f._id) === String(key) || String(f.productId) === String(key) || String(f.wishlistKey) === String(key));
            const payload: { _id?: string; productId?: string; wishlistKey?: string } = {};
            if (fav?._id) payload._id = String(fav._id);
            if (fav?.productId) payload.productId = String(fav.productId);
            if (fav?.wishlistKey) payload.wishlistKey = String(fav.wishlistKey);
            // fallback: if no matching fav but key provided, try sending as _id
            if (!payload._id && !payload.productId && !payload.wishlistKey && key) payload._id = key;

            const res = await fetch('/api/favoritesMMO', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) throw new Error('Delete failed');

            setToast({ message: 'Đã xóa khỏi yêu thích', type: 'success' });
            setTimeout(() => setToast(null), 2000);
            await fetchFavorites();
            setConfirmDelete(null);
        } catch (err) {
            console.error('Failed to delete favorite', err);
            setToast({ message: 'Xảy ra lỗi', type: 'error' });
            setTimeout(() => setToast(null), 2000);
        }
    };

    type CartItem = {
        _id?: string;
        name?: string;
        image?: string;
        quantity?: number;
        sellingPrice?: number;
        originalPrice?: number;
        selectedVersion?: string | null;
        selectedColor?: string | null;
        selectedVersionImage?: string | null;
        selectedColorImage?: string | null;
        selectedColorCode?: string | null;
    };

    const handleAddToCart = async (fav: FavoriteEntry) => {
        const product = fav.product || fav;
        const id = fav._id ?? product._id ?? fav.productId ?? '';
        setAddingToCart(id);
        try {
            const saved = typeof window !== 'undefined' ? localStorage.getItem('cart') : null;
            const cart: CartItem[] = saved ? JSON.parse(saved) : [];
            const match = cart.find((it) => it._id === (product._id ?? fav._id) && (it.selectedVersion || '') === (fav.selectedVersion || '') && (it.selectedColor || '') === (fav.selectedColor || ''));
            const image = fav.selectedVersionImage || fav.selectedColorImage || product.image || '';
            // choose variant price if possible
            const findVariant = () => {
                try {
                    const variants: Variant[] | undefined = (product as Product)?.variants ?? undefined;
                    if (!variants || !Array.isArray(variants)) return null;
                    // match by selectedVersion name
                    if (fav.selectedVersion) {
                        const byName = variants.find((v: Variant) => String(v.name) === String(fav.selectedVersion));
                        if (byName) return byName;
                    }
                    // match by variantId stored on favorite
                    if (fav.variantId) {
                        const byId = variants.find((v: Variant) => String(v._id) === String(fav.variantId));
                        if (byId) return byId;
                    }
                    // fallback: parse wishlistKey like "productId-variantId"
                    if (fav.wishlistKey) {
                        const parts = String(fav.wishlistKey).split('-');
                        if (parts.length >= 2) {
                            const vid = parts.slice(1).join('-');
                            const byKey = variants.find((v: Variant) => String(v._id) === String(vid));
                            if (byKey) return byKey;
                        }
                    }
                } catch { }
                return null;
            };

            const matchedVariant = findVariant();
            const selling = Number(matchedVariant?.sellingPrice ?? product.sellingPrice ?? fav.sellingPrice ?? 0);
            const original = Number(matchedVariant?.originalPrice ?? product.originalPrice ?? fav.originalPrice ?? 0);
            if (match) match.quantity = (match.quantity || 0) + 1;
            else {
                cart.push({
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
                });
            }
            if (typeof window !== 'undefined') localStorage.setItem('cart', JSON.stringify(cart));
            try {
                const auth = getAuth();
                const user = auth.currentUser;
                if (user) {
                    const token = await user.getIdToken();
                    await fetch('/api/cart', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ product: { _id: product._id, name: product.name, image, price: selling, originalPrice: original, quantity: 1, selectedVersion: fav.selectedVersion ?? null, selectedColor: fav.selectedColor ?? null, selectedVersionImage: fav.selectedVersionImage ?? null, selectedColorImage: fav.selectedColorImage ?? null, selectedColorCode: fav.selectedColorCode ?? null } }),
                    });
                }
            } catch { }
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cart-updated'));
            setToast({ message: 'Đã thêm vào giỏ hàng', type: 'success' });
            setTimeout(() => setToast(null), 2000);
        } catch {
            setToast({ message: 'Có lỗi khi thêm vào giỏ', type: 'error' });
            setTimeout(() => setToast(null), 2000);
        } finally {
            setAddingToCart(null);
        }
    };

    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});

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

    useEffect(() => {
        // fetch once on mount, and refetch on auth state changes
        fetchFavorites();
        const auth = getAuth();
        const unsub = onAuthStateChanged(auth, () => {
            fetchFavorites();
        });
        const onFavChange = () => fetchFavorites();
        window.addEventListener('favorites-updated', onFavChange);
        return () => {
            try { window.removeEventListener('favorites-updated', onFavChange); } catch { }
            try { unsub(); } catch { }
        };
    }, []);

    return (
        <div className="mt-10 flex justify-end">
            <div className="w-full max-w-4xl" style={{ marginLeft: '-10cm' }}>
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                    Sản phẩm số yêu thích <span className="text-orange-500 ml-2">({favorites.length})</span>
                </h1>
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 w-full">
                    {loading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="animate-pulse bg-white rounded-2xl p-4 h-[260px] border border-gray-100" />
                            ))}
                        </div>
                    ) : favorites.length === 0 ? (
                        <div className="text-center py-10">
                            <Heart className="mx-auto text-gray-300 mb-4" size={48} />
                            <p className="text-gray-500">Chưa có sản phẩm MMO nào trong danh sách.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3 md:gap-5">
                            {favorites.map((p) => {
                                const fav = p;
                                const prod = fav.product ?? null;
                                const prodId = prod?._id ?? fav.productId ?? fav._id ?? '';
                                const key = fav._id ?? prodId;
                                const name = prod?.name ?? fav.name ?? '';
                                const images: string[] = prod?.images ?? (prod?.image ? [prod.image] : (fav.image ? [fav.image] : []));
                                const img = fav.selectedVersionImage || fav.selectedColorImage || images[0] || '/images/placeholder.png';
                                // determine correct variant price when available
                                const variantFromProduct = (() => {
                                    try {
                                        const variants: Variant[] | undefined = prod?.variants ?? undefined;
                                        if (!variants || !Array.isArray(variants)) return null;
                                        if (fav.selectedVersion) {
                                            const byName = variants.find((v: Variant) => String(v.name) === String(fav.selectedVersion));
                                            if (byName) return byName;
                                        }
                                        if (fav.variantId) {
                                            const byId = variants.find((v: Variant) => String(v._id) === String(fav.variantId));
                                            if (byId) return byId;
                                        }
                                        if (fav.wishlistKey) {
                                            const parts = String(fav.wishlistKey).split('-');
                                            if (parts.length >= 2) {
                                                const vid = parts.slice(1).join('-');
                                                const byKey = variants.find((v: Variant) => String(v._id) === String(vid));
                                                if (byKey) return byKey;
                                            }
                                        }
                                    } catch { }
                                    return null;
                                })();
                                const selling = Number(variantFromProduct?.sellingPrice ?? prod?.sellingPrice ?? fav.sellingPrice ?? 0);
                                const original = Number(variantFromProduct?.originalPrice ?? prod?.originalPrice ?? fav.originalPrice ?? 0);
                                const discountPercent = original > 0 ? Math.round(((original - selling) / original) * 100) : 0;
                                const productSlug = prod?.slug ?? (prod?.name ? slugify(prod.name) : prodId);
                                const hrefObj: { pathname: string; query?: Record<string, string> } = {
                                    pathname: productSlug ? `/product/san-pham-so/${productSlug}` : '/product/san-pham-so',
                                    query: {},
                                };
                                if (fav.selectedColorCode) hrefObj.query!['color'] = String(fav.selectedColorCode);
                                if (fav.selectedVersion) hrefObj.query!['version'] = String(fav.selectedVersion);
                                // pass variant-specific image so detail page can display correct image
                                if (fav.selectedVersionImage) hrefObj.query!['image'] = String(fav.selectedVersionImage);
                                else if (fav.selectedColorImage) hrefObj.query!['image'] = String(fav.selectedColorImage);
                                if (fav.variantId) hrefObj.query!['variantId'] = String(fav.variantId);
                                if (fav.wishlistKey) hrefObj.query!['wishlistKey'] = String(fav.wishlistKey);

                                return (
                                    <div key={key} className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
                                        <button
                                            className="absolute top-3 right-3 z-10 p-2 bg-white/80 backdrop-blur-md rounded-full text-gray-400 hover:text-red-500 shadow-sm transition-colors"
                                            onClick={(e) => { e.preventDefault(); const delKey = fav.wishlistKey || fav.productId || key; if (delKey) setConfirmDelete(delKey); }}
                                        >
                                            <Trash2 size={18} />
                                        </button>

                                        <Link href={hrefObj} className="relative aspect-square overflow-hidden bg-gray-50">
                                            <Image src={img} alt={name || 'product'} fill className="object-contain p-2" />
                                            {discountPercent > 0 && (
                                                <div className="absolute top-3 left-3 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg">-{discountPercent}%</div>
                                            )}
                                        </Link>

                                        <div className="p-2 sm:p-3 md:p-4 flex-1 flex flex-col">
                                            <h3 className="text-xs sm:text-sm font-medium text-gray-800 line-clamp-2 mb-2 group-hover:text-orange-600 transition-colors">{name}</h3>
                                            {(fav.selectedVersion || fav.selectedColor) && (
                                                <div className="flex items-center gap-2 mb-2">
                                                    {fav.selectedVersion && (
                                                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{fav.selectedVersion}</span>
                                                    )}
                                                    {fav.selectedColor && (
                                                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{fav.selectedColor}</span>
                                                    )}
                                                </div>
                                            )}
                                            <div className="mt-auto">

                                                <div className="flex items-baseline gap-2 mb-4 flex-wrap">
                                                    <span className="text-base sm:text-lg font-bold text-orange-600">{selling.toLocaleString('vi-VN')}₫</span>
                                                    {original > 0 && original > selling && (<span className="text-xs text-gray-400 line-through">{original.toLocaleString('vi-VN')}₫</span>)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {confirmDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
                    <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-xs text-center">
                        <h3 className="text-lg font-bold mb-2 text-gray-800">Xác nhận xóa sản phẩm?</h3>
                        <p className="text-gray-500 mb-4 text-sm">Bạn có chắc chắn muốn xóa sản phẩm này khỏi mục yêu thích?</p>
                        <div className="flex gap-3 justify-center">
                            <button className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200" onClick={() => setConfirmDelete(null)}>Hủy</button>
                            <button className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold hover:bg-red-600" onClick={async () => { const key = confirmDelete; if (!key) return; setConfirmDelete(null); await handleDelete(key); }}>
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className={`fixed top-6 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-sm font-semibold ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`} style={{ minWidth: 200, textAlign: 'center' }}>{toast.message}</div>
            )}
        </div>
    );
}