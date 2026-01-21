"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import Banner from '@/app/components/ui/digital/Banner';
import ListProduct from '@/app/components/ui/digital/ListProduct';
import Outstanding from '@/app/components/ui/digital/outstanding';
import LoginModal from '@/app/components/ui/LoginModal';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import {
    Filter,
    Flame,
    SortAsc,
    SortDesc,
    ChevronLeft,
    ChevronRight,
    Cpu,
    House,
    Loader,
    Search,
    ArrowRight
} from 'lucide-react';

interface ICategory {
    _id: string;
    name: string;
    image?: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    image: string;
    originalPrice: number;
    sellingPrice: number;
    rating: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
    stock: number;
    description?: string;
    category?: string;
    manufacturer?: string;
    version?: string;
}

interface ICartItem extends IProduct {
    quantity: number;
}

function LinhKien() {
    // Ref for category dropdown
    const dropdownRef = React.useRef<HTMLDivElement>(null);
    // Ref for search dropdown
    const searchDropdownRef = React.useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    // State for category dropdown and search
    const [showCategoriesDropdown, setShowCategoriesDropdown] = useState<boolean>(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>("");

    React.useEffect(() => {
        if (!showCategoriesDropdown) return;
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowCategoriesDropdown(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showCategoriesDropdown]);

    // Close search dropdown when clicking outside
    useEffect(() => {
        if (searchTerm.trim() === "") return;
        function handleClickOutside(event: MouseEvent) {
            if (searchDropdownRef.current && !searchDropdownRef.current.contains(event.target as Node)) {
                setSearchTerm("");
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [searchTerm]);
    const router = useRouter();
    const { signInWithGoogle } = useFirebaseAuth();
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [products, setProducts] = useState<IProduct[]>([]);

    // Filtered products based on search and category
    const filteredProducts = products.filter((product) => {
        const matchesCategory = selectedCategory ? product.category === selectedCategory : true;
        const matchesSearch = searchTerm.trim() === "" ? true : product.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesCategory && matchesSearch;
    });
    const [loading, setLoading] = useState(true);
    const [sortBy, setSortBy] = useState<'default' | 'low-high' | 'high-low' | 'sale'>('default');
    const [cart, setCart] = useState<ICartItem[]>([]);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
    const [showLoginModal, setShowLoginModal] = useState(false);

    // Drag scroll states
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);

    const setSortedProducts = React.useCallback((items: IProduct[]) => {
        let sorted = [...items];
        if (sortBy === 'low-high') {
            sorted.sort((a, b) => a.sellingPrice - b.sellingPrice);
        } else if (sortBy === 'high-low') {
            sorted.sort((a, b) => b.sellingPrice - a.sellingPrice);
        } else if (sortBy === 'sale') {
            sorted = sorted.filter(p => p.isSale);
        }
        setProducts(sorted);
    }, [sortBy]);

    const fetchData = React.useCallback(async () => {
        try {
            setLoading(true);
            // Fetch categories
            const categoriesRes = await fetch('/api/admin/categories');
            const categoriesData = await categoriesRes.json();
            const categories = Array.isArray(categoriesData) ? categoriesData : categoriesData.data || [];
            setCategories(categories);

            // Fetch products
            const productsRes = await fetch('/api/admin/products');
            const productsData = await productsRes.json();
            const products = Array.isArray(productsData) ? productsData : productsData.data || [];

            setSortedProducts(products);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    }, [setSortedProducts]);

    useEffect(() => {
        fetchData();
        // Load cart and wishlist from localStorage
        const savedCart = localStorage.getItem('cart');
        if (savedCart) setCart(JSON.parse(savedCart));
    }, [fetchData]);

    const addToCart = (product: IProduct) => {
        const existingItem = cart.find(item => item._id === product._id);
        let updatedCart;

        if (existingItem) {
            updatedCart = cart.map(item =>
                item._id === product._id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            );
        } else {
            updatedCart = [...cart, { ...product, quantity: 1 }];
        }

        setCart(updatedCart);
        localStorage.setItem('cart', JSON.stringify(updatedCart));
        showNotification(`${product.name} đã được thêm vào giỏ hàng`, 'success');
    };


    const showNotification = (message: string, type: 'success' | 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 2000);
    };

    const openProductDetail = (product: IProduct) => {
        router.push(`/product/linh-kien/${product.slug || product._id}`);
    };

    const handleSort = (type: 'default' | 'low-high' | 'high-low' | 'sale') => {
        setSortBy(type);
        let sorted = [...products];
        if (type === 'low-high') {
            sorted.sort((a, b) => a.sellingPrice - b.sellingPrice);
        } else if (type === 'high-low') {
            sorted.sort((a, b) => b.sellingPrice - a.sellingPrice);
        } else if (type === 'sale') {
            sorted = products.filter(p => p.isSale);
        }
        setProducts(sorted);
    };

    // Drag scroll handlers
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
        const walk = (x - startX) * 2;
        scrollRef.current.scrollLeft = scrollLeft - walk;
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
    };

    // Navigation handlers
    const scrollToDirection = (direction: 'left' | 'right') => {
        if (!scrollRef.current) return;
        const scrollAmount = 300;
        const newScrollLeft = direction === 'left'
            ? scrollRef.current.scrollLeft - scrollAmount
            : scrollRef.current.scrollLeft + scrollAmount;

        scrollRef.current.scrollTo({
            left: newScrollLeft,
            behavior: 'smooth'
        });
    };

    const handleGoogleSignIn = async () => {
        if (!signInWithGoogle) return;
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (err) {
            console.error('Google sign-in failed', err);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#F3F4F6]">
            {/* 1. Header cố định phía trên cùng */}
            <div className="sticky top-0 z-50 shadow-sm">
                <Header />
            </div>

            <main className="flex-grow">
                {/* 2. Thanh tìm kiếm với Border trắng dày và cố định bên dưới Header */}
                {/* top-[64px] giả định Header của bạn cao khoảng 64px, hãy điều chỉnh cho khớp */}
                {/* Thẻ cha bao ngoài cả 2 phần để cùng giữ vị trí sticky */}
                <div className="sticky top-[64px] z-40 w-full shadow-sm">

                    {/* Phần 1: Thanh Tìm Kiếm */}
                    <div className="bg-white/80 backdrop-blur-md border-b border-white">
                        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-4">
                            <div className="flex items-center gap-4 relative">
                                {/* Nút danh mục */}
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-lg border-2 border-white shadow-lg hover:bg-orange-600 transition-all"
                                        onClick={() => setShowCategoriesDropdown((prev) => !prev)}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        </svg>
                                        <span className="hidden sm:inline font-bold">Danh mục</span>
                                    </button>
                                    {showCategoriesDropdown && (
                                        <div className="absolute left-0 mt-2 w-56 max-h-80 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                                            <button
                                                className={`w-full text-left px-4 py-2 hover:bg-orange-100 font-medium ${selectedCategory === null ? 'bg-orange-50 text-orange-600' : ''}`}
                                                onClick={() => {
                                                    setSelectedCategory(null);
                                                    setShowCategoriesDropdown(false);
                                                }}
                                            >
                                                Tất cả danh mục
                                            </button>
                                            {categories.map((cat) => (
                                                <button
                                                    key={cat._id}
                                                    className={`w-full text-left px-4 py-2 hover:bg-orange-100 ${selectedCategory === cat._id ? 'bg-orange-50 text-orange-600 font-semibold' : ''}`}
                                                    onClick={() => {
                                                        setShowCategoriesDropdown(false);
                                                        router.push(`/categories/?id=${cat._id}&name=${encodeURIComponent(cat.name)}`);
                                                    }}
                                                >
                                                    {cat.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Ô tìm kiếm */}
                                <div className="flex-1 relative group">
                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm sản phẩm..."
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="w-full rounded-lg border-2 border-white bg-white px-10 py-2.5 shadow-md focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all"
                                    />
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                    {/* Dropdown search results */}
                                    {searchTerm.trim() !== "" && (
                                        <div ref={searchDropdownRef} className="absolute left-0 top-[calc(100%+8px)] w-full bg-white rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] z-[100] border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">

                                            {/* Header của kết quả tìm kiếm với nút X đóng ở góc phải */}
                                            <div className="relative px-5 py-3 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center gap-2">
                                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Kết quả tìm kiếm</span>
                                                <span className="text-[11px] font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">
                                                    {filteredProducts.length} sản phẩm
                                                </span>
                                                {/* Nút X đóng ở góc phải */}
                                                <button
                                                    onClick={() => setSearchTerm("")}
                                                    className="absolute top-2 right-2 p-1 rounded-full hover:bg-slate-200 transition-colors"
                                                    aria-label="Đóng tìm kiếm"
                                                    type="button"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>

                                            <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                                                {filteredProducts.length === 0 ? (
                                                    <div className="p-10 text-center flex flex-col items-center gap-3">
                                                        <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center">
                                                            <Search size={20} className="text-slate-300" />
                                                        </div>
                                                        <p className="text-slate-500 font-medium text-sm">Không tìm thấy sản phẩm phù hợp</p>
                                                    </div>
                                                ) : (
                                                    <div className="py-2">
                                                        {filteredProducts.map(product => (
                                                            <div
                                                                key={product._id}
                                                                className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 cursor-pointer transition-all duration-200 group"
                                                                onClick={() => openProductDetail(product)}
                                                            >
                                                                {/* Image Wrapper */}
                                                                <div className="w-14 h-14 flex-shrink-0 flex items-center justify-center bg-white border border-slate-100 rounded-xl overflow-hidden group-hover:border-orange-200 transition-colors">
                                                                    {product.image ? (
                                                                        <Image
                                                                            src={product.image}
                                                                            alt={product.name}
                                                                            width={50}
                                                                            height={50}
                                                                            className="object-contain p-1 group-hover:scale-110 transition-transform duration-300"
                                                                        />
                                                                    ) : (
                                                                        <Cpu className="w-7 h-7 text-slate-200 group-hover:text-orange-400 transition-colors" />
                                                                    )}
                                                                </div>

                                                                {/* Info */}
                                                                <div className="flex flex-col flex-1 min-w-0">
                                                                    <span className="font-bold text-slate-700 text-sm group-hover:text-orange-600 transition-colors truncate">
                                                                        {product.name}
                                                                    </span>
                                                                    <div className="flex items-center gap-2 mt-0.5">
                                                                        <span className="text-orange-600 font-black text-sm">
                                                                            {product.sellingPrice?.toLocaleString('vi-VN')}đ
                                                                        </span>
                                                                        {product.originalPrice > product.sellingPrice && (
                                                                            <span className="text-slate-400 text-[11px] line-through font-medium">
                                                                                {product.originalPrice?.toLocaleString('vi-VN')}đ
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Arrow icon on hover */}
                                                                <ArrowRight size={14} className="text-slate-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-orange-500" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Phần 2: Breadcrumb (Bây giờ đã nằm trong khối sticky) */}
                    <div className="bg-white/90 backdrop-blur-sm border-b border-gray-100">
                        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-2 text-sm text-gray-600 flex items-center gap-2">
                            <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-orange-500 transition-colors">
                                <House className="h-4 w-4" />
                                <span>Trang chủ</span>
                            </Link>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span className="text-gray-700 font-medium truncate">Linh kiện máy tính PC, Laptop, Điện Thoại</span>
                        </div>
                    </div>
                </div>
                <div>
                    <Banner />
                </div>

                {/* Categories row under banner */}
                <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-10">
                    <div className="flex items-end justify-between mb-8">
                        <div className="space-y-1">
                            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                                Linh kiện máy tính <span className="text-orange-500">&</span> Công nghệ
                            </h2>
                            <p className="text-gray-500 font-medium flex items-center gap-2">
                                <span className="w-8 h-[2px] bg-orange-500 inline-block"></span>
                                Khám phá sản phẩm theo danh mục
                            </p>
                        </div>

                    </div>

                    <div className="relative">
                        {/* Previous Button */}
                        <button
                            onClick={() => scrollToDirection('left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-all"
                        >
                            <ChevronLeft className="w-6 h-6 text-gray-700" />
                        </button>

                        {/* Next Button */}
                        <button
                            onClick={() => scrollToDirection('right')}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white rounded-full shadow-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-all"
                        >
                            <ChevronRight className="w-6 h-6 text-gray-700" />
                        </button>

                        {/* Scrollable Container */}
                        <div
                            ref={scrollRef}
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseLeave}
                            className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide scroll-smooth cursor-grab active:cursor-grabbing select-none px-12"
                            style={{ userSelect: isDragging ? 'none' : 'auto' }}
                        >
                            {loading ? (
                                <div className="flex items-center justify-center w-full py-8">
                                    <Loader className="w-8 h-8 text-orange-500 animate-spin" />
                                </div>
                            ) : categories.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">Không có danh mục</div>
                            ) : (
                                categories.map((c) => (
                                    <Link
                                        key={c._id}
                                        href={`/categories/?id=${c._id}&name=${encodeURIComponent(c.name)}`}
                                        onClick={(e) => {
                                            if (isDragging) {
                                                e.preventDefault();
                                            }
                                        }}
                                        className="group/card min-w-[140px] md:min-w-[160px] bg-white rounded-2xl p-6 flex flex-col items-center gap-3 border border-gray-200 shadow-sm hover:shadow-md hover:border-orange-200 transition-all duration-300"
                                    >
                                        <div className="w-20 h-20 relative flex items-center justify-center">
                                            {c.image ? (
                                                <div className="w-full h-full relative">
                                                    <Image
                                                        src={c.image}
                                                        alt={c.name}
                                                        fill
                                                        className="object-contain"
                                                    />
                                                </div>
                                            ) : (
                                                <Cpu className="w-16 h-16 text-orange-500" />
                                            )}
                                        </div>

                                        <div className="text-center">
                                            <h3 className="text-sm font-semibold text-gray-900 group-hover/card:text-orange-600 transition-colors">
                                                {c.name}
                                            </h3>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>
                </section>

            </main>

            <div>
                <Outstanding />
            </div>

            {/* Sản phẩm nổi bật */}


            <div>
                <div className="w-full px-2 sm:px-6 lg:px-10 py-4 sm:py-6">
                    {/* Tiêu đề và bộ lọc tiêu chí */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-4 sm:mb-5 pr-2 sm:pr-0">
                        <h4 className="text-base xs:text-lg sm:text-xl font-bold text-gray-800 tracking-tight whitespace-nowrap">
                            Chọn theo tiêu chí
                        </h4>
                        <div className="h-[1px] sm:h-[2px] flex-1 bg-gradient-to-r from-gray-200 to-transparent mt-1 sm:mt-0"></div>
                        {/* Nút reset bộ lọc */}
                    </div>
                    {/* Toolbar: Bộ lọc tiêu chí rõ ràng, dễ thao tác, responsive đẹp */}
                    <div className="flex flex-wrap gap-2 sm:gap-3 pb-4 sm:pb-0 w-full">
                        {/* Tất cả */}
                        <button
                            onClick={() => handleSort('default')}
                            className={`flex items-center gap-2 px-3 xs:px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border font-medium shadow-sm transition-all whitespace-nowrap ${sortBy === 'default' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-100 text-gray-600 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/30'}`}
                            aria-pressed={sortBy === 'default'}
                        >
                            <Filter className="w-4 h-4" />
                            <span className="text-xs xs:text-sm sm:text-base">Tất cả</span>
                        </button>
                        {/* Khuyến mãi HOT */}
                        <button
                            onClick={() => handleSort('sale')}
                            className={`flex items-center gap-2 px-3 xs:px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border font-medium shadow-sm transition-all whitespace-nowrap ${sortBy === 'sale' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-100 text-gray-600 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/30'}`}
                            aria-pressed={sortBy === 'sale'}
                        >
                            <Flame className="w-4 h-4" />
                            <span className="text-xs xs:text-sm sm:text-base">Khuyến mãi HOT</span>
                        </button>
                        {/* Giá Thấp - Cao */}
                        <button
                            onClick={() => handleSort('low-high')}
                            className={`flex items-center gap-2 px-3 xs:px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border font-medium shadow-sm transition-all whitespace-nowrap ${sortBy === 'low-high' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-100 text-gray-600 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/30'}`}
                            aria-pressed={sortBy === 'low-high'}
                        >
                            <SortAsc className="w-4 h-4" />
                            <span className="text-xs xs:text-sm sm:text-base">Giá Thấp - Cao</span>
                        </button>
                        {/* Giá Cao - Thấp */}
                        <button
                            onClick={() => handleSort('high-low')}
                            className={`flex items-center gap-2 px-3 xs:px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border font-medium shadow-sm transition-all whitespace-nowrap ${sortBy === 'high-low' ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-100 text-gray-600 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/30'}`}
                            aria-pressed={sortBy === 'high-low'}
                        >
                            <SortDesc className="w-4 h-4" />
                            <span className="text-xs xs:text-sm sm:text-base">Giá Cao - Thấp</span>
                        </button>
                    </div>
                </div>
                <ListProduct
                    products={filteredProducts}
                    loading={loading}
                    addToCart={addToCart}
                    openProductDetail={openProductDetail}
                />
            </div>
            <Footer />

            {/* Notification */}
            {notification && (
                <div className={`fixed bottom-6 right-6 px-6 py-3 rounded-lg shadow-lg text-white font-medium animate-slide-in ${notification.type === 'success' ? 'bg-green-500' : 'bg-blue-500'
                    }`}>
                    {notification.message}
                </div>
            )}

            {/* Login Modal */}
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
            />
        </div>
    );
}

export default LinhKien;