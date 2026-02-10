'use client';
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Loader, ShoppingCart, Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import { useWishlist } from '@/app/hooks/WishlistContext';

interface Product {
    _id: string;
    name: string;
    image?: string;
    slug: string;
    originalPrice: number;
    sellingPrice: number;
    stock: number;
    rating?: number;
    reviews?: number;
}

interface PageInterface {
    _id: string;
    title: string;
    image?: string;
    imageHorizontal?: string;
    imageVertical?: string;
    products: string[];
    createdAt: string;
}

function InterfacePage() {
    const router = useRouter();
    const [interfaces, setInterfaces] = useState<PageInterface[]>([]);
    const [products, setProducts] = useState<Map<string, Product>>(new Map());
    const [loading, setLoading] = useState(true);
    const scrollContainerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});

    // Wishlist
    const { wishlist, refreshWishlist } = useWishlist();
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Cart
    const [addingToCart, setAddingToCart] = useState<string | null>(null);
    const [cartToast, setCartToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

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

    // Navigate to product detail page
    const handleOpenProductDetail = (product: Product) => {
        const slug = product.slug || createSlug(product.name);
        router.push(`/product/linh-kien/${slug}`);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                // Fetch interfaces
                const interfaceRes = await fetch('/api/admin/page-interfaces');
                if (interfaceRes.ok) {
                    const interfaceData = await interfaceRes.json();
                    setInterfaces(interfaceData);
                }

                // Fetch products
                const productRes = await fetch('/api/admin/products');
                if (productRes.ok) {
                    const productData = await productRes.json();
                    let allProducts: Product[] = [];

                    if (Array.isArray(productData)) {
                        allProducts = productData;
                    } else if (productData.products && Array.isArray(productData.products)) {
                        allProducts = productData.products;
                    } else if (productData.data && Array.isArray(productData.data)) {
                        allProducts = productData.data;
                    }

                    // Create a map for quick lookup
                    const productMap = new Map<string, Product>();
                    allProducts.forEach(p => productMap.set(p._id, p));
                    setProducts(productMap);
                }
            } catch (error) {
                console.error('Failed to fetch data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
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

    // Handle scroll left
    const handleScrollLeft = (interfaceId: string) => {
        const container = scrollContainerRefs.current.get(interfaceId);
        if (container) {
            container.scrollBy({ left: -300, behavior: 'smooth' });
        }
    };

    // Handle scroll right
    const handleScrollRight = (interfaceId: string) => {
        const container = scrollContainerRefs.current.get(interfaceId);
        if (container) {
            container.scrollBy({ left: 300, behavior: 'smooth' });
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Loader className="w-8 h-8 animate-spin text-orange-500" />
            </div>
        );
    }

    return (
        <div className="bg-white min-h-screen">
            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                {interfaces.length === 0 ? (
                    <div className="text-center py-16 sm:py-20">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                            <Heart className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500 text-base sm:text-lg">Chưa có bộ sưu tập nào</p>
                        <p className="text-gray-400 text-sm mt-2">Các bộ sản phẩm sẽ hiển thị ở đây</p>
                    </div>
                ) : (
                    <div className="space-y-8 sm:space-y-10">
                        {interfaces.map((interfaceItem) => (
                            <div
                                key={interfaceItem._id}
                                className="bg-white rounded-xl sm:rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 overflow-hidden border border-gray-100"
                            >
                                {/* Two Column Layout: Image Left (Vertical), Content Right */}
                                <div className="grid grid-cols-1 md:grid-cols-6 gap-0 md:min-h-[550px] lg:min-h-[650px]">
                                    {/* Left: Image - Vertical/Portrait on Desktop */}
                                    <div className="md:col-span-1 hidden md:block">
                                        <div className="relative w-full h-full bg-gray-100 overflow-hidden aspect-[3/4]">
                                            {interfaceItem.imageVertical || interfaceItem.image ? (
                                                <Image
                                                    src={interfaceItem.imageVertical || interfaceItem.image || ''}
                                                    alt={interfaceItem.title}
                                                    fill
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
                                                    <span className="text-gray-500">Không có ảnh</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Title & Products */}
                                    <div className="md:col-span-5 flex flex-col">
                                        {/* Title Section */}
                                        <div className="px-4 sm:px-6 md:px-8 py-5 sm:py-6 md:py-7 border-b border-gray-100 bg-gradient-to-r from-white to-gray-50">
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                                                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 line-clamp-2">
                                                    {interfaceItem.title}
                                                </h2>
                                            </div>
                                        </div>

                                        {/* Mobile Image */}
                                        <div className="md:hidden px-4 sm:px-6 pb-4">
                                            <div className="relative w-full aspect-video md:aspect-[3/4] bg-gray-100 overflow-hidden rounded-lg">
                                                {interfaceItem.imageHorizontal || interfaceItem.image ? (
                                                    <Image
                                                        src={interfaceItem.imageHorizontal || interfaceItem.image || ''}
                                                        alt={interfaceItem.title}
                                                        fill
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
                                                        <span className="text-gray-500 text-xs sm:text-sm">Không có ảnh</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Products Grid with Horizontal Scroll */}
                                        {interfaceItem.products && interfaceItem.products.length > 0 ? (
                                            <div className="flex-1 pb-4 sm:pb-6 md:pb-8 overflow-hidden relative flex items-center px-3 sm:px-4 md:px-6">
                                                {/* Left Arrow Button */}
                                                <button
                                                    onClick={() => handleScrollLeft(interfaceItem._id)}
                                                    className="absolute left-0 z-10 bg-white hover:bg-gray-50 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-full p-2 sm:p-2.5 transition-all shadow-sm hover:shadow-md flex-shrink-0"
                                                >
                                                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                                                </button>

                                                {/* Scroll Container */}
                                                <div
                                                    ref={(el) => {
                                                        if (el) {
                                                            scrollContainerRefs.current.set(interfaceItem._id, el);
                                                        }
                                                    }}
                                                    className="overflow-x-auto flex-1 px-8 sm:px-10"
                                                    style={{ scrollBehavior: 'smooth' }}
                                                >
                                                    <div className="flex gap-3 sm:gap-4 pb-2">
                                                        {interfaceItem.products.map((productId) => {
                                                            const product = products.get(productId);
                                                            if (!product) return null;

                                                            return (
                                                                <div
                                                                    key={product._id}
                                                                    onClick={() => handleOpenProductDetail(product)}
                                                                    className="bg-white border border-gray-100 rounded-lg overflow-hidden hover:shadow-lg transition-all duration-300 group flex-shrink-0 w-36 sm:w-48 md:w-48 lg:w-56 flex flex-col h-full hover:border-gray-200 cursor-pointer"
                                                                >
                                                                    {/* Product Image */}
                                                                    <div className="relative w-full aspect-square md:aspect-4/3 bg-gray-100 overflow-hidden">
                                                                        {product.image ? (
                                                                            <Image
                                                                                src={product.image}
                                                                                alt={product.name}
                                                                                fill
                                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                                            />
                                                                        ) : (
                                                                            <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                                                                <span className="text-gray-400 text-sm">No image</span>
                                                                            </div>
                                                                        )}

                                                                        {/* Stock Badge */}
                                                                        {product.stock === 0 && (
                                                                            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
                                                                                <span className="text-white font-bold">Hết hàng</span>
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {/* Product Info */}
                                                                    <div className="p-3 sm:p-4 md:p-3 flex flex-col flex-1">
                                                                        <h3 className="font-semibold text-gray-900 text-xs sm:text-base md:text-sm line-clamp-1 mb-2 sm:mb-3">
                                                                            {product.name}
                                                                        </h3>

                                                                        {/* Rating */}
                                                                        <div className="flex items-center gap-1 mb-2 sm:mb-3 whitespace-nowrap">
                                                                            <div className="flex text-yellow-400 text-xs gap-0.5">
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
                                                                            <span className="text-xs md:text-xs font-semibold text-gray-600">
                                                                                {(() => {
                                                                                    const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                                                    return `${(stats.avg || product.rating || 0).toFixed(1)} (${stats.count})`;
                                                                                })()}
                                                                            </span>
                                                                        </div>

                                                                        {/* Price */}
                                                                        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                                                                            <span className="text-base sm:text-xl md:text-lg font-black text-orange-600">
                                                                                {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                                            </span>
                                                                            {product.originalPrice > product.sellingPrice && (
                                                                                <span className="text-xs sm:text-sm text-gray-500 line-through truncate">
                                                                                    {product.originalPrice.toLocaleString('vi-VN')}₫
                                                                                </span>
                                                                            )}
                                                                        </div>

                                                                        {/* Stock Status */}
                                                                        <p className="text-xs sm:text-xs text-gray-600 mb-2 sm:mb-3">
                                                                            Kho: <span className={product.stock > 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                                                                                {product.stock > 0 ? `${product.stock}` : 'Hết'}
                                                                            </span>
                                                                        </p>

                                                                        {/* Actions */}
                                                                        <div className="flex gap-2 sm:gap-3 mt-auto">
                                                                            <button
                                                                                onClick={() => handleAddToCart(product)}
                                                                                disabled={product.stock === 0 || addingToCart === product._id}
                                                                                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white disabled:text-gray-500 font-semibold py-2 sm:py-2.5 md:py-2 px-2 sm:px-3 md:px-3 rounded-md transition-all duration-200 text-xs sm:text-sm md:text-xs flex items-center justify-center gap-1 sm:gap-1.5 md:gap-1 hover:shadow-md disabled:shadow-none disabled:cursor-not-allowed whitespace-nowrap"
                                                                            >
                                                                                {addingToCart === product._id ? (
                                                                                    <>
                                                                                        <Loader className="w-4 h-4 animate-spin flex-shrink-0" />
                                                                                        <span className="hidden sm:inline">Đang thêm...</span>
                                                                                    </>
                                                                                ) : (
                                                                                    <>
                                                                                        <ShoppingCart className="w-4 h-4 flex-shrink-0" />
                                                                                        <span className="hidden sm:inline">Thêm vào giỏ</span>
                                                                                        <span className="sm:hidden">Mua</span>
                                                                                    </>
                                                                                )}
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleToggleFavorite(product._id)}
                                                                                disabled={favoriteLoading === product._id}
                                                                                className={`px-2 sm:px-3 py-2 sm:py-2.5 md:py-2 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-md transition-all duration-200 flex items-center justify-center ${wishlist.includes(product._id)
                                                                                    ? 'bg-red-50 border-red-200'
                                                                                    : 'bg-white'
                                                                                    }`}
                                                                            >
                                                                                {favoriteLoading === product._id ? (
                                                                                    <div className="w-4 h-4 border-2 border-gray-400 border-t-orange-500 rounded-full animate-spin" />
                                                                                ) : (
                                                                                    <Heart
                                                                                        className={`w-4 h-4 sm:w-5 sm:h-5 transition-all ${wishlist.includes(product._id)
                                                                                            ? 'fill-red-500 text-red-500'
                                                                                            : 'text-gray-400 hover:text-red-500'
                                                                                            }`}
                                                                                    />
                                                                                )}
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Right Arrow Button */}
                                                <button
                                                    onClick={() => handleScrollRight(interfaceItem._id)}
                                                    className="absolute right-0 z-10 bg-white hover:bg-gray-50 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-full p-2 sm:p-2.5 transition-all shadow-sm hover:shadow-md flex-shrink-0"
                                                >
                                                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex-1 px-4 sm:px-6 md:px-8 pb-4 sm:pb-6 md:pb-8 flex items-center justify-center text-gray-500">
                                                <p className="text-sm sm:text-base">Giao diện này chưa có sản phẩm</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>


            {/* Toast notifications */}
            {cartToast && (
                <div
                    className={`fixed top-4 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-xs font-semibold transition-all duration-300
                        ${cartToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 200, textAlign: 'center' }}
                >
                    {cartToast.message}
                </div>
            )}

            {favoriteToast && (
                <div
                    className={`fixed top-16 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-xs font-semibold transition-all duration-300
                        ${favoriteToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 200, textAlign: 'center' }}
                >
                    {favoriteToast.message}
                </div>
            )}
        </div>
    );
}

export default InterfacePage;