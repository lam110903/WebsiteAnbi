"use client";
import React, { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Header from "@/app/components/layout/Header";
import Footer from "@/app/components/layout/Footer";
import ListProduct from "@/app/components/ui/digital/ListProduct";
import { Loader, Search, SlidersHorizontal, ChevronRight, LayoutGrid, X, ShoppingCart, ChevronDown, Filter, Heart } from "lucide-react";
import { useWishlist } from "@/app/hooks/WishlistContext";

// --- Interfaces giữ nguyên ---
interface ICategory { _id: string; name: string; image?: string; }
interface IProduct {
    _id: string; name: string; slug: string; image: string;
    originalPrice: number; sellingPrice: number; rating: number;
    isFeatured: boolean; isSale: boolean; isDiscount: boolean;
    stock: number; description?: string;
    category?: string | { _id: string };
    manufacturer?: string | { name: string };
}

export default function CategoriesPage() {

    const { wishlist, refreshWishlist } = useWishlist();
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    // State cho nút thêm vào giỏ hàng
    const [addingToCart, setAddingToCart] = useState<string | null>(null);

    // Thêm/xóa sản phẩm vào mục yêu thích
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
    const router = useRouter();
    const searchParams = useSearchParams();

    const [categories, setCategories] = useState<ICategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<ICategory | null>(null);
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(false);

    // Filters state
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedManufacturer, setSelectedManufacturer] = useState<string>("All");
    const [priceRange, setPriceRange] = useState<string>("All");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Sort state
    const [sortBy, setSortBy] = useState<'newest' | 'low-high' | 'high-low'>('newest');

    // Fetch Categories
    useEffect(() => {
        const fetchCategories = async () => {
            setLoading(true);
            try {
                const res = await fetch("/api/admin/categories");
                const data = await res.json();
                setCategories(Array.isArray(data) ? data : data.data || []);
            } catch { setCategories([]); }
            finally { setLoading(false); }
        };
        fetchCategories();
    }, []);

    // Sync selected Category from URL
    useEffect(() => {
        if (!categories.length) return;
        const catName = searchParams?.get("name") || categories[0].name;
        const cat = categories.find((c) => c.name === catName) || categories[0];
        setSelectedCategory(cat);
    }, [categories, searchParams]);

    // Fetch Products based on Category
    useEffect(() => {
        if (!selectedCategory) return;
        const fetchProducts = async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/admin/products?categoryName=${encodeURIComponent(selectedCategory.name)}`);
                const data = await res.json();
                const allProducts: IProduct[] = Array.isArray(data) ? data : data.data || [];
                const filteredByCat = allProducts.filter((p) => {
                    if (!p.category) return false;
                    let catName: string = "";
                    if (typeof p.category === 'string') {
                        catName = p.category;
                    } else if (typeof p.category === 'object' && 'name' in p.category) {
                        catName = (p.category as { name: string }).name;
                    }
                    return catName === selectedCategory?.name;
                });
                setProducts(filteredByCat);
            } catch { setProducts([]); }
            finally { setLoading(false); }
        };
        fetchProducts();
    }, [selectedCategory]);

    const manufacturers = useMemo(() => {
        const unique = Array.from(new Set(products.map(p =>
            typeof p.manufacturer === 'string' ? p.manufacturer : p.manufacturer?.name
        ).filter(Boolean)));
        return ["All", ...unique as string[]];
    }, [products]);

    const filteredProducts = useMemo(() => {
        let filtered = products.filter((product) => {
            const matchesName = product.name.toLowerCase().includes(searchTerm.toLowerCase());
            const productBrand = typeof product.manufacturer === 'string'
                ? product.manufacturer
                : product.manufacturer?.name || '';
            const matchesBrand = selectedManufacturer === "All" || productBrand === selectedManufacturer;
            let matchesPrice = true;
            if (priceRange === "under5m") matchesPrice = product.sellingPrice < 5000000;
            else if (priceRange === "5m-15m") matchesPrice = product.sellingPrice >= 5000000 && product.sellingPrice <= 15000000;
            else if (priceRange === "above15m") matchesPrice = product.sellingPrice > 15000000;
            return matchesName && matchesBrand && matchesPrice;
        });
        // Sort logic
        if (sortBy === 'low-high') {
            filtered = [...filtered].sort((a, b) => a.sellingPrice - b.sellingPrice);
        } else if (sortBy === 'high-low') {
            filtered = [...filtered].sort((a, b) => b.sellingPrice - a.sellingPrice);
        } // 'newest' giữ nguyên thứ tự
        return filtered;
    }, [products, searchTerm, selectedManufacturer, priceRange]);

    const [categoryName, setCategoryName] = React.useState<string>("");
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
            } catch (e) {
                // ignore
            }
        })();
        return () => { mounted = false; };
    }, []);

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
            <Header />

            {/* Banner / Breadcrumb Area */}
            <div className="bg-white border-b border-gray-100">
                <div className="max-w-screen-2xl mx-auto px-4 sm:px-10 py-8">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                        <button
                            onClick={() => router.push('/product/linh-kien')}
                            className="hover:text-orange-500 transition-colors cursor-pointer"
                        >
                            Linh Kiện /
                        </button>
                        <span className="text-orange-500 font-medium">{categoryName}</span>
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                        {categoryName || "Đang tải..."}
                    </h1>
                </div>
            </div>

            <main className="flex-grow max-w-screen-2xl mx-auto w-full px-4 sm:px-10 py-8">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Toggle sidebar button for mobile */}
                    <div className="block lg:hidden mb-4">
                        <button
                            className="px-4 py-2 bg-orange-500 text-white rounded-lg font-bold shadow hover:bg-orange-600 transition-all"
                            onClick={() => setSidebarOpen((open) => !open)}
                        >
                            {sidebarOpen ? "Ẩn bộ lọc & danh mục" : "Hiện bộ lọc & danh mục"}
                        </button>
                    </div>

                    {/* LEFT SIDEBAR: Categories & Filters */}
                    <aside className={`w-full lg:w-72 flex-shrink-0 space-y-8 ${sidebarOpen ? "block" : "hidden"} lg:block`}>
                        {/* Category List */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                <LayoutGrid size={18} className="text-orange-500" /> Danh mục
                            </h3>
                            <div className="space-y-1">
                                {categories.map((cat) => (
                                    <button
                                        key={cat._id}
                                        onClick={() => router.push(`/categories/?name=${encodeURIComponent(cat.name)}`)}
                                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 ${selectedCategory?.name === cat.name ? "bg-orange-50 text-orange-600 font-semibold" : "text-gray-600 hover:bg-gray-50"}`}
                                    >
                                        <span className="truncate">{cat.name}</span>
                                        {selectedCategory?.name === cat.name && <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Filter Section */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <SlidersHorizontal size={18} className="text-orange-500" /> Bộ lọc
                                </h3>
                                {(searchTerm || selectedManufacturer !== "All" || priceRange !== "All") && (
                                    <button onClick={() => { setSearchTerm(""); setSelectedManufacturer("All"); setPriceRange("All") }} className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1">
                                        Làm mới <X size={12} />
                                    </button>
                                )}
                            </div>

                            <div className="space-y-6">
                                {/* Price Range */}
                                <div>
                                    <label className="text-sm font-semibold text-gray-700 block mb-2">Khoảng giá</label>
                                    <div className="space-y-2">
                                        {[
                                            { id: "All", label: "Tất cả mức giá" },
                                            { id: "under5m", label: "Dưới 5 triệu" },
                                            { id: "5m-15m", label: "5 - 15 triệu" },
                                            { id: "above15m", label: "Trên 15 triệu" }
                                        ].map((range) => (
                                            <label key={range.id} className="flex items-center gap-3 cursor-pointer group">
                                                <input
                                                    type="radio"
                                                    name="price"
                                                    checked={priceRange === range.id}
                                                    onChange={() => setPriceRange(range.id)}
                                                    className="w-4 h-4 text-orange-500 border-gray-300 focus:ring-orange-500 cursor-pointer"
                                                />
                                                <span className={`text-sm transition-colors ${priceRange === range.id ? "text-orange-600 font-medium" : "text-gray-500 group-hover:text-gray-800"}`}>
                                                    {range.label}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* RIGHT CONTENT: Product List */}
                    <div className="flex-grow">
                        {/* Stats & Sort Header */}
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

                                {/* Left: Stats */}
                                <div className="flex items-center gap-2">
                                    <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                                    <p className="text-gray-600 text-sm">
                                        Tìm thấy <span className="font-bold text-gray-900">{filteredProducts.length}</span> sản phẩm
                                    </p>
                                </div>

                                {/* Right: Filters & Search */}
                                <div className="flex flex-col sm:flex-row items-center gap-3">

                                    {/* Search Input */}
                                    <div className="relative w-full sm:w-64 group">
                                        <Search
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-500 transition-colors"
                                            size={18}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Tìm sản phẩm..."
                                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm transition-all outline-none"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>

                                    {/* Brand Selector */}
                                    <div className="relative w-full sm:w-48">
                                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                        <select
                                            aria-label="Lọc theo thương hiệu"
                                            className="w-full pl-10 pr-8 py-2 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-orange-500 text-sm cursor-pointer appearance-none outline-none transition-all"
                                            value={selectedManufacturer}
                                            onChange={(e) => setSelectedManufacturer(e.target.value)}
                                        >
                                            {manufacturers.map(brand => (
                                                <option key={brand} value={brand}>
                                                    {brand === "All" ? "Tất cả thương hiệu" : brand}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                                    </div>

                                </div>
                            </div>
                        </div>

                        {/* Product List Render */}
                        <div className="min-h-[400px]">
                            {loading ? (
                                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-8 px-2 md:px-0">
                                    {[1, 2, 3, 4, 5, 6].map((n) => (
                                        <div key={n} className="h-80 bg-gray-200 rounded-2xl animate-pulse" />
                                    ))}
                                </div>
                            ) : filteredProducts.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 px-1 md:px-0">
                                    {filteredProducts.map(product => (
                                        <div
                                            key={product._id}
                                            className="bg-white rounded-2xl shadow-md border border-gray-100 flex flex-col overflow-hidden cursor-pointer hover:shadow-lg transition-shadow duration-200"
                                            onClick={() => router.push(`/product/linh-kien/${product.slug || product._id}`)}
                                        >
                                            <div className="relative h-48 bg-gray-100 flex items-center justify-center">
                                                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                                                {/* {product.isSale && (
                                                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">🔥 Sale</div>
                                                )}
                                                {product.isDiscount && (
                                                    <div className="absolute top-3 left-3 bg-orange-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">Khuyến mãi</div>
                                                )} */}
                                            </div>
                                            <div className="p-4 flex flex-col flex-grow">
                                                <div className="flex items-start justify-between gap-2 mb-2">
                                                    <h3 className="font-bold text-gray-800 text-sm md:text-base line-clamp-2 min-h-[2.5rem] md:min-h-[3rem]">
                                                        {product.name}
                                                    </h3>
                                                    <button
                                                        onClick={e => {
                                                            e.stopPropagation();
                                                            handleToggleFavorite(product._id);
                                                        }}
                                                        className={`bg-white/90 backdrop-blur-sm p-1.5 rounded-full shadow transition-all z-10
                                                            ${wishlist.includes(product._id)
                                                                ? 'ring-2 ring-red-400 bg-red-50 scale-110'
                                                                : 'hover:bg-red-50 hover:scale-110'}
                                                        `}
                                                        disabled={favoriteLoading === product._id}
                                                        aria-label={wishlist.includes(product._id) ? 'Đã thêm vào yêu thích' : 'Thêm vào yêu thích'}
                                                    >
                                                        <Heart className={`w-4 h-4 transition-all duration-200
                                                            ${wishlist.includes(product._id)
                                                                ? 'text-red-500 fill-red-500 drop-shadow-[0_0_2px_rgba(239,68,68,0.5)] scale-110'
                                                                : 'text-gray-400 hover:text-red-500'}
                                                        `} />
                                                    </button>
                                                </div>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-0.5">
                                                        {(() => {
                                                            const stats = reviewStats[product._id] || reviewStats[product.name] || { count: 0, avg: product.rating || 0 };
                                                            const avgRounded = Math.round(stats.avg || product.rating || 0);
                                                            return (
                                                                <>
                                                                    {[...Array(5)].map((_, i) => (
                                                                        <span key={i} className={`text-xs ${i < avgRounded ? 'text-yellow-400' : 'text-gray-200'}`}>
                                                                            ★
                                                                        </span>
                                                                    ))}
                                                                    <span className="text-[10px] text-gray-400 ml-1">{(stats.avg || product.rating || 0).toFixed(1)}</span>
                                                                    <span className="text-[10px] text-gray-400 ml-1">({stats.count})</span>
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${product.stock > 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                                                        {product.stock > 0 ? 'Còn hàng' : 'Hết hàng'}
                                                    </span>
                                                </div>
                                                <div className="mt-auto space-y-3">
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-lg font-black text-orange-500">
                                                                {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                            </span>
                                                            {product.originalPrice > product.sellingPrice && (
                                                                <span className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                                                                    -{Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)}%
                                                                </span>
                                                            )}
                                                        </div>
                                                        {product.originalPrice > product.sellingPrice && (
                                                            <span className="text-xs text-gray-400 line-through decoration-gray-300">
                                                                {product.originalPrice.toLocaleString('vi-VN')}₫
                                                            </span>
                                                        )}
                                                    </div>
                                                    {/* <button
                                                        disabled={product.stock === 0 || addingToCart === product._id}
                                                        className={`group/btn w-full py-2.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm ${product.stock === 0
                                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                            : 'bg-orange-500 text-white hover:bg-orange-600 hover:shadow-orange-200 active:scale-95'
                                                            }`}
                                                        onClick={async (e: React.MouseEvent<HTMLButtonElement>) => {
                                                            e.stopPropagation();
                                                            if (product.stock === 0 || addingToCart === product._id) return;
                                                            setAddingToCart(product._id);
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
                                                                            _id: product._id,
                                                                            name: product.name,
                                                                            image: product.image,
                                                                            stock: product.stock,
                                                                            quantity: 1,
                                                                            price: product.sellingPrice,
                                                                            originalPrice: product.originalPrice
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
                                                        {addingToCart === product._id ? (
                                                            <>
                                                                <Loader className="w-3.5 h-3.5 animate-spin" />
                                                                <span>Đang thêm...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ShoppingCart size={18} className={`${product.stock === 0 ? 'hidden' : 'block'}`} />
                                                                <span>{product.stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}</span>
                                                            </>
                                                        )}
                                                    </button> */}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-dashed border-gray-200">
                                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Search size={32} className="text-gray-300" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-800">Không tìm thấy sản phẩm</h3>
                                    <p className="text-gray-500 mt-2">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm của bạn.</p>
                                    <button onClick={() => { setSearchTerm(""); setSelectedManufacturer("All"); setPriceRange("All") }} className="mt-6 text-orange-500 font-semibold hover:underline">
                                        Xóa tất cả bộ lọc
                                    </button>
                                </div>
                            )}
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

                </div>
            </main>
            <Footer />
        </div>
    );
}