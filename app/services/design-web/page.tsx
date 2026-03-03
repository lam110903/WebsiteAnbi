"use client";
import Header from "@/app/components/layout/Header";
import { useState, useRef, TouchEvent, MouseEvent, useEffect, useLayoutEffect } from "react";
import { createPortal } from 'react-dom';
import { Search, Grid3X3, Tag, ChevronDown, ChevronLeft, ChevronRight, Images, Layers, Eye, ExternalLink } from "lucide-react";
import Image from 'next/image';
import BuyWebForm from "@/app/components/ui/design-web/BuyWebForm";
import Footer from "@/app/components/layout/Footer";
import AboutPageWeb from "@/app/components/ui/design-web/About";
import PriceQuote from '@/app/components/ui/PriceQuote';
import ZaloWidget from "@/app/components/ui/zalo2/page";
// Interface cho WebCategory từ API
interface WebCategory {
    _id: string;
    name: string;
    createdAt?: string;
}

// Interface cho WebType từ API
interface WebType {
    _id: string;
    name: string;
    category: WebCategory | string;
    createdAt?: string;
}

// Interface cho slider image từ API
interface SliderImage {
    _id: string;
    url: string;
    alt?: string;
    link?: string;
    order?: number;
}

interface SupportEntry {
    label?: string;
    href?: string;
    value?: string;
    phone?: string;
    tel?: string;
}

// Interface cho WebProduct từ API
interface WebProduct {
    _id: string;
    name: string;
    description?: string;
    image?: string;
    originalPrice?: number;
    sellingPrice?: number;
    isDiscount?: boolean;
    category: WebCategory | string;
    type: WebType | string;
    link?: string;
    createdAt?: string;
}

