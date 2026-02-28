'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Flame, Heart, ShoppingCart, Loader, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useWishlist } from '@/app/hooks/WishlistContext';

interface Manufacturer {
    _id?: string;
    name: string;
    country?: string;
}

interface Product {
    _id: string;
    name: string;
    slug?: string;
    price?: number;
    sellingPrice?: number;
    originalPrice?: number;
    discount?: number;
    image?: string;
    isOnSale?: boolean;
    isSale?: boolean;
    isDiscount?: boolean;
    rating?: number;
    reviews?: number;
    stock?: number;
    sold?: number;
    manufacturer?: string | Manufacturer;
}

interface PromotionGift {
    _id: string;
    name: string;
    price: number;
    image: string;
    productIds: string[] | Product[];
    active: boolean;
}

function Promotion() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [isMouseDown, setIsMouseDown] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);

    // Wishlist
    const { wishlist, refreshWishlist } = useWishlist();
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Cart
    const [addingToCart, setAddingToCart] = useState<string | null>(null);
    const [cartToast, setCartToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Promotions (gifts)
    const [giftPromotions, setGiftPromotions] = useState<PromotionGift[]>([]);
    const [productIdToPromotions, setProductIdToPromotions] = useState<Map<string, PromotionGift[]>>(new Map());

    // Header configuration
    const [headerConfig, setHeaderConfig] = useState({ badge: 'Ưu đãi hot', title: 'Sản phẩm khuyến mãi' });

    // Scroll handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        setIsMouseDown(true);
        setStartX(e.pageX - (scrollContainerRef.current?.offsetLeft || 0));
        setScrollLeft(scrollContainerRef.current?.scrollLeft || 0);
    };

    const handleMouseLeave = () => {
        setIsMouseDown(false);
    };

    const handleMouseUp = () => {
        setIsMouseDown(false);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isMouseDown) return;
        e.preventDefault();
        const x = e.pageX - (scrollContainerRef.current?.offsetLeft || 0);
        const walk = (x - startX) * 1;
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollLeft - walk;
        }
    };

    const scrollToDirection = (direction: 'left' | 'right') => {
        if (scrollContainerRef.current) {
            const scrollAmount = 400;
            scrollContainerRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth',
            });
        }
    };

    // Fetch header config with polling
    useEffect(() => {
        const fetchHeaderConfig = async () => {
            try {
                const response = await fetch('/api/admin/promotion-header');
                if (response.ok) {
                    const data = await response.json();
                    setHeaderConfig(prevConfig => {
                        // Only update if data actually changed to avoid unnecessary re-renders
                        if (JSON.stringify(prevConfig) !== JSON.stringify(data.data)) {
                            return data.data || prevConfig;
                        }
                        return prevConfig;
                    });
                }
            } catch (err) {
                console.error('Error fetching header config:', err);
            }
        };

        // Fetch immediately on component mount
        fetchHeaderConfig();

        // Set up polling to check for updates every 3 seconds
        const interval = setInterval(fetchHeaderConfig, 3000);

        // Cleanup interval on component unmount
        return () => clearInterval(interval);
    }, []);

    // Create slug from product name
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

    // Add to Cart Handler
    const handleAddToCart = async (product: Product) => {
        try {
            setAddingToCart(product._id);
            const { getAuth } = await import('firebase/auth');
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) {
                setCartToast({ message: 'Bạn cần đăng nhập để thêm vào giỏ hàng!', type: 'error' });
                setTimeout(() => setCartToast(null), 2000);
                return;
            }
            const idToken = await user.getIdToken();
            const res = await fetch('/api/cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({ product: { ...product, price: product.sellingPrice, quantity: 1 } })
            });
            if (res.ok) {
                setCartToast({
                    message: `Đã thêm vào giỏ hàng! Giá: ${product.sellingPrice?.toLocaleString('vi-VN')}₫`,
                    type: 'success'
                });
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('cart-updated'));
                }
            } else {
                setCartToast({ message: 'Có lỗi khi thêm vào giỏ!', type: 'error' });
            }
        } catch {
            setCartToast({ message: 'Có lỗi xảy ra!', type: 'error' });
        } finally {
            setTimeout(() => setCartToast(null), 2000);
            setAddingToCart(null);
        }
    };

    // Toggle Favorite Handler
    const handleToggleFavorite = async (productId: string) => {
        try {
            setFavoriteLoading(productId);
            const { getAuth } = await import('firebase/auth');
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) {
                setFavoriteToast({ message: 'Bạn cần đăng nhập để sử dụng tính năng này!', type: 'error' });
                setTimeout(() => setFavoriteToast(null), 2000);
                return;
            }
            const idToken = await user.getIdToken();
            const method: 'POST' | 'DELETE' = wishlist.includes(productId) ? 'DELETE' : 'POST';
            const res = await fetch('/api/favorites', {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({ productId })
            });
            if (res.ok) {
                await refreshWishlist();
                setFavoriteToast({ message: method === 'POST' ? 'Đã thêm vào yêu thích!' : 'Đã xóa khỏi yêu thích!', type: 'success' });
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

    useEffect(() => {
        const fetchOnSaleProducts = async () => {
            try {
                setLoading(true);
                console.log('🔍 Fetching products from /api/admin/products?sale=true');
                const response = await fetch('/api/admin/products?sale=true');
                console.log('📡 Response status:', response.status);
                if (!response.ok) throw new Error('Failed to fetch products');
                const data = await response.json();
                console.log('📦 API Response:', data);

                // Handle different response formats
                let allProducts: Product[] = [];
                if (Array.isArray(data)) {
                    allProducts = data;
                    console.log('✅ Format: Array');
                } else if (data.products && Array.isArray(data.products)) {
                    allProducts = data.products;
                    console.log('✅ Format: data.products');
                } else if (data.data && Array.isArray(data.data)) {
                    allProducts = data.data;
                    console.log('✅ Format: data.data');
                } else {
                    console.error('❌ Unexpected API response format:', data);
                    setProducts([]);
                    return;
                }

                console.log(`📊 Total products: ${allProducts.length}`);

                // Lọc sản phẩm có isDiscount = true (tương ứng với "Đang giảm giá" trong admin)
                // Nếu không có sản phẩm isDiscount, hiển thị tất cả sản phẩm sale
                let saleProducts = allProducts.filter(
                    (p: Product) => p.isDiscount
                );
                console.log(`🎯 isDiscount products: ${saleProducts.length}`);

                if (saleProducts.length === 0) {
                    console.warn('⚠️ No isDiscount products found, showing all sale products');
                    // Thử fetch toàn bộ products nếu sale=true không có
                    try {
                        const allRes = await fetch('/api/admin/products');
                        const allData = await allRes.json();
                        const fallbackProducts = Array.isArray(allData) ? allData : allData.data || [];
                        console.log(`📊 Fallback total products: ${fallbackProducts.length}`);
                        saleProducts = fallbackProducts.slice(0, 8);
                    } catch (e) {
                        console.error('❌ Fallback fetch failed:', e);
                    }
                }

                console.log(`✨ Final products to display: ${saleProducts.length}`);
                console.log('📋 Sample products:', saleProducts.slice(0, 3).map(p => ({
                    name: p.name,
                    rating: p.rating,
                    originalPrice: p.originalPrice,
                    sellingPrice: p.sellingPrice,
                    image: p.image
                })));
                // Giới hạn 8 sản phẩm
                setProducts(saleProducts.slice(0, 8));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Error loading products');
                console.error('❌ Error fetching products:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchOnSaleProducts();
    }, []);

    // Fetch promotions (gifts)
    useEffect(() => {
        const fetchPromotions = async () => {
            try {
                const response = await fetch('/api/admin/promotion');
                if (!response.ok) {
                    throw new Error('Failed to fetch promotions');
                }
                const data = await response.json();
                const promoList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
                setGiftPromotions(promoList);

                // Create map of productId -> promotions
                const map = new Map<string, PromotionGift[]>();
                promoList.forEach((promo: PromotionGift) => {
                    const productIds = Array.isArray(promo.productIds)
                        ? promo.productIds.map(p => typeof p === 'string' ? p : p._id)
                        : [];
                    productIds.forEach(productId => {
                        if (!map.has(productId)) {
                            map.set(productId, []);
                        }
                        map.get(productId)!.push(promo);
                    });
                });
                setProductIdToPromotions(map);
            } catch (error) {
                console.error('Error fetching promotions:', error);
                setGiftPromotions([]);
                setProductIdToPromotions(new Map());
            }
        };

        fetchPromotions();
    }, []);

    // Fetch review stats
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

    return (
        <div className="bg-gradient-to-br from-gray-50 via-white to-gray-50 py-6 md:py-10 px-3 md:px-6">
            <div className="max-w-7xl mx-auto">
                {/* Modern Container Frame */}
                <div className="bg-white rounded-2xl md:rounded-3xl shadow-sm md:shadow-md border border-gray-100/80 overflow-hidden backdrop-blur-sm">
                    {/* Header Section */}
                    <div className="px-4 md:px-8 py-6 md:py-8 border-b border-gray-100/50">
                        <div className="flex items-center justify-between">
                            {/* Left */}
                            <div>
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="p-2 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg">
                                        <Flame className="w-5 h-5 text-white" />
                                    </div>
                                    <span className="text-xs md:text-sm font-bold text-red-500 uppercase tracking-wider">
                                        {headerConfig.badge}
                                    </span>
                                </div>

                                <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent mb-3">
                                    {headerConfig.title}
                                </h2>

                                <div className="flex gap-2">
                                    <div className="w-12 h-1.5 bg-gradient-to-r from-red-500 to-orange-500 rounded-full"></div>
                                    <div className="w-8 h-1.5 bg-gradient-to-r from-red-500/60 to-orange-500/60 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Products Section */}
                    <div className="px-4 md:px-8 py-6 md:py-8">

                        {/* Products Grid */}
                        {loading ? (
                            <div className="flex justify-center items-center h-48">
                                <div className="text-center">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mb-2"></div>
                                    <p className="text-gray-500 text-sm">Đang tải sản phẩm...</p>
                                </div>
                            </div>
                        ) : error ? (
                            <div className="text-center py-6 bg-red-50 rounded-xl">
                                <p className="text-red-600 text-sm font-medium">{error}</p>
                            </div>
                        ) : products.length > 0 ? (
                            <div className="relative px-0 md:px-8">
                                {/* Left Arrow */}
                                <button
                                    onClick={() => scrollToDirection('left')}
                                    className="absolute left-2 sm:left-0 top-1/2 -translate-y-1/2 z-10 bg-white/20 backdrop-blur-sm rounded-full p-1.5 sm:p-2 md:p-2 shadow-lg hover:bg-white/40 transition-all flex items-center justify-center"
                                >
                                    <ChevronLeft className="w-5 h-5 sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-700" />
                                </button>

                                {/* Products Scroll Container */}
                                <div
                                    ref={scrollContainerRef}
                                    onMouseDown={handleMouseDown}
                                    onMouseLeave={handleMouseLeave}
                                    onMouseUp={handleMouseUp}
                                    onMouseMove={handleMouseMove}
                                    className="flex overflow-x-auto gap-2 sm:gap-3 md:gap-4 scroll-smooth cursor-grab active:cursor-grabbing"
                                    style={{
                                        scrollbarWidth: 'none',
                                        msOverflowStyle: 'none',
                                    }}
                                >
                                    <style>{`
                                        div::-webkit-scrollbar {
                                            display: none;
                                        }
                                    `}</style>
                                    {products.map((product) => {
                                        const slug = createSlug(product.name) || product.slug || product._id;
                                        return (
                                            <Link key={product._id} href={`/product/linh-kien/${slug}`}>
                                                <div className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer h-full group flex-shrink-0 w-[calc(56% - 0.5rem)] sm:w-48 md:w-52 lg:w-56">
                                                    {/* Image Container */}
                                                    <div className="relative w-full aspect-square bg-gray-100 overflow-hidden flex items-center justify-center">
                                                        {product.image && (
                                                            <Image
                                                                src={product.image}
                                                                alt={product.name}
                                                                fill
                                                                className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                                                            />
                                                        )}

                                                        {/* Top Right Badge - Discount % */}
                                                        {product.discount && (
                                                            <div className="absolute top-2 right-2 z-20 animate-bounce">
                                                                <div className="bg-gradient-to-br from-red-600 via-red-500 to-red-700 text-white px-2 py-1.5 rounded-lg font-bold text-sm shadow-lg border-2 border-red-300 transform -rotate-12">
                                                                    <div className="text-xs font-extrabold">GIẢM</div>
                                                                    <div className="text-base font-black">{product.discount}%</div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Top Left Badge - Hot or Other Promos */}
                                                        <div className="absolute top-2 left-2 z-20 flex flex-col gap-1.5">
                                                            {product.isSale && (
                                                                <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-gray-900 px-2 py-1 rounded-full font-bold text-xs shadow-md flex items-center gap-1">
                                                                    <span>🔥</span>
                                                                    <span>HOT DEAL</span>
                                                                </div>
                                                            )}
                                                            {/* {product.isDiscount && (
                                                                <div className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-2 py-1 rounded-full font-bold text-xs shadow-md">
                                                                    ✓ Trả góp 0%
                                                                </div>
                                                            )} */}
                                                        </div>

                                                        {/* Bottom Badge - Stock Status */}
                                                        {product.stock !== undefined && product.stock <= 5 && product.stock > 0 && (
                                                            <div className="absolute bottom-2 left-2 bg-orange-500 text-white px-2 py-1 rounded-full font-bold text-xs shadow-md animate-pulse">
                                                                ⚡ Chỉ còn {product.stock}
                                                            </div>
                                                        )}

                                                        {/* Sold Badge */}
                                                        {product.sold && product.sold > 50 && (
                                                            <div className="absolute bottom-2 right-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-2 py-1 rounded-full font-bold text-xs shadow-md">
                                                                ⭐ Bán chạy
                                                            </div>
                                                        )}

                                                        {/* Favorite Button */}
                                                        <button
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                handleToggleFavorite(product._id);
                                                            }}
                                                            disabled={favoriteLoading === product._id}
                                                            className={`absolute top-1.5 left-1.5 p-2 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition z-30 ${wishlist.includes(product._id)
                                                                ? 'text-red-500'
                                                                : 'text-gray-400 hover:text-red-500'
                                                                }`}>
                                                            {favoriteLoading === product._id ? (
                                                                <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                                                            ) : (
                                                                <Heart className={`w-5 h-5 transition-all ${wishlist.includes(product._id) ? 'fill-current' : ''}`} />
                                                            )}
                                                        </button>
                                                    </div>

                                                    {/* Info Container */}
                                                    <div className="p-2">
                                                        {/* Manufacturer */}
                                                        {product.manufacturer && (
                                                            <p className="text-xs text-gray-500 mb-1 truncate">
                                                                {typeof product.manufacturer === 'string'
                                                                    ? product.manufacturer
                                                                    : (product.manufacturer as Manufacturer).name || 'N/A'}
                                                            </p>
                                                        )}

                                                        <h3
                                                            className="text-sm md:text-base font-semibold text-gray-900 line-clamp-2 mb-1 whitespace-normal break-words leading-tight"
                                                            style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
                                                        >
                                                            {product.name}
                                                        </h3>

                                                        {/* Rating - Always Show */}
                                                        <div className="flex items-center gap-1 mb-2">
                                                            <div className="flex text-yellow-400 text-xs">
                                                                {(() => {
                                                                    const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                                    const avgRounded = Math.round(stats.avg || product.rating || 0);
                                                                    return (
                                                                        <>
                                                                            {[...Array(5)].map((_, i) => (
                                                                                <span key={i}>
                                                                                    {i < avgRounded ? '⭐' : '☆'}
                                                                                </span>
                                                                            ))}
                                                                        </>
                                                                    );
                                                                })()}
                                                            </div>
                                                            <span className="text-xs font-semibold text-gray-900">
                                                                {(() => {
                                                                    const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                                    return `${(stats.avg || product.rating || 0).toFixed(1)} (${stats.count})`;
                                                                })()}
                                                            </span>
                                                        </div>

                                                        {/* Price */}
                                                        <div className="mb-2 space-y-0.5 h-8 flex items-center">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-base md:text-lg font-bold text-red-500">
                                                                    ₫{(product.sellingPrice || product.price || 0).toLocaleString('vi-VN')}
                                                                </span>
                                                                {product.originalPrice && product.originalPrice > (product.sellingPrice || product.price || 0) && (
                                                                    <>
                                                                        <span className="text-xs text-gray-400 line-through">
                                                                            ₫{product.originalPrice.toLocaleString('vi-VN')}
                                                                        </span>
                                                                        <span className="text-xs font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                                                                            -{Math.round(((product.originalPrice - (product.sellingPrice || product.price || 0)) / product.originalPrice) * 100)}%
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Stock Status */}
                                                        <div className="h-6 flex items-center mb-2">
                                                            {product.stock !== undefined && (
                                                                <p className="text-xs text-green-600 font-semibold">
                                                                    Còn {product.stock} sản phẩm
                                                                </p>
                                                            )}
                                                        </div>

                                                        {/* Add to Cart Button */}
                                                        {/* <button
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                handleAddToCart(product);
                                                            }}
                                                            disabled={(product.stock ?? 0) === 0 || addingToCart === product._id}
                                                            className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white py-1.5 rounded text-xs font-medium transition flex items-center justify-center gap-1 h-9 whitespace-nowrap"
                                                        >
                                                            {addingToCart === product._id ? (
                                                                <>
                                                                    <Loader className="w-3 h-3 animate-spin flex-shrink-0" />
                                                                    <span>Đang thêm...</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <ShoppingCart className="w-3 h-3 flex-shrink-0" />
                                                                    <span>{(product.stock ?? 0) > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}</span>
                                                                </>
                                                            )}
                                                        </button> */}

                                                        {/* Gift Products Section */}
                                                        {productIdToPromotions.get(product._id) && productIdToPromotions.get(product._id)!.length > 0 && (
                                                            <div className="mt-2 pt-2 border-t border-gray-200">
                                                                {productIdToPromotions.get(product._id)!.map((promo) => (
                                                                    <div key={promo._id} className="mt-2 p-2 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg border border-emerald-200">
                                                                        <div className="flex items-center gap-1.5 mb-1">
                                                                            <span className="text-xs font-bold text-emerald-600">🎁</span>
                                                                            <span className="text-xs font-bold text-emerald-600">Tặng kèm</span>
                                                                        </div>

                                                                        <div className="flex items-start gap-2">
                                                                            {/* Gift Image */}
                                                                            {promo.image && (
                                                                                <div className="relative w-12 h-12 flex-shrink-0 bg-white rounded border border-emerald-200">
                                                                                    <Image
                                                                                        src={promo.image}
                                                                                        alt={promo.name}
                                                                                        fill
                                                                                        className="object-contain p-1"
                                                                                    />
                                                                                </div>
                                                                            )}

                                                                            {/* Gift Info */}
                                                                            <div className="flex-1 min-w-0">
                                                                                <p className="text-xs font-semibold text-gray-800 line-clamp-1">
                                                                                    {promo.name}
                                                                                </p>
                                                                                <p className="text-xs text-emerald-600 font-bold mt-0.5">
                                                                                    {promo.price.toLocaleString('vi-VN')}₫
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>

                                {/* Right Arrow */}
                                <button
                                    onClick={() => scrollToDirection('right')}
                                    className="absolute right-2 sm:right-0 top-1/2 -translate-y-1/2 z-10 bg-white/20 backdrop-blur-sm rounded-full p-1.5 sm:p-2 md:p-2 shadow-lg hover:bg-white/40 transition-all flex items-center justify-center"
                                >
                                    <ChevronRight className="w-5 h-5 sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-700" />
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-500 text-sm font-medium">Không có sản phẩm đang giảm giá</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Toast notifications */}
            {cartToast && (
                <div
                    className={`fixed top-4 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-xs font-semibold transition-all duration-300
                        ${cartToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 180, textAlign: 'center' }}
                >
                    {cartToast.message}
                </div>
            )}

            {favoriteToast && (
                <div
                    className={`fixed top-16 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-xs font-semibold transition-all duration-300
                        ${favoriteToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 180, textAlign: 'center' }}
                >
                    {favoriteToast.message}
                </div>
            )}
        </div>
    );
}

export default Promotion;
