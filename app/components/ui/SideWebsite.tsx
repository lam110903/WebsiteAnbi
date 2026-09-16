"use client";
import React, { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Eye, ExternalLink, Star } from 'lucide-react';

// Định nghĩa Interface cho dữ liệu Theme
interface Theme {
    title: string;
    description: string;
    price: string;
    originalPrice?: string;
    image: string;
    category?: string | string[];
    isDiscount?: boolean;
    link?: string;
    rating?: number;
    reviews?: number;
    sales?: number;
    isNew?: boolean;
    discount?: number;
    id?: string;
}

// Dữ liệu mẫu bị loại bỏ và thay bằng state rỗng
const INITIAL_TAB_CONTENT: Theme[] = [];

function computeDiscountPercent(theme: Theme): number | null {
    if (typeof theme.discount === 'number' && theme.discount > 0) return theme.discount;
    const clean = (v?: string) => (v ? Number(v.replace(/[^\d]/g, '')) : 0);
    const original = clean(theme.originalPrice);
    const current = clean(theme.price);
    if (original > 0 && current > 0 && original > current) {
        return Math.round(100 - (current / original) * 100);
    }
    return null;
}

// Component thẻ giao diện - Ultra Modern Design
interface ThemeProps {
    theme: Theme;
    index: number;
}

