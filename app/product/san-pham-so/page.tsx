'use client';
import React, { useState, useEffect } from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { FiSearch } from 'react-icons/fi';
import { Wallet } from 'lucide-react';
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

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />
            {/* Fixed Search Bar Section */}
            <div className="fixed top-23 left-0 right-0 z-40 bg-white border-b border-gray-100 shadow-sm">
                <div className="max-w-full mx-auto px-4 py-3">
                    {/* Responsive: mobile dọc, md ngang, dropdown full width mobile */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between w-full gap-2 md:gap-4">
                        {/* Danh mục sản phẩm: desktop hiển thị nút, mobile hiển thị icon bên phải thanh tìm kiếm */}
                        {/* Desktop button */}
                        <div className="relative w-full md:w-auto hidden md:block" ref={desktopCategoriesRef}>
                            <button
                                type="button"
                                className="flex items-center bg-blue-50 border border-blue-200 rounded-lg py-2 px-3 md:px-4 shadow-sm w-full md:w-fit gap-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-left"
                                onClick={() => setShowCategories((prev) => !prev)}
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-4 w-4 text-blue-400 shrink-0"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
                                </svg>
                                <span className="text-sm font-semibold text-blue-700 truncate">
                                    Danh mục sản phẩm
                                </span>
                                <svg className={`ml-1 h-3 w-3 text-blue-400 transition-transform ${showCategories ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 20 20" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 8l4 4 4-4" /></svg>
                            </button>
                            {showCategories && (
                                <div className="absolute left-0 mt-2 w-full md:w-56 bg-white border border-blue-100 rounded-lg shadow-lg z-50 animate-fadeIn max-h-72 overflow-auto">
                                    <ul className="py-2">
                                        {productCategories.map((cat, idx) => (
                                            <li key={idx} className="px-4 py-2 text-sm truncate">
                                                <Link
                                                    href={`/product/san-pham-so/category/${encodeURIComponent(cat)}`}
                                                    onClick={() => setShowCategories(false)}
                                                    className="w-full block text-left hover:bg-blue-50 text-gray-700"
                                                >
                                                    {cat}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                        {/* Mobile: gọn danh mục vào cùng khối với thanh tìm kiếm */}
                        <div className="flex md:hidden flex-col w-full gap-2" style={{ marginTop: 0 }}>
                            <div className="flex items-center w-full gap-2">
                                <div className="relative shrink-0" ref={mobileCategoriesRef}>
                                    <button
                                        type="button"
                                        className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 border border-blue-200 shadow-sm"
                                        onClick={() => setShowCategories((prev) => !prev)}
                                        aria-label="Danh mục sản phẩm"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className="h-5 w-5 text-blue-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
                                        </svg>
                                    </button>
                                    {showCategories && (
                                        <div className="absolute left-0 top-full mt-2 w-56 bg-white border border-blue-100 rounded-lg shadow-lg z-50 animate-fadeIn max-h-72 overflow-auto">
                                            <ul className="py-2">
                                                {productCategories.map((cat, idx) => (
                                                    <li key={idx} className="px-4 py-2 text-sm truncate">
                                                        <Link
                                                            href={`/product/san-pham-so/category/${encodeURIComponent(cat)}`}
                                                            onClick={() => setShowCategories(false)}
                                                            className="w-full block text-left hover:bg-blue-50 text-gray-700"
                                                        >
                                                            {cat}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                <div className="relative flex-1 min-w-0">
                                    <form onSubmit={handleSearch} className="w-full">
                                        <div className="group flex items-center bg-gray-50 rounded-full border border-gray-200 hover:border-blue-400 hover:bg-white transition-all duration-300 overflow-hidden shadow-inner w-full">
                                            <input
                                                type="text"
                                                placeholder="Tìm sản phẩm số..."
                                                value={searchValue}
                                                onChange={(e) => { setSearchValue(e.target.value); filterProducts(e.target.value); }}
                                                onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
                                                onBlur={() => setTimeout(() => setShowResults(false), 150)}
                                                className="min-w-0 flex-1 px-3 py-2 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                                            />
                                            <button
                                                type="submit"
                                                className="shrink-0 px-3 text-gray-400 group-hover:text-blue-500 transition-colors"
                                            >
                                                <FiSearch size={18} />
                                            </button>
                                        </div>
                                    </form>
                                    {showResults && (
                                        <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-72 overflow-auto">
                                            <ul>
                                                {searchResults.map((p, idx) => (
                                                    <li key={p._id || idx}>
                                                        <Link
                                                            href={`/product/san-pham-so/${slugify(p.name)}`}
                                                            onClick={() => { setShowResults(false); setSearchValue(''); }}
                                                            className="flex items-center gap-3 px-4 py-2 hover:bg-blue-50 text-sm text-gray-700"
                                                        >
                                                            {p.images?.[0] && (
                                                                // eslint-disable-next-line @next/next/no-img-element
                                                                <img src={p.images[0]} alt={p.name} className="w-8 h-8 object-cover rounded shrink-0" />
                                                            )}
                                                            <span className="line-clamp-1">{p.name}</span>
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1 px-2 py-1 bg-white border border-blue-100 rounded-full shadow-sm min-w-0 w-full">
                                    <Wallet size={16} className="text-blue-500 shrink-0" />
                                    <span className="text-xs text-gray-500 font-medium hidden sm:inline">Số dư: </span>
                                    <span className="text-sm font-bold text-blue-700 whitespace-nowrap">
                                        {(Number(webUserMeta?.balance ?? 0)).toLocaleString('vi-VN')}đ
                                    </span>
                                    <button
                                        className="ml-1 w-6 h-6 flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white rounded-full text-base font-bold shadow transition active:scale-95 shrink-0"
                                        onClick={async () => {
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
                                        }}
                                        title="Nạp tiền"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Thanh tìm kiếm và số dư tài khoản - desktop */}
                        <div className="hidden md:flex flex-1 flex-row md:flex-row md:items-center md:justify-center w-full gap-2 md:gap-4">
                            <div className="relative w-full max-w-md mx-auto md:mx-0">
                                <form onSubmit={handleSearch} className="w-full">
                                    <div className="group flex items-center bg-gray-50 rounded-full border border-gray-200 hover:border-blue-400 hover:bg-white transition-all duration-300 overflow-hidden shadow-inner w-full">
                                        <input
                                            type="text"
                                            placeholder="Tìm sản phẩm số..."
                                            value={searchValue}
                                            onChange={(e) => { setSearchValue(e.target.value); filterProducts(e.target.value); }}
                                            onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
                                            onBlur={() => setTimeout(() => setShowResults(false), 150)}
                                            className="flex-1 px-4 py-2 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                                        />
                                        <button
                                            type="submit"
                                            className="pr-3 pl-2 text-gray-400 group-hover:text-blue-500 transition-colors"
                                        >
                                            <FiSearch size={20} />
                                        </button>
                                    </div>
                                </form>
                                {showResults && (
                                    <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-72 overflow-auto">
                                        <ul>
                                            {searchResults.map((p, idx) => (
                                                <li key={p._id || idx}>
                                                    <Link
                                                        href={`/product/san-pham-so/${slugify(p.name)}`}
                                                        onClick={() => { setShowResults(false); setSearchValue(''); }}
                                                        className="flex items-center gap-3 px-4 py-2 hover:bg-blue-50 text-sm text-gray-700"
                                                    >
                                                        {p.images?.[0] && (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img src={p.images[0]} alt={p.name} className="w-8 h-8 object-cover rounded shrink-0" />
                                                        )}
                                                        <span className="line-clamp-1">{p.name}</span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-1 px-2 py-1 bg-white border border-blue-100 rounded-full shadow-sm w-auto min-w-20 max-w-30 md:min-w-27.5 md:max-w-xs mr-0 md:mr-4 mt-0 md:mt-0">
                                <Wallet size={16} className="text-blue-500" />
                                <span className="text-xs text-gray-500 font-medium hidden sm:inline">Số dư: </span>
                                <span className="text-sm font-bold text-blue-700 whitespace-nowrap">
                                    {(Number(webUserMeta?.balance ?? 0)).toLocaleString('vi-VN')}đ
                                </span>
                                <button
                                    className="ml-1 w-6 h-6 flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white rounded-full text-base font-bold shadow transition active:scale-95"
                                    onClick={async () => {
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
                                    }}
                                    title="Nạp tiền"
                                >
                                    +
                                </button>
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