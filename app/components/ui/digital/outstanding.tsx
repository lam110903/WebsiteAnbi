'use client';
import React, { useRef, useState, useEffect } from 'react';
import { useWishlist } from '../../../hooks/WishlistContext';
import Image from 'next/image';

import { ChevronLeft, ChevronRight, Heart, Loader, ShoppingCart, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import type { User } from 'firebase/auth';

interface IProduct {
    _id: string;
    slug?: string;
    name: string;
    image: string;
    originalPrice: number;
    sellingPrice: number;
    rating: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
    stock: number;
}

function Outstanding() {
    const { wishlist, refreshWishlist } = useWishlist();
    // Lắng nghe thông điệp từ popup để xử lý đóng hoặc reload
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.data === 'close-popup') {
                // Ví dụ: reload lại wishlist hoặc trang
                window.location.reload();
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingToCart, setAddingToCart] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const router = useRouter();
    // Removed unused session, status to fix ESLint warning
    // console.log('CLIENT SESSION:', session, 'STATUS:', status);

    useEffect(() => {
        fetchFeaturedProducts();
    }, []);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/reviews');
                if (!res.ok) return;
                const data = await res.json();
                const reviews: Array<{ productId?: string; productName?: string; rating?: number }> = Array.isArray(data)
                    ? data
                    : (Array.isArray(data.reviews) ? data.reviews : []);
                const map: Record<string, { count: number; sum: number }> = {};
                for (const r of reviews) {
                    const key = r.productId || r.productName;
                    if (!key) continue;
                    if (!map[key]) map[key] = { count: 0, sum: 0 };
                    map[key].count += 1;
                    map[key].sum += (r.rating || 0);
                }
                const out: Record<string, { count: number; avg: number }> = {};
                for (const k of Object.keys(map)) {
                    out[k] = { count: map[k].count, avg: map[k].sum / map[k].count };
                }
                if (mounted) setReviewStats(out);
            } catch {
                // ignore
            }
        })();
        return () => { mounted = false; };
    }, []);

    // Auto scroll effect
    useEffect(() => {
        if (!scrollRef.current || products.length === 0) return;
        if (isHovered) return; // pause auto-scroll while hovering

        const autoScrollInterval = setInterval(() => {
            if (!scrollRef.current) return;

            const container = scrollRef.current;
            const cardWidth = container.querySelector('div')?.offsetWidth || 0;
            const gap = 16; // gap-4 = 16px
            const scrollAmount = cardWidth + gap;

            // Check if we've reached the end
            if (container.scrollLeft + container.clientWidth >= container.scrollWidth - 10) {
                // Reset to beginning
                container.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
                // Scroll one product to the left
                container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }
        }, 3000); // Scroll every 3 seconds

        return () => clearInterval(autoScrollInterval);
    }, [products, isHovered]);

    const fetchFeaturedProducts = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/admin/products');
            const data = await res.json();
            const allProducts = Array.isArray(data) ? data : data.data || [];
            const featured = allProducts.filter((p: IProduct) => p.isFeatured).slice(0, 15);
            setProducts(featured);
        } catch (error) {
            console.error('Error fetching featured products:', error);
        } finally {
            setLoading(false);
        }
    };

    const scroll = (direction: 'left' | 'right') => {
        const el = scrollRef.current;
        if (!el) return;
        const { scrollLeft, clientWidth } = el;
        const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
        el.scrollTo({ left: scrollTo, behavior: 'smooth' });
    };

    // Thêm sản phẩm vào giỏ hàng thực tế (backend)
    const { user } = useFirebaseAuth();
    const [cartToast, setCartToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const handleAddToCart = async (product: IProduct) => {
        setAddingToCart(product._id);
        if (!user) {
            setCartToast({ message: 'Bạn cần đăng nhập để thêm vào giỏ hàng!', type: 'error' });
            setTimeout(() => setCartToast(null), 2000);
            setAddingToCart(null);
            return;
        }
        try {
            const token = await (user as User).getIdToken();
            // Khi nhấn Thêm vào giỏ hàng, chỉ set số lượng đúng bằng 1 (không cộng dồn)
            const res = await fetch('/api/cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ product: { ...product, quantity: 1, originalPrice: product.originalPrice, price: product.sellingPrice }, action: 'set-one' }),
            });
            const data = await res.json();
            if (res.ok) {
                setCartToast({
                    message: `${product.name} đã được thêm vào giỏ hàng! Giá: ${typeof product.sellingPrice === 'number' ? product.sellingPrice.toLocaleString('vi-VN') : '0'}₫`,
                    type: 'success'
                });
                window.dispatchEvent(new Event('cart-updated'));
            } else {
                setCartToast({ message: data.error || 'Có lỗi khi thêm vào giỏ hàng!', type: 'error' });
            }
        } catch {
            setCartToast({ message: 'Có lỗi khi thêm vào giỏ hàng!', type: 'error' });
        } finally {
            setTimeout(() => setCartToast(null), 2000);
            setAddingToCart(null);
        }
    };

    // Không cần useEffect lấy wishlist nữa, đã dùng context

    // Thêm/xóa sản phẩm khỏi yêu thích và luôn đồng bộ lại với server (dùng context)
    const handleToggleFavorite = async (productId: string) => {
        const { getAuth } = await import('firebase/auth');
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) {
            setFavoriteToast({ message: 'Bạn cần đăng nhập để sử dụng tính năng này!', type: 'error' });
            setTimeout(() => setFavoriteToast(null), 2000);
            return;
        }
        setFavoriteLoading(productId);
        try {
            const idToken = await user.getIdToken();
            const isFav = wishlist.includes(productId);
            const res = await fetch('/api/favorites', {
                method: isFav ? 'DELETE' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({ productId })
            });
            if (res.ok) {
                await refreshWishlist();
                setFavoriteToast({ message: isFav ? 'Đã xóa khỏi yêu thích!' : 'Đã thêm vào yêu thích!', type: 'success' });
            } else {
                setFavoriteToast({ message: 'Có lỗi xác thực!', type: 'error' });
            }
        } catch {
            setFavoriteToast({ message: 'Có lỗi xảy ra!', type: 'error' });
        } finally {
            setFavoriteLoading(null);
            setTimeout(() => setFavoriteToast(null), 2000);
        }
    };

    // Drag to scroll functionality
    const handleMouseDown = (e: React.MouseEvent) => {
        if (!scrollRef.current) return;
        setIsDragging(true);
        setStartX(e.pageX - scrollRef.current.offsetLeft);
        setScrollLeft(scrollRef.current.scrollLeft);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging || !scrollRef.current) return;
        e.preventDefault();
        const x = e.pageX - scrollRef.current.offsetLeft;
        const walk = (x - startX) * 2; // Multiply by 2 for faster scrolling
        scrollRef.current.scrollLeft = scrollLeft - walk;
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
    };

    const createSlug = (name: string) => {
        return name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-');
    };

    const handleProductClick = (product: IProduct) => {
        if (!isDragging) {
            // Prefer slug generated from current name so URL follows the updated name.
            const target = createSlug(product.name) || product.slug || product._id;
            router.push(`/product/linh-kien/${target}`);
        }
    };

    if (loading) {
        return (
            <section className="max-w-screen-2xl mx-auto px-4 py-8">
                <div className="relative rounded-3xl bg-[#f85151] p-6 shadow-xl h-80 flex items-center justify-center">
                    <Loader className="w-10 h-10 text-white animate-spin" />
                </div>
            </section>
        );
    }

    if (products.length === 0) {
        return (
            <section className="max-w-screen-2xl mx-auto px-4 py-8">
                <div className="relative rounded-3xl bg-[#f85151] p-6 shadow-xl h-80 flex items-center justify-center">
                    <p className="text-white text-xl font-bold">Không có sản phẩm nổi bật</p>
                </div>
            </section>
        );
    }

    return (
        <section className="max-w-screen-2xl mx-auto px-2 sm:px-4 py-4 sm:py-8">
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
            <div className="relative rounded-2xl sm:rounded-3xl bg-[#f85151] p-4 sm:p-6 shadow-xl">
                {/* Toast notification for cart */}
                {cartToast && (
                    <div
                        className={`fixed top-6 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-sm font-semibold transition-all duration-300
                            ${cartToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                        style={{ minWidth: 200, textAlign: 'center' }}
                    >
                        {cartToast.message}
                    </div>
                )}
                {/* Header Title */}
                <div className="flex items-center justify-center mb-4 sm:mb-6">
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white flex items-center gap-2 italic uppercase tracking-wider">
                        <span className="bg-white text-[#f85151] rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center not-italic text-base sm:text-xl">🔥</span>
                        Sản phẩm <span className="text-yellow-300">nổi bật</span>
                    </h3>
                </div>

                {/* Navigation Buttons (Tràn viền 2 bên) */}
                <button
                    onClick={() => scroll('left')}
                    className="hidden sm:flex absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-100 transition-colors"
                >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                </button>
                <button
                    onClick={() => scroll('right')}
                    className="hidden sm:flex absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-100 transition-colors"
                >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                </button>

                {/* Product List Container */}
                <div
                    ref={scrollRef}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={() => { setIsHovered(false); handleMouseLeave(); }}
                    className={`flex gap-2 sm:gap-3 md:gap-4 overflow-x-auto scrollbar-hide px-1 sm:px-2 pb-2 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', userSelect: 'none' }}
                >
                    {products.map((p) => (
                        <div
                            key={p._id}
                            onClick={() => handleProductClick(p)}
                            className="group bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 flex-shrink-0 w-[calc(92vw-24px)] xs:w-[calc(78vw-24px)] sm:w-[calc(44vw-20px)] md:w-[calc(32vw-20px)] lg:w-[calc(26vw-20px)] xl:w-[320px] 2xl:w-[360px] min-w-[200px] max-w-[420px] relative flex flex-col hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                        >
                            {/* Badges */}
                            <div className="absolute top-1 sm:top-2 left-1 sm:left-2 right-1 sm:right-2 flex justify-between items-start z-10">
                                {p.isSale && (
                                    <span className="bg-gradient-to-r from-red-600 to-red-500 text-white text-xs sm:text-sm font-bold px-2 py-1 rounded-md shadow-lg">
                                        Giảm {Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)}%
                                    </span>
                                )}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleFavorite(p._id);
                                    }}
                                    className={`ml-auto bg-white/90 backdrop-blur-sm p-1 sm:p-1.5 rounded-full shadow-md transition-all
                                        ${wishlist.includes(p._id)
                                            ? 'ring-2 ring-red-400 bg-red-50 scale-110'
                                            : 'hover:bg-red-50 hover:scale-110'}
                                    `}
                                    disabled={favoriteLoading === p._id}
                                    aria-label={wishlist.includes(p._id) ? 'Đã thêm vào yêu thích' : 'Thêm vào yêu thích'}
                                >
                                    <Heart className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-200
                                        ${wishlist.includes(p._id)
                                            ? 'text-red-500 fill-red-500 drop-shadow-[0_0_2px_rgba(239,68,68,0.5)] scale-110'
                                            : 'text-gray-400 group-hover:text-red-500'}
                                    `} />
                                </button>
                            </div>

                            {p.isDiscount && (
                                <div className="absolute top-1 sm:top-2 left-1/2 -translate-x-1/2 z-10">
                                    <span className="bg-gradient-to-r from-blue-500 to-blue-400 text-white text-xs sm:text-sm font-bold px-2 py-1 rounded-full shadow-md">
                                        Trả góp 0%
                                    </span>
                                </div>
                            )}

                            {/* Image */}
                            <div className="relative mt-4 sm:mt-6 h-40 sm:h-44 md:h-48 lg:h-52 bg-gradient-to-br from-gray-10 to-gray-10 rounded-lg overflow-hidden group-hover:scale-105 transition-transform duration-300">
                                <Image
                                    src={p.image}
                                    alt={p.name}
                                    fill
                                    className="object-contain p-2 sm:p-3"
                                />
                            </div>

                            {/* Info */}
                            <div className="mt-2 sm:mt-3 flex-1 flex flex-col gap-1 sm:gap-2">
                                <h4 className="text-sm sm:text-sm md:text-base font-bold text-gray-800 line-clamp-2 h-8 sm:h-10 group-hover:text-blue-600 transition-colors leading-tight">
                                    {p.name}
                                </h4>

                                {/* Price */}
                                <div className="flex flex-col gap-0.5 sm:gap-1 h-12 sm:h-14">
                                    <span className="text-red-600 font-black text-lg sm:text-lg md:text-xl">
                                        {p.sellingPrice.toLocaleString('vi-VN')}₫
                                    </span>
                                    {p.originalPrice > p.sellingPrice && (
                                        <span className="text-gray-400 text-sm sm:text-sm md:text-base line-through">
                                            {p.originalPrice.toLocaleString('vi-VN')}₫
                                        </span>
                                    )}
                                </div>

                                {/* Rating and Favorite */}
                                <div className="flex items-center justify-between pt-1 sm:pt-2 border-t border-gray-100 h-6 sm:h-7">
                                    <div className="flex items-center gap-1">
                                        <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-yellow-400 text-yellow-400" />
                                        {(() => {
                                            const stats = reviewStats[p._id] || reviewStats[p.name] || { count: 0, avg: p.rating || 0 };
                                            return (
                                                <>
                                                    <span className="text-xs sm:text-sm font-semibold text-gray-600">{(stats.avg || p.rating || 0).toFixed(1)}</span>
                                                    <span className="text-xs sm:text-sm text-gray-400 ml-1">({stats.count})</span>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>

                                {/* Add to Cart Button */}
                                {/* <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddToCart(p);
                                    }}
                                    disabled={p.stock <= 0 || addingToCart === p._id}
                                    className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white font-bold py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 text-[10px] sm:text-xs mt-auto"
                                >
                                    {addingToCart === p._id ? (
                                        <>
                                            <Loader className="w-3.5 h-3.5 animate-spin" />
                                            <span>Đang thêm...</span>
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingCart className="w-3.5 h-3.5" />
                                            <span>{p.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</span>
                                        </>
                                    )}
                                </button> */}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default Outstanding;