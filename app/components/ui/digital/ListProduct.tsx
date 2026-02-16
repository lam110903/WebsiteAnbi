"use client";
import React from 'react';
import { useRouter } from 'next/navigation';
import { useWishlist } from '../../../hooks/WishlistContext';
import Image from 'next/image';
import { Star, ShoppingCart, Heart, Loader } from 'lucide-react';
import BlogTech from './BlogTech';
import Guarantee from './Guarantee';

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

interface ProductGridProps {
    products: Product[];
    loading: boolean;
    addToCart: (product: Product) => void;
    openProductDetail: (product: Product) => void;
}

const ProductGrid: React.FC<ProductGridProps> = ({
    products,
    loading,
    openProductDetail
}) => {
    const router = useRouter();
    // Thanh tìm kiếm sản phẩm
    const [searchTerm, setSearchTerm] = React.useState('');
    const [sortType, setSortType] = React.useState<'all' | 'price-low' | 'price-high' | 'discount'>('all');

    const filteredProducts = React.useMemo(() => {
        let result = products.filter(p =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase())
        );

        // Áp dụng sắp xếp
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
        }

        return result;
    }, [products, searchTerm, sortType]);

    const [addingToCart, setAddingToCart] = React.useState<string | null>(null);
    const [cartToast, setCartToast] = React.useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Thêm sản phẩm vào giỏ hàng MongoDB qua API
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
                // Gửi đúng giá bán (sellingPrice) vào trường price để hiển thị đúng giá trong giỏ hàng
                body: JSON.stringify({ product: { ...product, price: product.sellingPrice, quantity: 1 } })
            });
            if (res.ok) {
                setCartToast({
                    message: `Đã thêm vào giỏ hàng! Giá: ${typeof product.sellingPrice === 'number' ? product.sellingPrice.toLocaleString('vi-VN') : '0'}₫`,
                    type: 'success'
                });
                // Trigger cart-updated event for Header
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
    const [categoryName, setCategoryName] = React.useState<string>("");
    const { wishlist, refreshWishlist } = useWishlist();
    const [favoriteLoading, setFavoriteLoading] = React.useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = React.useState<{ message: string; type: 'success' | 'error' } | null>(null);
    React.useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            setCategoryName(params.get("name") || "");
        }
    }, []);
    const [reviewStats, setReviewStats] = React.useState<Record<string, { count: number; avg: number }>>({});

    React.useEffect(() => {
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
    // Thêm/xóa sản phẩm vào mục yêu thích và cập nhật wishlist toàn cục

    // Thêm/xóa sản phẩm vào mục yêu thích và luôn đồng bộ lại với server (dùng context)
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

    return (
        <section className="max-w-screen-2xl mx-auto px-2 sm:px-4 md:px-6 lg:px-10 py-6 sm:py-8 md:py-10">
            {/* Thanh tìm kiếm và sắp xếp */}
            <div className="flex flex-col gap-4 mb-8">
                {/* Search Bar */}
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full">
                    <div className="relative w-full sm:flex-1">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            placeholder="Tìm sản phẩm..."
                            className="w-full pl-12 pr-4 py-2.5 sm:py-3 rounded-xl border border-gray-200 shadow focus:outline-none focus:ring-2 focus:ring-orange-400 text-base transition-all bg-white"
                            style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
                        />
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500">
                            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-search"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                        </span>
                    </div>
                </div>

                {/* Sorting Buttons */}
                <div className="flex flex-wrap gap-2 sm:gap-3">
                    <button
                        onClick={() => setSortType('all')}
                        className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border-2 ${sortType === 'all'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-md hover:bg-orange-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                            }`}
                    >
                        Tất cả sản phẩm
                    </button>
                    <button
                        onClick={() => setSortType('price-low')}
                        className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border-2 ${sortType === 'price-low'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-md hover:bg-orange-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                            }`}
                    >
                        Giá thấp → cao
                    </button>
                    <button
                        onClick={() => setSortType('price-high')}
                        className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border-2 ${sortType === 'price-high'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-md hover:bg-orange-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                            }`}
                    >
                        Giá cao → thấp
                    </button>
                    <button
                        onClick={() => setSortType('discount')}
                        className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg font-semibold text-sm transition-all duration-200 border-2 ${sortType === 'discount'
                            ? 'bg-orange-500 text-white border-orange-500 shadow-md hover:bg-orange-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                            }`}
                    >
                        🔥 Khuyến mãi HOT
                    </button>
                </div>
            </div>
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
            <div className="mb-8">
                <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
                    {categoryName ? `Danh mục: ${categoryName}` : 'Gợi ý cho bạn'}
                </h2>
                <p className="text-gray-500 font-medium">
                    Tổng {filteredProducts.length} sản phẩm
                </p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader className="w-10 h-10 text-orange-500 animate-spin" />
                </div>
            ) : filteredProducts.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                    <p className="text-lg">Không có sản phẩm phù hợp</p>
                </div>
            ) : (
                <>
                    {cartToast && (
                        <div
                            className={`fixed top-6 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-sm font-semibold transition-all duration-300
                                ${cartToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                            style={{ minWidth: 200, textAlign: 'center' }}
                        >
                            {cartToast.message}
                        </div>
                    )}
                    <div
                        className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
                    >
                        {filteredProducts.map((product) => (
                            <div
                                key={product._id}
                                className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer min-h-[340px] sm:min-h-[360px] md:min-h-[380px]"
                            >
                                {/* Hình ảnh */}
                                <div
                                    className="relative overflow-hidden bg-gray-100 h-36 sm:h-44 md:h-48"
                                    onClick={() => openProductDetail(product)}
                                >
                                    <Image
                                        src={product.image}
                                        alt={product.name}
                                        width={300}
                                        height={192}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                    />
                                    {product.isSale && (
                                        <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">
                                            🔥 Sale
                                        </div>
                                    )}
                                    {product.isDiscount && (
                                        <div className="absolute top-3 left-3 bg-orange-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">
                                            Khuyến mãi
                                        </div>
                                    )}
                                    {/* Stock Badge */}
                                    {product.stock === 0 && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                            <span className="text-orange-600 font-bold text-lg drop-shadow-lg">Hết hàng</span>
                                        </div>
                                    )}
                                </div>

                                {/* Nội dung */}
                                <div className="p-3 sm:p-4 flex flex-col flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3
                                            onClick={() => openProductDetail(product)}
                                            className="font-bold text-gray-800 text-sm md:text-base line-clamp-2 min-h-[2.5rem] md:min-h-[3rem] group-hover:text-orange-500 transition-colors flex-grow"
                                        >
                                            {product.name}
                                        </h3>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggleFavorite(product._id);
                                            }}
                                            className={`ml-auto bg-white/90 backdrop-blur-sm p-1 sm:p-1.5 rounded-full shadow-md transition-all
                                            ${wishlist.includes(product._id)
                                                    ? 'ring-2 ring-red-400 bg-red-50 scale-110'
                                                    : 'hover:bg-red-50 hover:scale-110'}
                                        `}
                                            disabled={favoriteLoading === product._id}
                                            aria-label={wishlist.includes(product._id) ? 'Đã thêm vào yêu thích' : 'Thêm vào yêu thích'}
                                        >
                                            <Heart className={`w-3 h-3 sm:w-3.5 sm:h-3.5 transition-all duration-200
                                            ${wishlist.includes(product._id)
                                                    ? 'text-red-500 fill-red-500 drop-shadow-[0_0_2px_rgba(239,68,68,0.5)] scale-110'
                                                    : 'text-gray-400 group-hover:text-red-500'}
                                        `} />
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-1 mt-2">
                                        {(() => {
                                            const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                            const avgRounded = Math.round(stats.avg || product.rating || 0);
                                            return (
                                                <>
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`w-4 h-4 ${i < avgRounded ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                                        />
                                                    ))}
                                                    <span className="text-xs text-gray-500 ml-1">{(stats.avg || product.rating || 0).toFixed(1)}</span>
                                                    <span className="text-xs text-gray-400 ml-1">({stats.count})</span>
                                                </>
                                            );
                                        })()}
                                    </div>

                                    <div className="mt-3 space-y-2 flex-1 flex flex-col justify-end">
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg font-bold text-orange-500">
                                                {product.sellingPrice.toLocaleString('vi-VN')}₫
                                            </span>
                                            {product.originalPrice > product.sellingPrice && (
                                                <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">
                                                    -{Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)}%
                                                </span>
                                            )}
                                        </div>
                                        <p className={`text-xs ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Hết hàng'}
                                        </p>
                                    </div>

                                    {/* Add to Cart Button */}
                                    {/* <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleAddToCart(product);
                                        }}
                                        disabled={product.stock <= 0 || addingToCart === product._id}
                                        className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white font-bold py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 text-[10px] sm:text-xs"
                                    >
                                        {addingToCart === product._id ? (
                                            <>
                                                <Loader className="w-3.5 h-3.5 animate-spin" />
                                                <span>Đang thêm...</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShoppingCart className="w-3.5 h-3.5" />
                                                <span>{product.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</span>
                                            </>
                                        )}
                                    </button> */}
                                </div>
                            </div>
                        ))}
                    </div>
                    {filteredProducts.length >= 10 && (
                        <div className="flex justify-center mt-8">
                            <button
                                onClick={() => router.push(`/product/linh-kien?view=all${categoryName ? `&name=${categoryName}` : ''}`)}
                                className="px-8 py-3 bg-white border-2 border-orange-500 text-orange-500 font-bold rounded-lg hover:bg-orange-50 transition-all duration-300 transform hover:scale-105 active:scale-95"
                            >
                                Xem tất cả &gt;
                            </button>
                        </div>
                    )}
                </>
            )}
            <BlogTech />
            <Guarantee />
        </section>
    );
};

export default ProductGrid;