function DesignWebPage() {
    const [activeFilter, setActiveFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);
    const [direction, setDirection] = useState<"left" | "right">("right");

    // State cho slider images từ API
    const [sliderImages, setSliderImages] = useState<SliderImage[]>([]);
    const [loadingSliders, setLoadingSliders] = useState(true);

    // State cho categories và types từ API
    const [categories, setCategories] = useState<WebCategory[]>([]);
    const [types, setTypes] = useState<WebType[]>([]);
    // State cho products (giao diện web) từ API
    const [products, setProducts] = useState<WebProduct[]>([]);
    const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    // State cho modal hiển thị chi tiết sản phẩm
    const [detailOpen, setDetailOpen] = useState<boolean>(false);
    const [selectedProduct, setSelectedProduct] = useState<WebProduct | null>(null);
    // State để hiển thị form mua ngay
    const [showBuyForm, setShowBuyForm] = useState(false);
    const [buyProduct, setBuyProduct] = useState<WebProduct | null>(null);
    const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0123456789');
    const [showAll, setShowAll] = useState(false);
    const COLLAPSED_COUNT = 12; // 3 hàng × 4 cột trên desktop xl

    // Fetch categories và types từ API
    useEffect(() => {
        const fetchCategoriesAndTypes = async () => {
            try {
                const [catRes, typeRes] = await Promise.all([
                    fetch('/api/admin/web-category'),
                    fetch('/api/admin/web-type')
                ]);
                const catData = await catRes.json();
                const typeData = await typeRes.json();
                if (catData.categories) {
                    setCategories(catData.categories);
                }
                if (typeData.types) {
                    setTypes(typeData.types);
                }
            } catch (error) {
                console.error('Lỗi lấy danh mục và loại:', error);
            }
        };
        fetchCategoriesAndTypes();
    }, []);

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event: globalThis.MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.category-dropdown')) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    // Fetch slider images từ API
    useEffect(() => {
        const fetchSliders = async () => {
            try {
                const res = await fetch('/api/sliders');
                const data = await res.json();
                if (data.sliders) {
                    setSliderImages(data.sliders);
                }
            } catch (error) {
                console.error('Lỗi lấy danh sách slider:', error);
            } finally {
                setLoadingSliders(false);
            }
        };
        fetchSliders();
    }, []);

    // Fetch site settings to get Zalo link for CTA
    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                let zaloRaw = data?.zaloLink || data?.socials?.zalo || data?.zalo || data?.zaloNumber;
                if (!zaloRaw && Array.isArray(data?.support)) {
                    const found = data.support.find((s: SupportEntry) => {
                        const label = String(s?.label || '').toLowerCase();
                        const href = String(s?.href || '');
                        const value = String(s?.value || '');
                        return label.includes('zalo') || href.includes('zalo') || value.includes('zalo');
                    });
                    if (found) zaloRaw = (found.href as string) || (found.value as string) || (found.phone as string) || (found.tel as string) || (found as unknown as string);
                }
                if (zaloRaw) {
                    let href = String(zaloRaw);
                    if (!/^https?:\/\//i.test(href)) {
                        const digits = href.replace(/[^0-9+]/g, '');
                        href = `https://zalo.me/${digits}`;
                    }
                    setZaloHref(href);
                }
            } catch (error) {
                // ignore
                console.error('Lỗi lấy site settings:', error);
            }
        })();
        return () => { mounted = false; };
    }, []);

    // Fetch products từ API (giao diện web quản trị thêm)
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch('/api/admin/web-product');
                const data = await res.json();
                if (data.products) {
                    setProducts(data.products);
                }
            } catch (error) {
                console.error('Lỗi lấy danh sách sản phẩm web:', error);
            } finally {
                setLoadingProducts(false);
            }
        };
        fetchProducts();
    }, []);

    // Helper: loại bỏ thẻ HTML để hiển thị preview text ngắn gọn
    const stripHtml = (html?: string) => {
        if (!html) return '';
        try {
            const tmp = document.createElement('div');
            tmp.innerHTML = html;
            return tmp.textContent || tmp.innerText || '';
        } catch {
            return html.replace(/<[^>]*>?/gm, '');
        }
    };

    // Helper: decode HTML entities (nếu nội dung được lưu escaped như &lt;p&gt;...)
    const decodeHtmlEntities = (html?: string) => {
        if (!html) return '';
        try {
            const txt = document.createElement('textarea');
            txt.innerHTML = html;
            return txt.value;
        } catch {
            return html;
        }
    };

    // Helper: chuyển tên website thành URL slug (hỗ trợ tiếng Việt)
    const getProductSlug = (name: string) => {
        let slug = name.toLowerCase().trim();

        // Map Vietnamese characters to Latin
        const vietnameseMap: Record<string, string> = {
            'à': 'a', 'á': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
            'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ẳ': 'a', 'ẵ': 'a', 'ặ': 'a',
            'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ậ': 'a',
            'è': 'e', 'é': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
            'ê': 'e', 'ề': 'e', 'ế': 'e', 'ể': 'e', 'ễ': 'e', 'ệ': 'e',
            'ì': 'i', 'í': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
            'ò': 'o', 'ó': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
            'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ổ': 'o', 'ỗ': 'o', 'ộ': 'o',
            'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ở': 'o', 'ỡ': 'o', 'ợ': 'o',
            'ù': 'u', 'ú': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
            'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ử': 'u', 'ữ': 'u', 'ự': 'u',
            'ỳ': 'y', 'ý': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y',
            'đ': 'd'
        };

        for (const [vietnamese, latin] of Object.entries(vietnameseMap)) {
            slug = slug.replaceAll(vietnamese, latin);
        }

        return slug
            .replace(/\s+/g, '-')      // thay khoảng trắng bằng dấu gạch ngang
            .replace(/[^a-z0-9-]/g, '') // loại bỏ ký tự đặc biệt
            .replace(/-+/g, '-')        // loại bỏ gạch ngang liên tiếp
            .replace(/^-+|-+$/g, '');   // loại bỏ dấu gạch đầu/cuối
    };

    // State cho swipe/drag
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [dragOffset, setDragOffset] = useState(0);
    const sliderRef = useRef<HTMLDivElement>(null);
    const filterScrollRef = useRef<HTMLDivElement>(null);
    const filterBarRef = useRef<HTMLDivElement | null>(null);
    // refs for category buttons so we can portal dropdowns to body and position them
    const categoryButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    function DropdownPortal({ anchor, anchorBar, open, children }: { anchor: HTMLElement | null, anchorBar?: HTMLElement | null, open: boolean, children: React.ReactNode }) {
        const [style, setStyle] = useState<{ left: number; top: number; width: number } | null>(null);
        const elRef = useRef<HTMLDivElement | null>(null);

        // Compute initial left and width, then after mount measure dropdown height
        useLayoutEffect(() => {
            if (!open || !anchor) return;
            const rect = anchor.getBoundingClientRect();
            const width = Math.max(200, rect.width);
            const left = rect.left + window.scrollX;
            // temporary top (below) so element can render and be measured
            const tempTop = rect.bottom + window.scrollY + 8;
            setStyle({ left, top: tempTop, width });
        }, [open, anchor]);

        // After portal content renders, measure and place above the anchor or align to filter bar top
        useLayoutEffect(() => {
            if (!open || !anchor) return;
            const rect = anchor.getBoundingClientRect();
            const el = elRef.current;
            if (!el) return;
            const dropRect = el.getBoundingClientRect();
            const height = dropRect.height;
            let top = rect.top + window.scrollY - height - 8;
            // If anchorBar provided, align dropdown top to the top of the filter bar
            if (anchorBar) {
                const barRect = anchorBar.getBoundingClientRect();
                top = barRect.top + window.scrollY;
            }
            const left = rect.left + window.scrollX;
            setStyle({ left, top, width: Math.max(200, rect.width) });
        }, [open, anchor, children]);

        if (!open || !anchor || !style) return null;

        return createPortal(
            <div
                ref={elRef}
                style={{ position: 'absolute', left: style.left, top: style.top, width: style.width, zIndex: 9999 }}
            >
                {children}
            </div>,
            document.body
        );
    }

    // Chuyển slide trước (trượt từ trái sang)
    const prevSlide = () => {
        if (isAnimating) return;
        setDirection("left");
        setIsAnimating(true);
        setTimeout(() => {
            setCurrentSlide((prev) => (prev === 0 ? sliderImages.length - 1 : prev - 1));
            setIsAnimating(false);
        }, 500);
    };

    // Chuyển slide sau (trượt từ phải sang)
    const nextSlide = () => {
        if (isAnimating) return;
        setDirection("right");
        setIsAnimating(true);
        setTimeout(() => {
            setCurrentSlide((prev) => (prev === sliderImages.length - 1 ? 0 : prev + 1));
            setIsAnimating(false);
        }, 500);
    };

    // Chuyển đến slide cụ thể
    const goToSlide = (index: number) => {
        if (isAnimating || index === currentSlide) return;
        setDirection(index > currentSlide ? "right" : "left");
        setIsAnimating(true);
        setTimeout(() => {
            setCurrentSlide(index);
            setIsAnimating(false);
        }, 500);
    };

    // Touch events cho điện thoại
    const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
        if (isAnimating) return;
        setIsDragging(true);
        setStartX(e.touches[0].clientX);
    };

    const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        const currentX = e.touches[0].clientX;
        const diff = currentX - startX;
        setDragOffset(diff);
    };

    const handleTouchEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);

        // Nếu kéo quá 50px thì chuyển slide
        if (dragOffset > 50) {
            prevSlide();
        } else if (dragOffset < -50) {
            nextSlide();
        }
        setDragOffset(0);
    };

    // Mouse events cho desktop
    const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
        if (isAnimating) return;
        setIsDragging(true);
        setStartX(e.clientX);
        e.preventDefault();
    };

    const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        const currentX = e.clientX;
        const diff = currentX - startX;
        setDragOffset(diff);
    };

    const handleMouseUp = () => {
        if (!isDragging) return;
        setIsDragging(false);

        // Nếu kéo quá 50px thì chuyển slide
        if (dragOffset > 50) {
            prevSlide();
        } else if (dragOffset < -50) {
            nextSlide();
        }
        setDragOffset(0);
    };

    const handleMouseLeave = () => {
        if (isDragging) {
            handleMouseUp();
        }
    };

    // Scroll filter left/right
    const scrollFilterToDirection = (direction: 'left' | 'right') => {
        if (filterScrollRef.current) {
            const container = filterScrollRef.current;
            const scrollAmount = 300;
            if (direction === 'left') {
                container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
            } else {
                container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }
        }
    };

    // Auto-play slider
    useEffect(() => {
        if (sliderImages.length === 0) return;

        const interval = setInterval(() => {
            setDirection("right");
            setIsAnimating(true);
            setTimeout(() => {
                setCurrentSlide((prev) => (prev === sliderImages.length - 1 ? 0 : prev + 1));
                setIsAnimating(false);
            }, 500);
        }, 4000); // Change slide every 4 seconds

        return () => clearInterval(interval);
    }, [sliderImages.length]);

    const scrollToPriceQuote = () => {
        try {
            const el = document.getElementById('price-quote');
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        } catch (e) {
            // fallback: navigate to anchor
            window.location.hash = '#price-quote';
        }
    };

    return (
        <>
            <Header />
            {/* Hero Section - Nền trắng hiện đại với hiệu ứng động */}
            <div className="relative bg-white w-full py-20 lg:py-28 px-4 md:px-8 overflow-hidden">
                {/* Hiệu ứng nền động - các hình tròn mờ chuyển động */}
                <div className="absolute top-0 left-0 w-72 h-72 bg-orange-100 rounded-full blur-3xl opacity-50 animate-pulse"></div>
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-red-100 rounded-full blur-3xl opacity-40 animate-pulse" style={{ animationDelay: '1s' }}></div>
                <div className="absolute top-1/2 left-1/3 w-48 h-48 bg-yellow-100 rounded-full blur-2xl opacity-30 animate-bounce" style={{ animationDuration: '3s' }}></div>

                <div className="relative max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 z-10">
                    {/* Phần thông tin dịch vụ */}
                    <div className="flex-1 text-center lg:text-left animate-fade-in-up order-1 lg:order-1">
                        {/* Tagline */}
                        <p className="text-sm md:text-base font-semibold text-orange-500 uppercase tracking-widest mb-3 animate-slide-in-left" style={{ animationDelay: '0.2s' }}>
                            Dịch vụ thiết kế chuyên nghiệp
                        </p>

                        {/* Tiêu đề chính với gradient */}
                        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-gray-900 mb-5 leading-tight">
                            THIẾT KẾ{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 animate-gradient-x">
                                WEBSITE
                            </span>
                        </h1>

                        {/* Subtitle */}
                        <h2 className="text-xl md:text-2xl font-semibold text-gray-600 mb-6">
                            Chuyên Nghiệp – <span className="text-red-500">Chuẩn SEO</span> – Trọn Gói
                        </h2>

                        {/* Mô tả */}
                        <p className="text-base md:text-lg text-gray-600 mb-6 max-w-xl leading-relaxed">
                            <b className="text-gray-800">Thiết kế website</b> chuẩn SEO giúp doanh nghiệp bứt phá trong kỷ nguyên số.
                            Đội ngũ <span className="font-bold text-orange-500">Anbi</span> cam kết mang đến giải pháp chuyên nghiệp,
                            tối ưu trải nghiệm người dùng và giúp thương hiệu của bạn nổi bật.
                        </p>

                        {/* Danh sách tính năng với icon */}
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8 text-gray-700">
                            <li className="flex items-center gap-2 hover:translate-x-1 transition-transform duration-300">
                                <span className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full text-sm">✓</span>
                                Giao diện độc quyền, phù hợp ngành nghề
                            </li>
                            <li className="flex items-center gap-2 hover:translate-x-1 transition-transform duration-300">
                                <span className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full text-sm">✓</span>
                                Tối ưu tốc độ, thân thiện di động
                            </li>
                            <li className="flex items-center gap-2 hover:translate-x-1 transition-transform duration-300">
                                <span className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full text-sm">✓</span>
                                Chuẩn SEO, dễ dàng lên top Google
                            </li>
                            <li className="flex items-center gap-2 hover:translate-x-1 transition-transform duration-300">
                                <span className="w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full text-sm">✓</span>
                                Bảo mật cao, dễ quản trị
                            </li>
                        </ul>

                        {/* Nút CTA với hiệu ứng */}
                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                            <a href={zaloHref} target="_blank" rel="noopener noreferrer" className="group inline-flex px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-full shadow-xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 transition-all duration-300 text-lg items-center justify-center gap-2">
                                Nhận tư vấn miễn phí
                                <span className="group-hover:translate-x-1 transition-transform duration-300">→</span>
                            </a>
                            {/* <button onClick={scrollToPriceQuote} className="px-8 py-4 border-2 border-orange-500 text-orange-600 font-bold rounded-full hover:bg-orange-50 transition-all duration-300 text-lg">
                                Xem báo giá
                            </button> */}
                        </div>
                    </div>

                    {/* Phần hình ảnh minh họa với hiệu ứng - Slider */}
                    <div className="flex-1 w-full flex justify-center items-center relative px-4 order-2 lg:order-2 mt-8 lg:mt-0">
                        {/* Nền gradient mờ */}
                        <div className="absolute w-full h-full bg-gradient-to-br from-green-50 to-emerald-50 rounded-3xl opacity-80"></div>

                        {/* Hiển thị khi đang loading hoặc chưa có slider */}
                        {loadingSliders ? (
                            <div className="relative z-10 w-full max-w-md py-16 text-center">
                                <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                                <p className="text-gray-500">Đang tải giao diện...</p>
                            </div>
                        ) : sliderImages.length === 0 ? (
                            <div className="relative z-10 w-full max-w-md py-16 text-center">
                                <Images className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                <p className="text-gray-500 text-lg">Chưa có giao diện nào</p>
                                <p className="text-gray-400 text-sm mt-2">Vui lòng thêm ảnh slider trong trang quản trị</p>
                            </div>
                        ) : (
                            <>
                                {/* Nút mũi tên trái */}
                                <button
                                    onClick={prevSlide}
                                    className="absolute left-0 sm:left-2 lg:left-4 z-30 w-10 h-10 sm:w-12 sm:h-12 bg-white hover:bg-orange-500 text-gray-600 hover:text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 border-2 border-gray-200 hover:border-orange-500"
                                >
                                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                                </button>

                                {/* Slider Container với ảnh mờ 2 bên */}
                                <div
                                    ref={sliderRef}
                                    className={`relative z-10 w-full max-w-2xl flex items-center justify-center py-8 overflow-hidden select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                                    onTouchStart={handleTouchStart}
                                    onTouchMove={handleTouchMove}
                                    onTouchEnd={handleTouchEnd}
                                    onMouseDown={handleMouseDown}
                                    onMouseMove={handleMouseMove}
                                    onMouseUp={handleMouseUp}
                                    onMouseLeave={handleMouseLeave}
                                >
                                    {/* Ảnh mờ bên trái - Ẩn trên mobile */}
                                    <div className={`hidden lg:block absolute left-0 w-32 lg:w-40 h-[300px] z-0 -translate-x-4 scale-90 transition-all duration-500 ${isAnimating && direction === "left" ? "translate-x-8 opacity-100 scale-95" : isAnimating && direction === "right" ? "-translate-x-12 opacity-0 scale-75" : ""
                                        }`}>
                                        <div className="w-full h-full bg-white rounded-xl shadow-lg overflow-hidden opacity-50 blur-[1px]">
                                            <Image
                                                src={sliderImages[(currentSlide - 1 + sliderImages.length) % sliderImages.length].url}
                                                alt={sliderImages[(currentSlide - 1 + sliderImages.length) % sliderImages.length].alt || "Previous"}
                                                width={320}
                                                height={300}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>

                                    {/* Ảnh chính ở giữa - Hiệu ứng trượt ngang */}
                                    <div
                                        className="relative z-20 w-full max-w-md mx-4 sm:mx-8 lg:mx-16 overflow-hidden"
                                        style={{ height: '380px' }}
                                    >
                                        <div
                                            className={isDragging ? "" : "transition-all duration-500 ease-in-out"}
                                            style={{
                                                transform: isDragging
                                                    ? `translateX(${dragOffset}px)`
                                                    : isAnimating
                                                        ? direction === "right"
                                                            ? 'translateX(-100%)'
                                                            : 'translateX(100%)'
                                                        : 'translateX(0)',
                                                opacity: isAnimating ? 0 : 1
                                            }}
                                        >
                                            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
                                                {/* Hình ảnh */}
                                                <div className="relative overflow-hidden">
                                                    {sliderImages[currentSlide].link ? (
                                                        <a
                                                            href={sliderImages[currentSlide].link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="block cursor-pointer"
                                                        >
                                                            <Image
                                                                src={sliderImages[currentSlide].url}
                                                                alt={sliderImages[currentSlide].alt || "Giao diện"}
                                                                width={800}
                                                                height={320}
                                                                className="w-full h-64 object-cover transition-transform duration-700 hover:scale-105"
                                                            />
                                                        </a>
                                                    ) : (
                                                        <Image
                                                            src={sliderImages[currentSlide].url}
                                                            alt={sliderImages[currentSlide].alt || "Giao diện"}
                                                            width={800}
                                                            height={320}
                                                            className="w-full h-64 object-cover transition-transform duration-700 hover:scale-105"
                                                        />
                                                    )}
                                                </div>

                                                {/* Thông tin giao diện */}
                                                <div className="p-5 text-center bg-white">
                                                    {sliderImages[currentSlide].link ? (
                                                        <a
                                                            href={sliderImages[currentSlide].link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-xl font-bold text-gray-800 mb-3 hover:text-orange-500 transition-colors cursor-pointer block"
                                                        >
                                                            {sliderImages[currentSlide].alt || "Giao diện web"}
                                                            <span className="text-orange-500 text-sm ml-2">→</span>
                                                        </a>
                                                    ) : (
                                                        <h3 className="text-xl font-bold text-gray-800 mb-3">{sliderImages[currentSlide].alt || "Giao diện web"}</h3>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ảnh mờ bên phải - Ẩn trên mobile */}
                                    <div className={`hidden lg:block absolute right-0 w-32 lg:w-40 h-[300px] z-0 translate-x-4 scale-90 transition-all duration-500 ${isAnimating && direction === "right" ? "-translate-x-8 opacity-100 scale-95" : isAnimating && direction === "left" ? "translate-x-12 opacity-0 scale-75" : ""
                                        }`}>
                                        <div className="w-full h-full bg-white rounded-xl shadow-lg overflow-hidden opacity-50 blur-[1px]">
                                            <Image
                                                src={sliderImages[(currentSlide + 1) % sliderImages.length].url}
                                                alt={sliderImages[(currentSlide + 1) % sliderImages.length].alt || "Next"}
                                                width={320}
                                                height={300}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>

                                    {/* Dots indicator */}
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex justify-center gap-2">
                                        {sliderImages.map((_, index) => (
                                            <button
                                                key={index}
                                                onClick={() => goToSlide(index)}
                                            // className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${currentSlide === index
                                            //     ? 'bg-orange-500 w-6'
                                            //     : 'bg-gray-300 hover:bg-gray-400'
                                            //     }`}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Nút mũi tên phải */}
                                <button
                                    onClick={nextSlide}
                                    className="absolute right-0 sm:right-2 lg:right-4 z-30 w-10 h-10 sm:w-12 sm:h-12 bg-white hover:bg-orange-500 text-gray-600 hover:text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 border-2 border-gray-200 hover:border-orange-500"
                                >
                                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* CSS Animation tùy chỉnh */}
            <style jsx>{`
                @keyframes gradient-x {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
                .animate-gradient-x {
                    background-size: 200% 200%;
                    animation: gradient-x 3s ease infinite;
                }
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.8s ease-out forwards;
                }
                @keyframes slide-in-left {
                    from { opacity: 0; transform: translateX(-30px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .animate-slide-in-left {
                    animation: slide-in-left 0.6s ease-out forwards;
                }
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin-slow {
                    animation: spin-slow 20s linear infinite;
                }

                /* Description HTML styles for product modal */
                .description-html img { max-width: 100%; height: auto; display: block; margin: 0.5rem 0; }
                .description-html p { margin-bottom: 0.75rem; }
                .description-html iframe { max-width: 100%; }

                /* Hide scrollbar while keeping functionality */
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
            <AboutPageWeb />


            {/* Filter Section - Thanh lọc giao diện */}
            <div className="bg-white border-b border-gray-200 py-3 md:py-4 sticky top-0 z-40 backdrop-blur-sm bg-white/95">
                <div className="max-w-7xl mx-auto px-3 md:px-8">
                    <div ref={filterBarRef} className="relative">
                        {/* Left Arrow */}
                        <button
                            onClick={() => scrollFilterToDirection('left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 flex md:hidden bg-white/30 backdrop-blur-sm rounded-full p-1.5 sm:p-2 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                        >
                            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                        </button>

                        <div
                            ref={filterScrollRef}
                            className="flex overflow-x-auto md:flex-wrap md:items-center md:justify-start md:gap-2 lg:gap-6 gap-1 scrollbar-hide px-8 sm:px-12 md:px-0"
                        >
                            {/* Nút Tất cả */}
                            <button
                                onClick={() => {
                                    setActiveFilter("all");
                                    setOpenDropdown(null);
                                    setShowAll(false);
                                }}
                                className={`flex items-center gap-2 px-4 md:px-4 py-2 font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-300 relative group flex-shrink-0 ${activeFilter === "all"
                                    ? "text-orange-600"
                                    : "text-gray-600 hover:text-orange-600"
                                    }`}
                            >
                                <Grid3X3 className="w-4 md:w-5 h-4 md:h-5 text-orange-500" />
                                <span>Tất cả</span>
                                {activeFilter === "all" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></span>}
                            </button>

                            {/* Nút Khuyến mãi */}
                            <button
                                onClick={() => {
                                    setActiveFilter("sale");
                                    setOpenDropdown(null);
                                    setShowAll(false);
                                }}
                                className={`flex items-center gap-2 px-4 md:px-4 py-2 font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-300 relative group flex-shrink-0 ${activeFilter === "sale"
                                    ? "text-orange-600"
                                    : "text-gray-600 hover:text-orange-600"
                                    }`}
                            >
                                <Tag className="w-4 md:w-5 h-4 md:h-5 text-orange-500" />
                                <span>Khuyến mãi</span>
                                {activeFilter === "sale" && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></span>}
                            </button>

                            {/* Danh mục từ database với dropdown types */}
                            {categories.map((cat) => {
                                const isActive = activeFilter === cat._id;
                                const isOpen = openDropdown === cat._id;
                                // Lọc các types thuộc category này
                                const categoryTypes = types.filter((t) => {
                                    if (typeof t.category === 'object' && t.category !== null) {
                                        return t.category._id === cat._id;
                                    }
                                    return t.category === cat._id;
                                });
                                // Nếu activeFilter hiện tại là 1 type thuộc category này, lấy type để hiển thị tên
                                const activeTypeForCat = categoryTypes.find(t => t._id === activeFilter) || null;

                                return (
                                    <div key={cat._id} className="relative category-dropdown flex-shrink-0">
                                        <button
                                            ref={(el) => { categoryButtonRefs.current[cat._id] = el; }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveFilter(cat._id);
                                                setOpenDropdown(isOpen ? null : cat._id);
                                                setShowAll(false);
                                            }}
                                            className={`flex items-center gap-2 px-4 md:px-4 py-2 font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-300 relative group ${isActive
                                                ? "text-orange-600"
                                                : "text-gray-600 hover:text-orange-600"
                                                }`}
                                        >
                                            <Layers className="w-4 md:w-5 h-4 md:h-5 text-orange-500" />
                                            <span>{activeTypeForCat ? activeTypeForCat.name : cat.name}</span>
                                            {categoryTypes.length > 0 && (
                                                <ChevronDown className={`w-3 md:w-4 h-3 md:h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                                            )}
                                            {isActive && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-400 to-orange-600 rounded-full"></span>}
                                        </button>

                                        {/* Dropdown menu cho types */}
                                        {isOpen && categoryTypes.length > 0 && (
                                            <DropdownPortal anchor={categoryButtonRefs.current[cat._id] || null} anchorBar={filterBarRef.current} open={isOpen}>
                                                <div className="bg-white border border-gray-200 rounded-xl shadow-xl z-50 min-w-[200px] py-2 backdrop-blur-sm">
                                                    {categoryTypes.map((type) => (
                                                        <button
                                                            key={type._id}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setActiveFilter(type._id);
                                                                setOpenDropdown(null);
                                                                setShowAll(false);
                                                            }}
                                                            className={`w-full text-left px-4 py-2.5 text-xs md:text-sm font-medium transition-all duration-200 ${activeFilter === type._id
                                                                ? "bg-orange-50 text-orange-600 border-l-2 border-orange-600"
                                                                : "text-gray-600 hover:bg-gray-50 hover:text-orange-600 border-l-2 border-transparent"
                                                                }`}
                                                        >
                                                            {type.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            </DropdownPortal>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Right Arrow */}
                        <button
                            onClick={() => scrollFilterToDirection('right')}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 flex md:hidden bg-white/30 backdrop-blur-sm rounded-full p-1.5 sm:p-2 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                        >
                            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-700" />
                        </button>
                    </div>
                </div>
            </div>
            {/* Thanh tìm kiếm - modern */}
            <div className="bg-white">
                <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
                    <form
                        onSubmit={(e) => { e.preventDefault(); /* keep filtering via searchTerm state */ }}
                        className="flex flex-col md:flex-row items-center gap-3"
                        aria-label="Tìm giao diện"
                    >
                        <div className="relative flex-1 w-full">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><Search className="w-5 h-5" /></span>
                            <input
                                type="text"
                                placeholder="Tìm giao diện theo từ khóa, ví dụ: bán hàng, spa, nhà hàng..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setShowAll(false); }}
                                className="w-full text-sm md:text-base pl-14 pr-28 md:pr-36 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-orange-100 focus:border-orange-400 transition"
                                aria-label="Tìm giao diện theo từ khóa"
                            />

                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-28 md:right-36 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 px-3"
                                    aria-label="Xóa tìm kiếm"
                                >
                                    ✕
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => { setActiveFilter('all'); setShowAll(false); }}
                                className="absolute right-2 md:right-2 top-1/2 -translate-y-1/2 bg-orange-50 text-orange-600 px-3 py-1.5 rounded-full inline-flex items-center gap-2 border border-orange-100 hover:bg-orange-100"
                                aria-label="Bộ lọc"
                            >
                                <span className="hidden sm:inline">Bộ lọc</span>
                                <span className="sm:hidden text-sm">Lọc</span>
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="w-full md:w-auto mt-2 md:mt-0 px-6 py-3 bg-orange-500 text-white rounded-full font-semibold hover:bg-orange-600 transition"
                        >
                            Tìm giao diện
                        </button>
                    </form>
                </div>
            </div>

            {/* Section: Giao diện được mua nhiều nhất */}
            <div className="bg-white py-16 px-4 md:px-8">
                <div className="max-w-7xl mx-auto">
                    {/* Tiêu đề section */}
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-extrabold text-orange-600 mb-4 italic">
                            Giao diện web được mua nhiều nhất
                        </h2>
                        <p className="text-gray-500 text-lg max-w-2xl mx-auto">
                            Những mẫu thiết kế Website được nhiều người dùng nhất
                        </p>
                    </div>

                    {/* Lưu ý về giá */}
                    <div className="bg-blue-50 border-l-4 border-blue-500 px-4 py-3 mb-10 max-w-4xl mx-auto inline-block">
                        <p className="text-sm text-gray-700">
                            <span className="font-semibold text-blue-600">Lưu ý:</span> Giá đã bao gồm thiết kế + tên miền (1 năm) và bảo hành 6 tháng. Website sẽ được chỉnh sửa theo nhu cầu của bạn
                        </p>
                    </div>

                    {/* Grid hiển thị templates lấy từ API quản trị */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                        {loadingProducts ? (
                            // Loading placeholders
                            [1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                                <div
                                    key={item}
                                    className="animate-pulse group bg-white rounded-xl overflow-hidden shadow-md transition-all duration-300 border border-gray-100"
                                >
                                    <div className="relative h-48 bg-gray-100 flex items-center justify-center">
                                        <div className="text-gray-300 text-center">
                                            <div className="w-16 h-16 mx-auto mb-2 bg-gray-200 rounded-lg"></div>
                                            <span className="text-sm">Đang tải...</span>
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
                                        <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            // Filter và hiển thị products
                            (() => {
                                const term = searchTerm.trim().toLowerCase();
                                const filtered = products.filter((p) => {
                                    // Filter theo activeFilter
                                    if (activeFilter === 'all') return true;
                                    if (activeFilter === 'sale') return !!p.isDiscount;
                                    // Kiểm tra category hoặc type
                                    const catId = typeof p.category === 'object' && p.category ? (p.category as WebCategory)._id : (p.category as string);
                                    const typeId = typeof p.type === 'object' && p.type ? (p.type as WebType)._id : (p.type as string);
                                    if (activeFilter === catId || activeFilter === typeId) return true;
                                    return false;
                                }).filter((p) => {
                                    if (!term) return true;
                                    return p.name.toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term);
                                });

                                if (filtered.length === 0) {
                                    return (
                                        <div className="col-span-1 sm:col-span-2 lg:col-span-3 xl:col-span-4 text-center text-gray-500 py-12">
                                            Không tìm thấy giao diện phù hợp.
                                        </div>
                                    );
                                }

                                const displayedProducts = showAll ? filtered : filtered.slice(0, COLLAPSED_COUNT);
                                return displayedProducts.map((prod) => (
                                    <div

                                        key={prod._id}
                                        className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 flex flex-col h-full mx-auto w-full"
                                    >
                                        <div className="relative h-32 sm:h-44 bg-gray-50 flex items-center justify-center overflow-hidden">
                                            <Image
                                                src={prod.image || '/placeholder-templates.png'}
                                                alt={prod.name}
                                                width={400}
                                                height={220}
                                                className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                            />
                                            {prod.isDiscount && (
                                                <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded shadow">SALE</span>
                                            )}

                                            {/* Overlay khi hover - lớn hơn, có label */}
                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                                <div className="flex items-center gap-4 px-4">
                                                    <a href={`/services/design-web/${getProductSlug(prod.name)}`} className="flex flex-col items-center">
                                                        <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-105 hover:bg-orange-500 hover:text-white">
                                                            <Eye size={20} />
                                                        </span>
                                                        <span className="mt-2 text-xs text-white/90">Xem</span>
                                                    </a>
                                                    {prod.link && (
                                                        <a href={prod.link} target="_blank" rel="noreferrer" className="flex flex-col items-center">
                                                            <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transform transition-all duration-200 hover:scale-105 hover:bg-blue-500 hover:text-white">
                                                                <ExternalLink size={20} />
                                                            </span>
                                                            <span className="mt-2 text-xs text-white/90">Demo</span>
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-2.5 sm:p-5 flex flex-col flex-1 gap-1 sm:gap-2">
                                            <h3 className="text-xs sm:text-base font-bold text-gray-800 leading-tight line-clamp-2">{prod.name}</h3>
                                            <p className="text-[10px] sm:text-xs text-gray-500">{typeof prod.category === 'object' ? (prod.category as WebCategory).name : ''}</p>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-sm sm:text-xl font-extrabold text-orange-600">{prod.sellingPrice ? prod.sellingPrice.toLocaleString() + '₫' : 'Liên hệ'}</span>
                                                {prod.originalPrice && <span className="text-[10px] sm:text-xs text-gray-400 line-through">{prod.originalPrice.toLocaleString() + '₫'}</span>}
                                            </div>
                                            <p className="text-[10px] sm:text-sm text-gray-600 line-clamp-2 sm:line-clamp-3 sm:min-h-[48px]">{stripHtml(prod.description)}</p>
                                            <div className="mt-auto pt-2 sm:pt-4 flex gap-1.5 sm:gap-2 justify-center">
                                                <a
                                                    href={prod.link || '#'}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex-1 px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm bg-white border border-orange-600 text-orange-600 rounded-full font-semibold hover:bg-orange-50 text-center transition-all duration-200"
                                                >
                                                    Xem thử
                                                </a>
                                                <a
                                                    href={`/services/design-web/${getProductSlug(prod.name)}`}
                                                    className="flex-1 px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm bg-orange-500 text-white rounded-full font-semibold hover:bg-orange-600 text-center transition-all duration-200"
                                                >
                                                    Chi tiết
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                ));
                            })()
                        )}
                    </div>

                    {/* Nút Xem thêm / Thu gọn */}
                    {!loadingProducts && (() => {
                        const term = searchTerm.trim().toLowerCase();
                        const filteredLen = products.filter((p) => {
                            if (activeFilter === 'all') return true;
                            if (activeFilter === 'sale') return !!p.isDiscount;
                            const catId = typeof p.category === 'object' && p.category ? (p.category as WebCategory)._id : (p.category as string);
                            const typeId = typeof p.type === 'object' && p.type ? (p.type as WebType)._id : (p.type as string);
                            return activeFilter === catId || activeFilter === typeId;
                        }).filter((p) => {
                            if (!term) return true;
                            return p.name.toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term);
                        }).length;
                        if (filteredLen <= COLLAPSED_COUNT) return null;
                        return (
                            <div className="mt-10 flex justify-center">
                                <button
                                    onClick={() => setShowAll(prev => !prev)}
                                    className="px-8 py-3 bg-white border-2 border-orange-500 text-orange-600 font-semibold rounded-full hover:bg-orange-50 transition-all duration-300 flex items-center gap-2 shadow-md"
                                >
                                    {showAll ? 'Thu gọn' : `Xem thêm (${filteredLen - COLLAPSED_COUNT} giao diện nữa)`}
                                    <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showAll ? 'rotate-180' : ''}`} />
                                </button>
                            </div>
                        );
                    })()}

                    {/* Product Detail Modal */}
                    {detailOpen && selectedProduct && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
                            <div className="bg-white rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl max-h-[90vh]">
                                <div className="grid grid-cols-1 md:grid-cols-2 h-full">
                                    <div className="md:h-auto h-64 bg-gray-100 flex items-center justify-center">
                                        <Image src={selectedProduct.image || '/placeholder-templates.png'} alt={selectedProduct.name} width={600} height={360} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="p-6 overflow-y-auto max-h-[90vh]">
                                        <h3 className="text-3xl font-extrabold text-gray-900 mb-2">{selectedProduct.name}</h3>
                                        <p className="text-sm text-gray-500 mb-4">{typeof selectedProduct.category === 'object' ? (selectedProduct.category as WebCategory).name : ''} • {typeof selectedProduct.type === 'object' ? (selectedProduct.type as WebType).name : ''}</p>
                                        <div className="flex items-baseline gap-4 mb-4">
                                            <div className="text-4xl font-extrabold text-orange-400">{selectedProduct.sellingPrice ? selectedProduct.sellingPrice.toLocaleString() + '₫' : 'Liên hệ'}</div>
                                            {selectedProduct.originalPrice && (
                                                <div className="text-sm text-gray-500 line-through">{selectedProduct.originalPrice.toLocaleString() + '₫'}</div>
                                            )}
                                        </div>
                                        <div className="text-gray-700 mb-6 leading-relaxed description-html" dangerouslySetInnerHTML={{ __html: decodeHtmlEntities(selectedProduct.description || '') }} />
                                        <div className="flex gap-3">
                                            <a href={selectedProduct.link || '#'} target="_blank" rel="noreferrer" className="px-6 py-3 bg-green-600 text-white rounded-full font-semibold">Xem demo</a>
                                            <button onClick={() => { setShowBuyForm(true); setBuyProduct(selectedProduct); }} className="px-6 py-3 bg-orange-500 text-white rounded-full font-semibold">Mua ngay</button>
                                            <button onClick={() => { setDetailOpen(false); setSelectedProduct(null); setShowBuyForm(false); setBuyProduct(null); }} className="px-4 py-3 bg-gray-100 text-gray-700 rounded-full">Đóng</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    {/* Modal BuyWebForm */}
                    {showBuyForm && buyProduct && (
                        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black bg-opacity-50 p-4">
                            <div className="bg-white rounded-xl w-full max-w-lg overflow-hidden shadow-2xl">
                                <div className="flex justify-end p-2">
                                    <button onClick={() => { setShowBuyForm(false); setBuyProduct(null); }} className="text-gray-500 hover:text-gray-700 text-2xl font-bold">×</button>
                                </div>
                                <div className="p-6">
                                    <BuyWebForm productName={buyProduct.name} productPrice={buyProduct.sellingPrice} productOriginalPrice={buyProduct.originalPrice} />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                <ZaloWidget />
            </div>
            <Footer />
        </>
    );
}

export default DesignWebPage;