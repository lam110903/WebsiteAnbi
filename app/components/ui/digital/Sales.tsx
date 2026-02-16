'use client';
import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Loader, Heart, ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import { useWishlist } from '../../../hooks/WishlistContext';

interface Category {
    _id?: string;
    name?: string;
}

interface Product {
    _id: string;
    name: string;
    slug: string;
    image?: string;
    originalPrice: number;
    sellingPrice: number;
    discount?: number;
    stock: number;
    category?: string | Category;
    sold?: number;
    rating?: number;
    ratingCount?: number;
    isDiscount?: boolean;
    isSale?: boolean;
}

type SortOption = 'newest' | 'price-low' | 'price-high' | 'discount';

function SalesPage() {
    const router = useRouter();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm] = useState('');
    const [sortBy] = useState<SortOption>('newest');
    const [selectedCategory] = useState('all');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [categories, setCategories] = useState<string[]>([]);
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

    // Countdown Timer
    const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number }>({ days: 0, hours: 0, minutes: 0, seconds: 0 });

    // Handler for navigating to product detail page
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

    const handleOpenProductDetail = (product: Product) => {
        const slug = createSlug(product.name);
        router.push(`/product/linh-kien/${slug}`);
    };

    // Fetch sale products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                // Sử dụng query parameter sale=true để chỉ lấy sản phẩm có isSale hoặc isDiscount = true
                const response = await fetch('/api/admin/products?sale=true');
                if (response.ok) {
                    const data = await response.json();
                    // Handle different response formats
                    let allProducts: Product[] = [];

                    if (Array.isArray(data)) {
                        allProducts = data;
                    } else if (data.products && Array.isArray(data.products)) {
                        allProducts = data.products;
                    } else if (data.data && Array.isArray(data.data)) {
                        allProducts = data.data;
                    } else {
                        console.error('Unexpected API response format:', data);
                        return;
                    }

                    // Lọc sản phẩm có isSale hoặc isDiscount
                    const saleProducts = allProducts.filter(p => p.isDiscount || p.isSale);
                    setProducts(saleProducts);

                    // Extract unique categories (handle both string and object format)
                    const categorySet = new Set<string>();
                    saleProducts.forEach(p => {
                        if (p.category) {
                            // Nếu category là object, lấy name hoặc _id, nếu là string thì dùng trực tiếp
                            let categoryName = '';
                            if (typeof p.category === 'string') {
                                categoryName = p.category;
                            } else if (typeof p.category === 'object') {
                                const cat = p.category as Category;
                                categoryName = cat.name || cat._id || '';
                            }
                            if (categoryName) {
                                categorySet.add(categoryName);
                            }
                        }
                    });
                    setCategories(Array.from(categorySet));
                }
            } catch (error) {
                console.error('Failed to fetch products:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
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

    // Countdown Timer Effect
    useEffect(() => {
        const calculateTimeLeft = () => {
            // Set sale end time to next 24:00
            const now = new Date();
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);

            const difference = tomorrow.getTime() - now.getTime();

            if (difference > 0) {
                setTimeLeft({
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60),
                });
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);
        return () => clearInterval(timer);
    }, []);

    // Filter and sort products
    const filteredProducts = products
        .filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
            let matchesCategory = selectedCategory === 'all';

            if (!matchesCategory && selectedCategory) {
                // Handle both string and object category format
                let pCategoryName = '';
                if (typeof p.category === 'string') {
                    pCategoryName = p.category;
                } else if (typeof p.category === 'object') {
                    const cat = p.category as Category;
                    pCategoryName = cat.name || cat._id || '';
                }
                matchesCategory = pCategoryName === selectedCategory;
            }

            return matchesSearch && matchesCategory;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'price-low':
                    return a.sellingPrice - b.sellingPrice;
                case 'price-high':
                    return b.sellingPrice - a.sellingPrice;
                case 'discount': {
                    const discountA = ((a.originalPrice - a.sellingPrice) / a.originalPrice) * 100;
                    const discountB = ((b.originalPrice - b.sellingPrice) / b.originalPrice) * 100;
                    return discountB - discountA;
                }
                default:
                    return 0;
            }
        });

    const calculateDiscount = (original: number, selling: number) => {
        return Math.round(((original - selling) / original) * 100);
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
                    message: `Đã thêm vào giỏ hàng! Giá: ${product.sellingPrice.toLocaleString('vi-VN')}₫`,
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

    return (
        <div className="w-full bg-gradient-to-br from-gray-50 to-gray-100 py-4 sm:py-6 md:py-8 px-3 sm:px-4 md:px-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6 sm:mb-8 md:mb-10">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent mb-3">
                            Sản phẩm giảm giá
                        </h1>

                        {/* Countdown Timer */}
                        <div className="flex flex-col items-end gap-2">
                            <span className="text-xs sm:text-sm font-bold text-red-600">Kết thúc sau:</span>
                            <div className="flex items-center justify-center gap-1 sm:gap-2">
                                {/* Hours */}
                                <div className="flex flex-col items-center gap-0.5">
                                    <div className="bg-orange-600 text-white font-bold text-xs sm:text-sm md:text-base px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg w-12 sm:w-14 text-center shadow-md">
                                        {String(timeLeft.hours).padStart(2, '0')}
                                    </div>
                                    <span className="text-[10px] sm:text-xs font-semibold text-gray-600">Giờ</span>
                                </div>

                                <div className="text-xs sm:text-sm md:text-base font-bold text-gray-400 mb-3 sm:mb-4">:</div>

                                {/* Minutes */}
                                <div className="flex flex-col items-center gap-0.5">
                                    <div className="bg-orange-600 text-white font-bold text-xs sm:text-sm md:text-base px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg w-12 sm:w-14 text-center shadow-md">
                                        {String(timeLeft.minutes).padStart(2, '0')}
                                    </div>
                                    <span className="text-[10px] sm:text-xs font-semibold text-gray-600">Phút</span>
                                </div>

                                <div className="text-xs sm:text-sm md:text-base font-bold text-gray-400 mb-3 sm:mb-4">:</div>

                                {/* Seconds */}
                                <div className="flex flex-col items-center gap-0.5">
                                    <div className="bg-orange-600 text-white font-bold text-xs sm:text-sm md:text-base px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg w-12 sm:w-14 text-center shadow-md">
                                        {String(timeLeft.seconds).padStart(2, '0')}
                                    </div>
                                    <span className="text-[10px] sm:text-xs font-semibold text-gray-600">Giây</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Loading State */}
                {loading ? (
                    <div className="flex items-center justify-center py-12 sm:py-16 md:py-20">
                        <Loader className="w-6 sm:w-7 md:w-8 h-6 sm:h-7 md:h-8 animate-spin text-red-500" />
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-12 sm:py-16 md:py-20 bg-white rounded-lg shadow-md">
                        <h3 className="text-lg sm:text-xl font-semibold text-gray-600 mb-2">
                            Không tìm thấy sản phẩm
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-500">Hãy thử lại với các tìm kiếm khác</p>
                    </div>
                ) : (
                    /* Horizontal Scroll Container */
                    <div className="relative px-3 sm:px-4 md:px-0">
                        {/* Left Arrow */}
                        <button
                            onClick={() => scrollToDirection('left')}
                            className="absolute left-2 sm:left-0 top-1/2 -translate-y-1/2 z-10 bg-white/20 backdrop-blur-sm rounded-full p-1.5 sm:p-2 md:p-2 shadow-lg hover:bg-white/40 transition-all flex items-center justify-center"
                        >
                            <ChevronLeft className="w-5 h-5 sm:w-5 sm:h-5 md:w-6 md:h-6 text-gray-700" />
                        </button>

                        <div
                            ref={scrollContainerRef}
                            onMouseDown={handleMouseDown}
                            onMouseLeave={handleMouseLeave}
                            onMouseUp={handleMouseUp}
                            onMouseMove={handleMouseMove}
                            className="flex overflow-x-auto gap-2 sm:gap-3 md:gap-4 pb-2 sm:pb-3 md:pb-4 scroll-smooth cursor-grab active:cursor-grabbing"
                            style={{ scrollBehavior: 'smooth' }}
                        >
                            {filteredProducts.map((product) => {
                                const discountPercent = calculateDiscount(
                                    product.originalPrice,
                                    product.sellingPrice
                                );

                                return (
                                    <div
                                        key={product._id}
                                        className="flex-shrink-0 w-40 sm:w-48 md:w-56 bg-white rounded-lg sm:rounded-xl md:rounded-2xl shadow-md hover:shadow-xl transition-shadow overflow-hidden cursor-pointer group"
                                        onClick={() => handleOpenProductDetail(product)}
                                    >
                                        {/* Image Container */}
                                        <div className="relative h-40 sm:h-48 md:h-56 bg-gradient-to-br from-orange-100 to-orange-50 overflow-hidden flex items-center justify-center group-hover:from-orange-200 group-hover:to-orange-100 transition-colors">
                                            {product.image ? (
                                                <Image
                                                    src={product.image}
                                                    alt={product.name}
                                                    width={200}
                                                    height={200}
                                                    className="object-contain w-28 sm:w-32 md:w-40 h-28 sm:h-32 md:h-40"
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center text-gray-400 text-xs sm:text-sm h-full">
                                                    Không có ảnh
                                                </div>
                                            )}

                                            {/* Discount Badge */}
                                            {discountPercent > 0 && (
                                                <div className="absolute top-2 sm:top-3 right-2 sm:right-4 z-20 animate-bounce">
                                                    <div className="bg-gradient-to-br from-red-600 via-red-500 to-red-700 text-white px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg font-bold shadow-lg border-2 border-red-300 transform -rotate-12">
                                                        <div className="text-[10px] sm:text-xs font-extrabold">GIẢM</div>
                                                        <div className="text-sm sm:text-base md:text-lg font-black">{discountPercent}%</div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Wishlist Button */}
                                            {/* Wishlist Button */}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleToggleFavorite(product._id);
                                                }}
                                                disabled={favoriteLoading === product._id}
                                                className={`
    absolute top-3 left-3 z-10
    flex items-center justify-center
    w-9 h-9 sm:w-10 sm:h-10 
    rounded-full transition-all duration-300 ease-out
    backdrop-blur-sm
    ${wishlist.includes(product._id)
                                                        ? 'bg-red-50 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] scale-110'
                                                        : 'bg-white/90 text-gray-400 hover:text-red-500 hover:bg-white shadow-md hover:shadow-lg active:scale-90'
                                                    }
    ${favoriteLoading === product._id ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}
  `}
                                            >
                                                {favoriteLoading === product._id ? (
                                                    <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                                                ) : (
                                                    <Heart
                                                        className={`
        w-5 h-5 transition-transform duration-300
        ${wishlist.includes(product._id)
                                                                ? 'fill-current scale-110'
                                                                : 'fill-transparent group-hover:scale-110'
                                                            }
      `}
                                                    />
                                                )}
                                            </button>
                                        </div>

                                        {/* Product Info */}
                                        <div className="p-2 sm:p-3 md:p-4">
                                            {/* Name */}
                                            <h3 className="font-semibold text-gray-800 mb-2 sm:mb-3 line-clamp-2 text-xs sm:text-sm md:text-sm h-7 sm:h-9">
                                                {product.name}
                                            </h3>

                                            {/* Rating */}
                                            <div className="flex items-center gap-1 sm:gap-2 mb-2 sm:mb-3">
                                                <div className="flex text-yellow-400 text-xs sm:text-sm">
                                                    {(() => {
                                                        const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                        const avgRounded = Math.round(stats.avg || product.rating || 0);
                                                        return (
                                                            <>
                                                                {[...Array(5)].map((_, i) => (
                                                                    <span key={i} className="text-xs sm:text-sm">
                                                                        {i < avgRounded ? '⭐' : '☆'}
                                                                    </span>
                                                                ))}
                                                            </>
                                                        );
                                                    })()}
                                                </div>
                                                <span className="text-xs text-gray-600">
                                                    {(() => {
                                                        const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                        return `${(stats.avg || product.rating || 0).toFixed(1)} (${stats.count})`;
                                                    })()}
                                                </span>
                                            </div>

                                            {/* Pricing */}
                                            <div className="flex items-center gap-1 sm:gap-2 mb-2 sm:mb-3 flex-wrap h-8">
                                                <span className="text-base sm:text-lg font-bold text-orange-600">
                                                    {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                </span>
                                                <span className="text-xs text-gray-500 line-through">
                                                    {product.originalPrice.toLocaleString('vi-VN')}₫
                                                </span>
                                                {/* <span className="text-xs font-bold text-red-600 bg-red-50 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">
                                                    -{discountPercent}%
                                                </span> */}
                                            </div>

                                            {/* Stock Status */}
                                            <div className="text-xs text-green-600 font-semibold mb-3 sm:mb-4 h-6 flex items-center">
                                                {product.stock > 0 ? (
                                                    <>Còn {product.stock} sản phẩm</>
                                                ) : (
                                                    <span className="text-red-600">Hết hàng</span>
                                                )}
                                            </div>

                                            {/* Add to Cart Button */}
                                            {/* <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleAddToCart(product);
                                                }}
                                                disabled={product.stock === 0 || addingToCart === product._id}
                                                className="w-full py-2 sm:py-2.5 md:py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 text-xs sm:text-sm"
                                            >
                                                {addingToCart === product._id ? (
                                                    <>
                                                        <Loader className="w-4 sm:w-5 h-4 sm:h-5 animate-spin" />
                                                        Đang thêm...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShoppingCart className="w-4 sm:w-5 h-4 sm:h-5" />
                                                        {product.stock > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
                                                    </>
                                                )}
                                            </button> */}
                                        </div>
                                    </div>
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
                )}
            </div>

            {/* Toast notifications */}
            {cartToast && (
                <div
                    className={`fixed top-4 sm:top-6 left-1/2 z-[9999] -translate-x-1/2 px-3 sm:px-4 py-2 rounded-lg shadow-lg text-white text-xs sm:text-sm font-semibold transition-all duration-300
                        ${cartToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 180, maxWidth: 'calc(100% - 2rem)', textAlign: 'center' }}
                >
                    {cartToast.message}
                </div>
            )}

            {favoriteToast && (
                <div
                    className={`fixed top-16 sm:top-20 left-1/2 z-[9999] -translate-x-1/2 px-3 sm:px-4 py-2 rounded-lg shadow-lg text-white text-xs sm:text-sm font-semibold transition-all duration-300
                        ${favoriteToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 180, maxWidth: 'calc(100% - 2rem)', textAlign: 'center' }}
                >
                    {favoriteToast.message}
                </div>
            )}
        </div>
    );
}

export default SalesPage;
