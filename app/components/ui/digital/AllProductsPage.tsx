'use client';
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Loader, ShoppingCart, Heart, Star, Search, Filter, X, ChevronRight, Home } from 'lucide-react';
import { useWishlist } from '@/app/hooks/WishlistContext';

// CSS for range sliders
const rangeSliderStyles = `
  input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    cursor: pointer;
  }

  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: linear-gradient(135deg, #f97316, #fb923c);
    cursor: pointer;
    border: 3px solid white;
    box-shadow: 0 2px 8px rgba(249, 115, 22, 0.4);
    transition: all 0.2s ease;
  }

  input[type="range"]::-webkit-slider-thumb:hover {
    transform: scale(1.2);
    box-shadow: 0 4px 12px rgba(249, 115, 22, 0.6);
  }

  input[type="range"]::-webkit-slider-thumb:active {
    transform: scale(1.1);
  }

  input[type="range"]::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: linear-gradient(135deg, #f97316, #fb923c);
    cursor: pointer;
    border: 3px solid white;
    box-shadow: 0 2px 8px rgba(249, 115, 22, 0.4);
    transition: all 0.2s ease;
  }

  input[type="range"]::-moz-range-thumb:hover {
    transform: scale(1.2);
    box-shadow: 0 4px 12px rgba(249, 115, 22, 0.6);
  }

  input[type="range"]::-moz-range-track {
    background: transparent;
    border: none;
  }
`;

interface Product {
    _id: string;
    name: string;
    slug: string;
    image: string;
    sellingPrice: number;
    originalPrice: number;
    rating: number;
    stock: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
}

