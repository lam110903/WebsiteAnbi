'use client';
import React, { useState, useEffect } from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { FiSearch, FiX } from 'react-icons/fi';
import { Wallet, Plus, ChevronDown, LayoutGrid } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import BannerSps from '@/app/components/ui/sanphamso/Banner';
import ImageMMO from '@/app/components/ui/sanphamso/ImageMMO';
import Notification from '@/app/components/ui/sanphamso/Notification';
import OutstandingMMO from '@/app/components/ui/sanphamso/OutstandingMMO';
import SellWell from '@/app/components/ui/sanphamso/SellWell';
import Discount from '@/app/components/ui/sanphamso/Discount';
import ProductCategory from '@/app/components/ui/sanphamso/ProductCategory';

function SanPhamSo() {
    const [searchValue, setSearchValue] = useState('');
    const [showCategories, setShowCategories] = useState(false);
    const [productCategories, setProductCategories] = useState<string[]>([]);
    const [allProducts, setAllProducts] = useState<{ _id?: string; name: string; images?: string[]; category?: string }[]>([]);
    const [searchResults, setSearchResults] = useState<{ _id?: string; name: string; images?: string[] }[]>([]);
    const [showResults, setShowResults] = useState(false);
    const desktopCategoriesRef = React.useRef<HTMLDivElement>(null);
    const mobileCategoriesRef = React.useRef<HTMLDivElement>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryFromUrl = searchParams?.get('q')?.trim() || '';
    const { user } = useFirebaseAuth();
    const [webUserMeta, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number } | null>(null);

    useEffect(() => {
        // Lấy danh mục sản phẩm từ API
        const fetchCategories = async () => {
            try {
                const res = await fetch('/api/admin/products-mmo');
                if (!res.ok) throw new Error('Lỗi khi lấy sản phẩm');
                const data = await res.json();
                type Product = { _id?: string; name: string; images?: string[]; category?: string };
                const products: Product[] = Array.isArray(data.data) ? data.data : [];
                setAllProducts(products);
                // Lấy unique category, loại bỏ undefined/null/empty
                const categories = Array.from(new Set(products.map((p) => p.category).filter((c): c is string => Boolean(c && c.trim() !== ''))));
                setProductCategories(categories);
            } catch {
                setProductCategories([]);
            }
        };
        fetchCategories();
    }, []);

    // Lấy thông tin số dư tài khoản khi user thay đổi
    useEffect(() => {
        if (!user) return setWebUserMeta(null);
        (async () => {
            try {
                const res = await fetch('/api/admin/users/list');
                if (!res.ok) return setWebUserMeta(null);
                const data = await res.json();
                const match = (data.users || []).find((u: { id: string; balance?: number; totalRecharged?: number; group?: string; points?: number }) => u.id === user.uid);
                if (match) {
                    setWebUserMeta({
                        balance: typeof match.balance === 'number' ? match.balance : 0,
                        totalRecharged: typeof match.totalRecharged === 'number' ? match.totalRecharged : 0,
                        group: match.group || 'Member',
                        points: typeof match.points === 'number' ? match.points : 0,
                    });
                } else {
                    setWebUserMeta({ balance: 0, totalRecharged: 0, group: 'Member', points: 0 });
                }
            } catch {
                setWebUserMeta({ balance: 0, totalRecharged: 0, group: 'Member', points: 0 });
            }
        })();
    }, [user]);

    // Listen for balance updates from other pages/components
    useEffect(() => {
        function onBalanceUpdated(e: Event) {
            const detail = (e as CustomEvent).detail;
            const newBal = typeof detail === 'number' ? detail : Number(detail || 0);
            setWebUserMeta(prev => prev ? { ...prev, balance: newBal } : { balance: newBal, totalRecharged: 0, group: 'Member', points: 0 });
        }
        if (typeof window !== 'undefined') {
            window.addEventListener('balanceUpdated', onBalanceUpdated as EventListener);
        }
        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('balanceUpdated', onBalanceUpdated as EventListener);
            }
        };
    }, []);

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        if (!showCategories) return;
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            const desktopContains = desktopCategoriesRef.current?.contains(target);
            const mobileContains = mobileCategoriesRef.current?.contains(target);
            if (!desktopContains && !mobileContains) {
                setShowCategories(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showCategories]);

    const slugify = (s?: string) => {
        if (!s) return '';
        return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
    };

    const filterProducts = (value: string) => {
        if (!value.trim()) {
            setSearchResults([]);
            setShowResults(false);
            return;
        }
        const lower = value.toLowerCase();
        const results = allProducts.filter(p => p.name.toLowerCase().includes(lower)).slice(0, 8);
        setSearchResults(results);
        setShowResults(results.length > 0);
    };

    useEffect(() => {
        if (!queryFromUrl || allProducts.length === 0) return;

        const results = allProducts
            .filter((product) => product.name.toLowerCase().includes(queryFromUrl.toLowerCase()))
            .slice(0, 8);
        setSearchValue(queryFromUrl);
        setSearchResults(results);
        setShowResults(results.length > 0);
    }, [allProducts, queryFromUrl]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        filterProducts(searchValue);
    };

    const clearSearch = () => {
        setSearchValue('');
        setSearchResults([]);
        setShowResults(false);
    };

    const reloadBalance = async () => {
        try {
            const res = await fetch('/api/admin/users/list');
            if (res.ok) {
                const data = await res.json();
                const match = (data.users || []).find((u: { id: string; balance?: number; totalRecharged?: number; group?: string; points?: number }) => u.id === user?.uid);
                if (match) {
                    setWebUserMeta({
                        balance: typeof match.balance === 'number' ? match.balance : 0,
                        totalRecharged: typeof match.totalRecharged === 'number' ? match.totalRecharged : 0,
                        group: match.group || 'Member',
                        points: typeof match.points === 'number' ? match.points : 0,
                    });
                }
            }
        } catch (e) {
            console.error('Reload balance failed', e);
        }
        router.push('../topup');
    };

    // ---- Sub-components dùng chung để tránh lặp code ----
    const CategoryDropdown = ({ align = 'left' }: { align?: 'left' | 'left-full' }) => (
        <div
            className={`absolute ${align === 'left' ? 'left-0' : 'left-0'} top-full mt-2 w-64 max-h-80 overflow-auto rounded-2xl border border-gray-100 bg-white/95 backdrop-blur-xl shadow-2xl shadow-orange-900/10 z-50 animate-fadeIn`}
        >
            <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Danh mục sản phẩm</p>
            </div>
            <ul className="py-2">
                {productCategories.length === 0 && (
                    <li className="px-4 py-3 text-sm text-gray-400">Đang cập nhật...</li>
                )}
                {productCategories.map((cat, idx) => (
                    <li key={idx}>
                        <Link
                            href={`/product/san-pham-so/category/${encodeURIComponent(cat)}`}
                            onClick={() => setShowCategories(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600 hover:bg-orange-50 hover:text-orange-700 transition-colors rounded-lg mx-1"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-300 shrink-0" />
                            <span className="truncate">{cat}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );

    const SearchResultsDropdown = () => (
        <div className="absolute left-0 right-0 mt-2 bg-white/95 backdrop-blur-xl border border-gray-100 rounded-2xl shadow-2xl shadow-orange-900/10 z-50 max-h-80 overflow-auto animate-fadeIn">
            <ul className="py-2">
                {searchResults.map((p, idx) => (
                    <li key={p._id || idx}>
                        <Link
                            href={`/product/san-pham-so/${slugify(p.name)}`}
                            onClick={() => { setShowResults(false); setSearchValue(''); }}
                            className="flex items-center gap-3 px-3 py-2 mx-2 rounded-xl hover:bg-orange-50 transition-colors group"
                        >
                            {p.images?.[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={p.images[0]} alt={p.name} className="w-10 h-10 object-cover rounded-lg shrink-0 ring-1 ring-gray-100" />
                            ) : (
                                <div className="w-10 h-10 rounded-lg bg-gray-100 shrink-0" />
                            )}
                            <span className="line-clamp-1 text-sm text-gray-700 group-hover:text-orange-700 font-medium">{p.name}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );

    const BalanceChip = ({ compact = false }: { compact?: boolean }) => (
        <div
            className={`flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-100 shadow-sm px-3 py-1.5 ${compact ? 'w-full' : 'w-auto'}`}
        >
            <div className="flex items-center justify-center h-6 w-6 rounded-full bg-white shadow-sm shrink-0">
                <Wallet size={13} className="text-orange-600" />
            </div>
            <span className="text-[11px] text-gray-500 font-medium hidden sm:inline">Số dư</span>
            <span className="text-sm font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent whitespace-nowrap">
                {(Number(webUserMeta?.balance ?? 0)).toLocaleString('vi-VN')}đ
            </span>
            <button
                className="ml-auto flex items-center justify-center h-6 w-6 rounded-full bg-orange-600 hover:bg-orange-700 text-white shadow-sm transition-all active:scale-90 hover:scale-105 shrink-0"
                onClick={reloadBalance}
                title="Nạp tiền"
                aria-label="Nạp tiền"
            >
                <Plus size={14} strokeWidth={2.5} />
            </button>
        </div>
    );

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />
            {/* Fixed Search Bar Section */}
            <div className="fixed top-23 left-0 right-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100/80 shadow-sm shadow-gray-200/50">
                <div className="max-w-full mx-auto px-4 py-3">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between w-full gap-2 md:gap-4">

                        {/* Desktop: nút Danh mục */}
                        <div className="relative w-full md:w-auto hidden md:block" ref={desktopCategoriesRef}>
                            <button
                                type="button"
                                className="flex items-center bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-100 rounded-xl py-2.5 px-4 shadow-sm w-full md:w-fit gap-2 hover:shadow-md hover:border-orange-200 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-300 text-left"
                                onClick={() => setShowCategories((prev) => !prev)}
                            >
                                <LayoutGrid size={16} className="text-orange-500 shrink-0" />
                                <span className="text-sm font-semibold text-orange-700 truncate">
                                    Danh mục sản phẩm
                                </span>
                                <ChevronDown
                                    size={14}
                                    className={`ml-1 text-orange-400 transition-transform duration-200 ${showCategories ? 'rotate-180' : ''}`}
                                />
                            </button>
                            {showCategories && <CategoryDropdown />}
                        </div>

                        {/* Mobile: danh mục + tìm kiếm + số dư */}
                        <div className="flex md:hidden flex-col w-full gap-2">
                            <div className="flex items-center w-full gap-2">
                                <div className="relative shrink-0" ref={mobileCategoriesRef}>
                                    <button
                                        type="button"
                                        className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 shadow-sm active:scale-95 transition-transform"
                                        onClick={() => setShowCategories((prev) => !prev)}
                                        aria-label="Danh mục sản phẩm"
                                    >
                                        <LayoutGrid size={18} className="text-orange-500" />
                                    </button>
                                    {showCategories && <CategoryDropdown />}
                                </div>

                                <div className="relative flex-1 min-w-0">
                                    <form onSubmit={handleSearch} className="w-full">
                                        <div className="group flex items-center bg-gray-50 rounded-full border border-gray-200 focus-within:border-orange-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-100 hover:border-orange-300 transition-all duration-200 overflow-hidden shadow-inner w-full">
                                            <span className="pl-3 text-gray-400 group-focus-within:text-orange-500 transition-colors">
                                                <FiSearch size={16} />
                                            </span>
                                            <input
                                                type="text"
                                                placeholder="Tìm sản phẩm số..."
                                                value={searchValue}
                                                onChange={(e) => { setSearchValue(e.target.value); filterProducts(e.target.value); }}
                                                onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
                                                onBlur={() => setTimeout(() => setShowResults(false), 150)}
                                                className="min-w-0 flex-1 px-2.5 py-2 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                                            />
                                            {searchValue && (
                                                <button
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={clearSearch}
                                                    className="shrink-0 px-2 text-gray-300 hover:text-gray-500 transition-colors"
                                                    aria-label="Xóa tìm kiếm"
                                                >
                                                    <FiX size={16} />
                                                </button>
                                            )}
                                            <button
                                                type="submit"
                                                className="shrink-0 h-8 w-8 mr-1 flex items-center justify-center rounded-full bg-orange-500 hover:bg-orange-600 text-white transition-colors"
                                                aria-label="Tìm kiếm"
                                            >
                                                <FiSearch size={14} />
                                            </button>
                                        </div>
                                    </form>
                                    {showResults && <SearchResultsDropdown />}
                                </div>
                            </div>

                            <BalanceChip compact />
                        </div>

                        {/* Desktop: tìm kiếm + số dư */}
                        <div className="hidden md:flex flex-1 flex-row md:items-center md:justify-center w-full gap-4">
                            <div className="relative w-full max-w-md mx-auto md:mx-0">
                                <form onSubmit={handleSearch} className="w-full">
                                    <div className="group flex items-center bg-gray-50 rounded-full border border-gray-200 focus-within:border-orange-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-orange-50 hover:border-orange-300 transition-all duration-200 overflow-hidden shadow-inner w-full">
                                        <span className="pl-4 text-gray-400 group-focus-within:text-orange-500 transition-colors">
                                            <FiSearch size={18} />
                                        </span>
                                        <input
                                            type="text"
                                            placeholder="Tìm sản phẩm số..."
                                            value={searchValue}
                                            onChange={(e) => { setSearchValue(e.target.value); filterProducts(e.target.value); }}
                                            onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
                                            onBlur={() => setTimeout(() => setShowResults(false), 150)}
                                            className="flex-1 px-3 py-2.5 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                                        />
                                        {searchValue && (
                                            <button
                                                type="button"
                                                onMouseDown={(e) => e.preventDefault()}
                                                onClick={clearSearch}
                                                className="shrink-0 px-1.5 text-gray-300 hover:text-gray-500 transition-colors"
                                                aria-label="Xóa tìm kiếm"
                                            >
                                                <FiX size={16} />
                                            </button>
                                        )}
                                        <button
                                            type="submit"
                                            className="shrink-0 mr-1.5 h-8 w-8 flex items-center justify-center rounded-full bg-orange-500 hover:bg-orange-600 text-white transition-colors"
                                            aria-label="Tìm kiếm"
                                        >
                                            <FiSearch size={15} />
                                        </button>
                                    </div>
                                </form>
                                {showResults && <SearchResultsDropdown />}
                            </div>

                            <div className="mr-0 md:mr-2">
                                <BalanceChip />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="h-16 md:h-20" />

            <BannerSps />
            <ImageMMO />
            <Notification />
            <OutstandingMMO />
            <SellWell />
            <Discount />
            <ProductCategory />
            <Footer />
        </div>
    );
}

export default SanPhamSo;