const ThemeCard: React.FC<ThemeProps> = ({ theme, index }) => {
    const discountPercent = computeDiscountPercent(theme);

    return (
        <div
            className="group relative bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl hover:shadow-orange-900/10 transition-all duration-400 border border-gray-100 hover:border-orange-200 flex flex-col h-full mx-auto max-w-xs min-w-[270px] hover:-translate-y-1.5"
            style={{ minHeight: 420, animationDelay: `${index * 0.06}s` }}
        >
            <div className="relative h-44 bg-gray-50 flex items-center justify-center overflow-hidden">
                <Image
                    src={theme.image || '/placeholder-templates.png'}
                    alt={theme.title || 'Website giảm giá'}
                    width={400}
                    height={180}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-107"
                    loading="lazy"
                />

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                    {theme.isDiscount && (
                        <span className="bg-red-500 text-white text-[11px] font-bold px-2 py-1 rounded-md shadow-sm">
                            {discountPercent ? `-${discountPercent}%` : 'SALE'}
                        </span>
                    )}
                    {theme.isNew && (
                        <span className="bg-emerald-500 text-white text-[11px] font-bold px-2 py-1 rounded-md shadow-sm">
                            MỚI
                        </span>
                    )}
                </div>

                {theme.rating ? (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-md bg-white/90 backdrop-blur-sm px-2 py-1 text-[11px] font-bold text-gray-700 shadow-sm">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {theme.rating.toFixed(1)}
                    </span>
                ) : null}

                {/* Overlay khi hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <div className="flex items-center gap-4 px-4 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                        <a href={theme.id ? `/services/design-web/${theme.id}` : '#'} className="flex flex-col items-center">
                            <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-110 hover:bg-orange-500 hover:text-white">
                                <Eye size={20} />
                            </span>
                            <span className="mt-2 text-xs text-white/90">Xem</span>
                        </a>
                        {theme.link && (
                            <a href={theme.link} target="_blank" rel="noreferrer" className="flex flex-col items-center">
                                <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-110 hover:bg-blue-500 hover:text-white">
                                    <ExternalLink size={20} />
                                </span>
                                <span className="mt-2 text-xs text-white/90">Demo</span>
                            </a>
                        )}
                    </div>
                </div>
            </div>
            <div className="p-5 flex flex-col flex-1 gap-2">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold text-gray-800 leading-tight mb-1 line-clamp-2">{theme.title}</h3>
                        <p className="text-xs text-gray-500 truncate">
                            {theme.category && Array.isArray(theme.category) && theme.category.length > 0 ? (
                                <span>{theme.category.join(' • ')}</span>
                            ) : theme.category && typeof theme.category === 'string' && theme.category.trim() !== '' ? (
                                <span>{theme.category}</span>
                            ) : (
                                <span className="italic text-gray-300">Chưa có danh mục</span>
                            )}
                        </p>
                    </div>
                    <div className="text-right min-w-[90px] shrink-0">
                        {theme.originalPrice && (
                            <div className="text-xs text-gray-400 line-through">{theme.originalPrice}</div>
                        )}
                        <div className="text-xl font-extrabold text-orange-600">{theme.price}</div>
                    </div>
                </div>
                <p className="text-sm text-gray-600 mt-1 line-clamp-3 min-h-[48px]">{theme.description}</p>
                <div className="mt-auto pt-4 flex gap-2 justify-center">
                    <a
                        href={theme.link || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 px-4 py-2 bg-white border border-orange-600 text-orange-600 rounded-full font-semibold hover:bg-orange-50 text-center transition-all duration-200"
                        style={{ minWidth: 90 }}
                    >
                        Xem thử
                    </a>
                    <a
                        href={theme.id ? `/services/design-web/${theme.id}` : '#'}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-full font-semibold hover:shadow-md hover:shadow-orange-500/30 text-center transition-all duration-200"
                        style={{ minWidth: 90 }}
                    >
                        Chi tiết
                    </a>
                </div>
            </div>
        </div>
    );
};



function SideWebsite() {
    // Touch scroll state
    const touchScrollRef = React.useRef<HTMLDivElement>(null);
    const touchStartX = React.useRef<number | null>(null);
    const touchStartY = React.useRef<number | null>(null);
    const touchScrollLeft = React.useRef<number>(0);
    // null = undecided, true = horizontal, false = vertical
    const isHorizontalDrag = React.useRef<boolean | null>(null);
    const [products, setProducts] = useState<Theme[]>(INITIAL_TAB_CONTENT);
    const [loading, setLoading] = useState(false);
    const [atStart, setAtStart] = useState(true);
    const [atEnd, setAtEnd] = useState(false);

    function stripHtml(html = "") {
        return html
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    const updateScrollEdges = React.useCallback(() => {
        const el = touchScrollRef.current;
        if (!el) return;
        setAtStart(el.scrollLeft < 8);
        setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
    }, []);

    // Touch event handlers for horizontal scroll while allowing vertical page scroll
    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
        if (touchScrollRef.current) {
            touchStartX.current = e.touches[0].clientX;
            touchStartY.current = e.touches[0].clientY;
            touchScrollLeft.current = touchScrollRef.current.scrollLeft;
            isHorizontalDrag.current = null;
        }
    };
    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        if (!touchScrollRef.current || touchStartX.current === null || touchStartY.current === null) return;
        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const dx = touchStartX.current - currentX;
        const dy = touchStartY.current - currentY;

        if (isHorizontalDrag.current === null) {
            if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                isHorizontalDrag.current = Math.abs(dx) > Math.abs(dy);
            } else {
                return;
            }
        }

        if (!isHorizontalDrag.current) {
            // Vertical gesture: let the browser handle scrolling the page
            return;
        }

        // Horizontal gesture: prevent vertical bounce and perform custom horizontal scroll
        e.preventDefault();
        touchScrollRef.current.scrollLeft = touchScrollLeft.current + dx;
    };
    const handleTouchEnd = () => {
        touchStartX.current = null;
        touchStartY.current = null;
        isHorizontalDrag.current = null;
        updateScrollEdges();
    };

    React.useEffect(() => {
        setLoading(true);
        fetch('/api/web-products/discount')
            .then(async (res) => {
                if (!res.ok) throw new Error('Network response was not ok');
                const text = await res.text();
                if (!text) return [];
                try {
                    return JSON.parse(text);
                } catch {
                    return [];
                }
            })
            .then((data) => {
                type ProductApi = {
                    _id: string;
                    name: string;
                    sellingPrice?: number;
                    originalPrice?: number;
                    description?: string;
                    image?: string;
                    category?: string | { name: string } | Array<string | { name: string }>;
                    isDiscount?: boolean;
                    link?: string;
                };
                const mapped = (Array.isArray(data) ? data : [])
                    .filter((prod: ProductApi) => prod.isDiscount)
                    .map((prod: ProductApi & { categories?: Array<{ name: string; _id: string }> }) => {
                        let categoryName = '';
                        if (prod.category && typeof prod.category === 'object' && !Array.isArray(prod.category) && 'name' in prod.category && typeof prod.category.name === 'string') {
                            categoryName = prod.category.name;
                        } else if (typeof prod.category === 'string' && prod.category.trim() !== '' && Array.isArray(prod.categories)) {
                            // Nếu category là id, tìm name từ mảng categories
                            const found = prod.categories.find(cat => cat._id === prod.category);
                            if (found && found.name) categoryName = found.name;
                        }
                        return {
                            id: prod._id,
                            title: prod.name,
                            price: prod.sellingPrice ? prod.sellingPrice.toLocaleString('vi-VN') + '₫' : '',
                            originalPrice: prod.originalPrice ? prod.originalPrice.toLocaleString('vi-VN') + '₫' : '',
                            description: stripHtml(prod.description || ''),
                            image: prod.image || '',
                            category: categoryName,
                            isDiscount: !!prod.isDiscount,
                            link: prod.link || '',
                        };
                    });
                setProducts(mapped);
            })
            .catch((err) => {
                setProducts([]);
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <section className="py-14 sm:py-20 md:py-28 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 relative overflow-hidden">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-20 left-[10%] w-72 h-72 bg-gradient-to-br from-blue-400/15 to-cyan-400/15 rounded-full blur-3xl animate-float-slow" />
                <div className="absolute top-40 right-[15%] w-96 h-96 bg-gradient-to-br from-purple-400/10 to-pink-400/10 rounded-full blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />
                <div className="absolute bottom-20 left-[20%] w-80 h-80 bg-gradient-to-br from-emerald-400/10 to-teal-400/10 rounded-full blur-3xl animate-float-slow" style={{ animationDelay: '4s' }} />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.025)_1px,transparent_1px)] bg-[size:60px_60px]" />
            </div>
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
                <div className="text-center mb-12 sm:mb-16 md:mb-20">
                    <div className="inline-flex items-center gap-2 px-5 py-2 mb-6 text-sm font-semibold text-orange-700 bg-orange-100/80 backdrop-blur-sm rounded-full border border-orange-200/50 shadow-sm">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                        </span>
                        Website mới giảm giá
                    </div>
                    <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-gray-900 leading-tight mb-4 tracking-tight">
                        <span className="inline-block bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient-x">
                            Bộ sưu tập website mới
                        </span>
                    </h2>
                    <p className="text-sm sm:text-base md:text-lg text-gray-500 max-w-2xl mx-auto px-4 leading-relaxed">
                        Những mẫu website mới nhất, thiết kế hiện đại, tối ưu chuyển đổi và đang được giảm giá đặc biệt chỉ có tại Anbi.
                    </p>
                </div>
                <div className="relative animate-fadeIn">
                    <button
                        type="button"
                        aria-label="Cuộn trái"
                        disabled={atStart}
                        className="hidden sm:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 backdrop-blur-sm hover:bg-orange-500 hover:text-white text-orange-500 shadow-lg rounded-full p-2.5 transition-all duration-200 border border-orange-100 hover:scale-110 disabled:opacity-0 disabled:pointer-events-none"
                        onClick={() => touchScrollRef.current?.scrollBy({ left: -400, behavior: 'smooth' })}
                    >
                        <ArrowRight className="w-6 h-6 rotate-180" />
                    </button>

                    {/* Edge fade masks for a cleaner scroll boundary */}
                    <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-slate-50 to-transparent z-[5] hidden sm:block" />
                    <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-slate-50 to-transparent z-[5] hidden sm:block" />

                    <div
                        id="discount-horizontal-scroll"
                        ref={touchScrollRef}
                        className="flex gap-7 overflow-x-auto scrollbar-hide px-2 snap-x snap-mandatory"
                        style={{
                            scrollBehavior: 'smooth',
                            WebkitOverflowScrolling: 'touch',
                            scrollSnapType: 'x mandatory',
                            scrollPaddingLeft: 16,
                            scrollPaddingRight: 16,
                            overscrollBehaviorX: 'contain',
                        }}
                        onScroll={updateScrollEdges}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                    >
                        {loading ? (
                            [1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                                <div
                                    key={item}
                                    className="relative overflow-hidden group bg-white rounded-2xl shadow-md transition-all duration-300 border border-gray-100 min-w-[270px] max-w-xs flex-shrink-0 snap-center"
                                >
                                    <div className="relative h-44 bg-gray-100" />
                                    <div className="p-5 space-y-3">
                                        <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                                        <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                                        <div className="h-3 bg-gray-100 rounded w-full"></div>
                                        <div className="h-3 bg-gray-100 rounded w-2/3"></div>
                                    </div>
                                    <div className="absolute inset-0 -translate-x-full animate-shimmer-sweep bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                                </div>
                            ))
                        ) : (
                            products.length === 0 ? (
                                <div className="text-gray-500 flex items-center justify-center min-h-[200px] w-full">Không có website giảm giá nào.</div>
                            ) : (
                                products.map((theme, index) => (
                                    <div key={index} className="flex-shrink-0 min-w-[270px] max-w-xs snap-center">
                                        <ThemeCard theme={theme} index={index} />
                                    </div>
                                ))
                            )
                        )}
                    </div>
                    <button
                        type="button"
                        aria-label="Cuộn phải"
                        disabled={atEnd}
                        className="hidden sm:flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 backdrop-blur-sm hover:bg-orange-500 hover:text-white text-orange-500 shadow-lg rounded-full p-2.5 transition-all duration-200 border border-orange-100 hover:scale-110 disabled:opacity-0 disabled:pointer-events-none"
                        onClick={() => touchScrollRef.current?.scrollBy({ left: 400, behavior: 'smooth' })}
                    >
                        <ArrowRight className="w-6 h-6" />
                    </button>
                </div>
                <div className="text-center mt-12 sm:mt-16 md:mt-20">
                    <button
                        type="button"
                        onClick={() => window.location.href = '/services/design-web'}
                        className="group relative isolate inline-flex items-center gap-3 rounded-full border border-orange-300/70 bg-white/80 px-6 py-3.5 text-sm font-bold text-orange-700 shadow-lg shadow-orange-200/40 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-500 hover:bg-orange-500 hover:text-white hover:shadow-xl hover:shadow-orange-500/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25 sm:px-7 sm:py-4 sm:text-base"
                    >
                        <span className="absolute -inset-1 -z-10 rounded-full bg-orange-400/20 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100" />
                        <span className="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-orange-100 text-orange-600 transition-colors duration-300 group-hover:bg-white/20 group-hover:text-white">
                            <span className="absolute h-1.5 w-1.5 animate-ping rounded-full bg-orange-500 group-hover:bg-white" />
                            <span className="relative h-1.5 w-1.5 rounded-full bg-orange-500 group-hover:bg-white" />
                        </span>
                        <span className="relative">Khám phá toàn bộ giao diện</span>
                        <ArrowRight className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5 sm:h-5 sm:w-5" />
                    </button>
                </div>
            </div>
            <style jsx global>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes shimmer-sweep {
                    100% { transform: translateX(100%); }
                }
                @keyframes float-slow {
                    0%, 100% { transform: translateY(0) scale(1); }
                    50% { transform: translateY(-20px) scale(1.05); }
                }
                @keyframes gradient-x {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.8s ease-out;
                }
                .animate-shimmer-sweep {
                    animation: shimmer-sweep 1.6s ease-in-out infinite;
                }
                .animate-float-slow {
                    animation: float-slow 8s ease-in-out infinite;
                }
                .animate-gradient-x {
                    animation: gradient-x 4s ease infinite;
                }
                .group-hover\\:scale-107:hover, .group:hover .group-hover\\:scale-107 { transform: scale(1.07); }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                @media (max-width: 640px) {
                    #discount-horizontal-scroll {
                        scroll-snap-type: x mandatory;
                    }
                    #discount-horizontal-scroll > div {
                        scroll-snap-align: start;
                    }
                }
                @media (prefers-reduced-motion: reduce) {
                    .animate-fadeIn, .animate-shimmer-sweep, .animate-float-slow, .animate-gradient-x {
                        animation: none;
                    }
                }
            `}</style>
        </section>
    );
}

export default SideWebsite;