function AllProductsPage() {
    const searchParams = useSearchParams();
    const categoryName = searchParams?.get('name') || '';

    const [products, setProducts] = useState<Product[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortType, setSortType] = useState<'all' | 'price-low' | 'price-high' | 'discount' | 'rating'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [minPrice, setMinPrice] = useState(0);
    const [maxPrice, setMaxPrice] = useState(100000000);
    const [showFilters, setShowFilters] = useState(false);
    const itemsPerPage = 20;

    // Wishlist
    const { wishlist, refreshWishlist } = useWishlist();
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Cart
    const [addingToCart, setAddingToCart] = useState<string | null>(null);
    const [cartToast, setCartToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Review stats
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});

    // Fetch all products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/admin/products');
                const data = await res.json();

                let allProducts: Product[] = [];
                if (Array.isArray(data)) {
                    allProducts = data;
                } else if (data.products && Array.isArray(data.products)) {
                    allProducts = data.products;
                } else if (data.data && Array.isArray(data.data)) {
                    allProducts = data.data;
                }

                setProducts(allProducts);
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

    // Filter and sort products
    useEffect(() => {
        let result = products.filter(p =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
            p.sellingPrice >= minPrice &&
            p.sellingPrice <= maxPrice
        );

        if (sortType === 'price-low') {
            result = result.sort((a, b) => a.sellingPrice - b.sellingPrice);
        } else if (sortType === 'price-high') {
            result = result.sort((a, b) => b.sellingPrice - a.sellingPrice);
        } else if (sortType === 'discount') {
            result = result.filter(p => p.isDiscount || p.isSale)
                .sort((a, b) => {
                    const discountA = Math.round(((a.originalPrice - a.sellingPrice) / a.originalPrice) * 100) || 0;
                    const discountB = Math.round(((b.originalPrice - b.sellingPrice) / b.originalPrice) * 100) || 0;
                    return discountB - discountA;
                });
        } else if (sortType === 'rating') {
            result = result.sort((a, b) => {
                const statsA = reviewStats[a._id] || reviewStats[a.name] || { avg: a.rating || 0 };
                const statsB = reviewStats[b._id] || reviewStats[b.name] || { avg: b.rating || 0 };
                return (statsB.avg || 0) - (statsA.avg || 0);
            });
        }

        setFilteredProducts(result);
        setCurrentPage(1);
    }, [products, searchTerm, sortType, reviewStats, minPrice, maxPrice]);

    // Add to Cart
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

    // Toggle Favorite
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

    // Pagination
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
                <div className="text-center">
                    <Loader className="w-12 h-12 animate-spin text-orange-500 mx-auto mb-4" />
                    <p className="text-gray-600 font-medium">Đang tải sản phẩm...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
            <style>{rangeSliderStyles}</style>
            {/* Breadcrumb Navigation */}
            <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <nav className="flex items-center h-16 space-x-1">
                        {/* Home Link */}
                        <Link
                            href="/"
                            className="flex items-center gap-2 text-gray-600 hover:text-orange-600 transition-colors group"
                        >
                            <Home className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium hidden sm:inline">Trang chủ</span>
                        </Link>

                        <ChevronRight className="w-4 h-4 text-gray-300" />

                        {/* Products Link */}
                        <Link
                            href="/product/linh-kien"
                            className="text-gray-600 hover:text-orange-600 transition-colors font-medium text-sm"
                        >
                            Linh kiện
                        </Link>
                        <ChevronRight className="w-4 h-4 text-gray-300" />
                        <div>
                            <span className="text-gray-900 font-semibold text-sm line-clamp-1">Gợi ý sản phẩm </span>
                        </div>
                        {/* Current Category */}
                        {categoryName && (
                            <>
                                <ChevronRight className="w-4 h-4 text-gray-300" />
                                <span className="text-gray-900 font-semibold text-sm line-clamp-1">
                                    {categoryName}
                                </span>
                            </>
                        )}
                    </nav>
                </div>
            </div>

            {/*    
            <div className="bg-gradient-to-r from-orange-500 via-orange-400 to-red-500 text-white py-12 sm:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h1 className="text-4xl md:text-5xl font-bold mb-3 drop-shadow-lg">
                        {categoryName ? `Danh mục: ${categoryName}` : '🛍️ Tất cả sản phẩm'}
                    </h1>
                    <p className="text-orange-100 text-lg flex items-center gap-2">
                        <span className="inline-block w-1 h-1 bg-white rounded-full"></span>
                        Tổng {filteredProducts.length} sản phẩm
                    </p>
                </div>
            </div> */}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Search Bar */}
                <div className="sticky top-16 z-40 bg-gradient-to-br from-gray-50 via-white to-gray-50 py-4 mb-8 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 border-b border-gray-100 shadow-sm">
                    <div className="max-w-7xl mx-auto">
                        <div className="relative group">
                            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-orange-400 w-5 h-5 group-focus-within:text-orange-600 transition-colors" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Tìm kiếm sản phẩm... (Ví dụ: Bàn phím, Chuột)"
                                className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-transparent bg-white shadow-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all hover:shadow-xl"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Sidebar Filters */}
                    <div className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden lg:block'}`}>
                        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 sticky top-20">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                    <Filter className="w-5 h-5 text-orange-500" />
                                    Bộ lọc
                                </h2>
                                <button
                                    onClick={() => setShowFilters(false)}
                                    className="lg:hidden text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Price Range Filter */}
                            <div className="mb-8 pb-8 border-b border-gray-200">

                                <div className="space-y-4">
                                    {/* Price Inputs */}
                                    <div className="grid grid-cols-2 gap-3 mb-4">
                                        {/* Min Price Input */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">
                                                Tối thiểu
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={minPrice}
                                                    onChange={e => setMinPrice(Math.max(0, Math.min(Number(e.target.value), maxPrice)))}
                                                    className="w-full px-3 py-2.5 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:outline-none bg-white text-gray-900 font-semibold text-sm transition-all"
                                                    placeholder="0"
                                                />
                                                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs font-medium">₫</span>
                                            </div>
                                        </div>

                                        {/* Max Price Input */}
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wider">
                                                Tối đa
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={maxPrice}
                                                    onChange={e => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                                                    className="w-full px-3 py-2.5 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:outline-none bg-white text-gray-900 font-semibold text-sm transition-all"
                                                    placeholder="100,000,000"
                                                />
                                                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs font-medium">₫</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Range Slider */}
                                    <div className="relative pt-6 pb-2">
                                        {/* Track Background - shows full range */}
                                        <div className="relative w-full h-2 rounded-lg bg-gray-200 pointer-events-none mb-3">
                                            {/* Active Track - shows selected range */}
                                            <div
                                                className="absolute h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-lg transition-all"
                                                style={{
                                                    left: `${(minPrice / 100000000) * 100}%`,
                                                    right: `${100 - (maxPrice / 100000000) * 100}%`
                                                }}
                                            ></div>
                                        </div>

                                        {/* Sliders Container */}
                                        <div className="relative h-6">
                                            {/* Min Range Slider */}
                                            <input
                                                type="range"
                                                min="0"
                                                max="100000000"
                                                value={minPrice}
                                                onChange={e => setMinPrice(Math.max(0, Math.min(Number(e.target.value), maxPrice)))}
                                                className="absolute w-full h-2 rounded-lg appearance-none bg-transparent cursor-pointer pointer-events-auto z-10"
                                            />

                                            {/* Max Range Slider */}
                                            <input
                                                type="range"
                                                min="0"
                                                max="100000000"
                                                value={maxPrice}
                                                onChange={e => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                                                className="absolute w-full h-2 rounded-lg appearance-none bg-transparent cursor-pointer pointer-events-auto z-11"
                                            />
                                        </div>
                                    </div>

                                    {(minPrice > 0 || maxPrice < 100000000) && (
                                        <button
                                            onClick={() => {
                                                setMinPrice(0);
                                                setMaxPrice(100000000);
                                            }}
                                            className="w-full px-4 py-2.5 text-sm font-semibold text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 border border-orange-200 transition-all mt-4 transform hover:scale-105 active:scale-95"
                                        >
                                            ↺ Xóa bộ lọc giá
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Sort Options */}
                            <div>
                                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                                    Sắp xếp
                                </h3>
                                <div className="space-y-2">
                                    {[
                                        { id: 'all' as const, label: 'Tất cả sản phẩm', icon: '📋' },
                                        { id: 'price-low' as const, label: 'Giá thấp → cao', icon: '⬆️' },
                                        { id: 'price-high' as const, label: 'Giá cao → thấp', icon: '⬇️' },
                                        { id: 'rating' as const, label: '⭐ Đánh giá cao', icon: '⭐' },
                                        { id: 'discount' as const, label: '🔥 Khuyến mãi', icon: '🔥' },
                                    ].map(option => (
                                        <button
                                            key={option.id}
                                            onClick={() => setSortType(option.id)}
                                            className={`w-full text-left px-4 py-2.5 rounded-lg font-medium text-sm transition-all ${sortType === option.id
                                                ? 'bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-md'
                                                : 'text-gray-700 hover:bg-gray-100 border border-transparent hover:border-orange-200'
                                                }`}
                                        >
                                            {option.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Products Section */}
                    <div className="lg:col-span-4">
                        {/* Top Bar */}
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-gray-900">
                                {filteredProducts.length} sản phẩm
                            </h2>
                            <button
                                onClick={() => setShowFilters(true)}
                                className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-all"
                            >
                                <Filter className="w-4 h-4" />
                                Bộ lọc
                            </button>
                        </div>

                        {/* Products Grid */}
                        {filteredProducts.length === 0 ? (
                            <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-300">
                                <p className="text-gray-500 text-lg font-medium">😢 Không tìm thấy sản phẩm phù hợp</p>
                                <p className="text-gray-400 text-sm mt-2">Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {paginatedProducts.map((product) => (
                                        <Link href={`/product/linh-kien/${product.slug}`} key={product._id}>
                                            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col group hover:border-orange-200 cursor-pointer h-full">
                                                {/* Image Container */}
                                                <div className="relative w-full aspect-square bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                                                    <Image
                                                        src={product.image}
                                                        alt={product.name}
                                                        fill
                                                        className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 ${product.stock === 0 ? 'opacity-40' : ''}`}
                                                    />

                                                    {/* Badges */}
                                                    <div className="absolute top-3 left-3 right-3 flex gap-2">
                                                        {product.isSale && (
                                                            <div className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg">
                                                                🔥 Sale
                                                            </div>
                                                        )}
                                                        {product.isDiscount && !product.isSale && (
                                                            <div className="bg-orange-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg">
                                                                -{Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)}%
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Wishlist Button */}
                                                    <button
                                                        onClick={() => handleToggleFavorite(product._id)}
                                                        disabled={favoriteLoading === product._id}
                                                        className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm hover:bg-red-50 p-2.5 rounded-full shadow-md transition-all hover:scale-110 active:scale-95"
                                                    >
                                                        <Heart
                                                            className={`w-5 h-5 transition-all ${wishlist.includes(product._id)
                                                                ? 'fill-red-500 text-red-500'
                                                                : 'text-gray-400 group-hover:text-red-500'
                                                                }`}
                                                        />
                                                    </button>

                                                    {/* Stock Badge */}
                                                    {product.stock === 0 && (
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className="text-orange-600 font-bold text-lg drop-shadow-lg">Hết hàng</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Content */}
                                                <div className="p-3 sm:p-4 flex flex-col flex-1">
                                                    {/* Name */}
                                                    <h3 className="font-semibold text-gray-900 text-xs sm:text-sm line-clamp-2 h-10 mb-2 group-hover:text-orange-600 transition-colors">
                                                        {product.name}
                                                    </h3>

                                                    {/* Rating */}
                                                    <div className="flex items-center gap-1 mb-3 text-xs">
                                                        {(() => {
                                                            const stats = reviewStats[product._id] || reviewStats[product.name] || { avg: product.rating || 0, count: 0 };
                                                            const avgRounded = Math.round(stats.avg || product.rating || 0);
                                                            return (
                                                                <>
                                                                    <div className="flex gap-0.5">
                                                                        {[...Array(5)].map((_, i) => (
                                                                            <Star
                                                                                key={i}
                                                                                className={`w-3 h-3 ${i < avgRounded ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
                                                                            />
                                                                        ))}
                                                                    </div>
                                                                    <span className="text-gray-500 ml-auto text-xs">({stats.count})</span>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>

                                                    {/* Price */}
                                                    <div className="mb-2 flex items-center gap-2">
                                                        <span className="text-sm sm:text-base font-bold text-orange-600">
                                                            {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                        </span>
                                                        {product.originalPrice > product.sellingPrice && (
                                                            <span className="text-xs text-gray-400 line-through">
                                                                {product.originalPrice.toLocaleString('vi-VN')}₫
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Stock Info */}
                                                    <p className={`text-xs font-medium mb-3 ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {product.stock > 0 ? `✓ Còn ${product.stock} sản phẩm` : '✗ Hết hàng'}
                                                    </p>

                                                    {/* Add to Cart Button */}
                                                    {/* <button
                                                        onClick={() => handleAddToCart(product)}
                                                        disabled={product.stock === 0 || addingToCart === product._id}
                                                        className="w-full bg-gradient-to-r from-orange-500 to-orange-400 hover:from-orange-600 hover:to-orange-500 disabled:from-gray-300 disabled:to-gray-300 text-white font-semibold py-2 px-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg active:scale-95 disabled:cursor-not-allowed"
                                                    >
                                                        {addingToCart === product._id ? (
                                                            <>
                                                                <Loader className="w-3.5 h-3.5 animate-spin" />
                                                                Thêm...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShoppingCart className="w-3.5 h-3.5" />
                                                                <span className="hidden sm:inline">Giỏ hàng</span>
                                                                <span className="sm:hidden">Mua</span>
                                                            </>
                                                        )}
                                                    </button> */}
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="mt-10 flex items-center justify-center gap-2 flex-wrap">
                                        <button
                                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                            disabled={currentPage === 1}
                                            className="px-4 py-2.5 rounded-lg border-2 border-orange-200 text-orange-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-orange-50 transition-all"
                                        >
                                            ← Trước
                                        </button>

                                        {/* Page Numbers */}
                                        {totalPages <= 7 ? (
                                            [...Array(totalPages)].map((_, i) => (
                                                <button
                                                    key={i + 1}
                                                    onClick={() => setCurrentPage(i + 1)}
                                                    className={`px-3 py-2.5 rounded-lg font-medium transition-all ${currentPage === i + 1
                                                        ? 'bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg'
                                                        : 'border-2 border-gray-200 text-gray-700 hover:border-orange-200 hover:bg-orange-50'
                                                        }`}
                                                >
                                                    {i + 1}
                                                </button>
                                            ))
                                        ) : (
                                            <>
                                                {currentPage > 3 && (
                                                    <>
                                                        <button
                                                            onClick={() => setCurrentPage(1)}
                                                            className="px-3 py-2.5 rounded-lg border-2 border-gray-200 text-gray-700 font-medium hover:border-orange-200 hover:bg-orange-50 transition-all"
                                                        >
                                                            1
                                                        </button>
                                                        <span className="text-gray-400">...</span>
                                                    </>
                                                )}

                                                {[...Array(3)].map((_, i) => {
                                                    const pageNum = Math.max(1, Math.min(currentPage - 1 + i, totalPages - 2)) + (i > 0 ? i : 0);
                                                    if (pageNum >= 1 && pageNum <= totalPages) {
                                                        return (
                                                            <button
                                                                key={pageNum}
                                                                onClick={() => setCurrentPage(pageNum)}
                                                                className={`px-3 py-2.5 rounded-lg font-medium transition-all ${currentPage === pageNum
                                                                    ? 'bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-lg'
                                                                    : 'border-2 border-gray-200 text-gray-700 hover:border-orange-200 hover:bg-orange-50'
                                                                    }`}
                                                            >
                                                                {pageNum}
                                                            </button>
                                                        );
                                                    }
                                                    return null;
                                                })}

                                                {currentPage < totalPages - 2 && (
                                                    <>
                                                        <span className="text-gray-400">...</span>
                                                        <button
                                                            onClick={() => setCurrentPage(totalPages)}
                                                            className="px-3 py-2.5 rounded-lg border-2 border-gray-200 text-gray-700 font-medium hover:border-orange-200 hover:bg-orange-50 transition-all"
                                                        >
                                                            {totalPages}
                                                        </button>
                                                    </>
                                                )}
                                            </>
                                        )}

                                        <button
                                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-4 py-2.5 rounded-lg border-2 border-orange-200 text-orange-600 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-orange-50 transition-all"
                                        >
                                            Sau →
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Toasts */}
            {cartToast && (
                <div
                    className={`fixed top-4 left-1/2 z-[9999] -translate-x-1/2 px-6 py-3 rounded-full shadow-lg text-white font-semibold transition-all duration-300 flex items-center gap-2
                        ${cartToast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-400' : 'bg-gradient-to-r from-red-500 to-red-400'}`}
                >
                    {cartToast.type === 'success' ? '✓' : '✗'}
                    {cartToast.message}
                </div>
            )}

            {favoriteToast && (
                <div
                    className={`fixed top-16 left-1/2 z-[9999] -translate-x-1/2 px-6 py-3 rounded-full shadow-lg text-white font-semibold transition-all duration-300 flex items-center gap-2
                        ${favoriteToast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-400' : 'bg-gradient-to-r from-red-500 to-red-400'}`}
                >
                    {favoriteToast.type === 'success' ? '❤️' : '!'}
                    {favoriteToast.message}
                </div>
            )}
        </div>
    );
}

export default AllProductsPage;
