"use client";
import Header from "@/app/components/layout/Header";
import { useState, useRef, TouchEvent, MouseEvent, useEffect, useLayoutEffect } from "react";
import { createPortal } from 'react-dom';
import { Search, Grid3X3, Tag, ChevronDown, ChevronLeft, ChevronRight, Images, Layers, Eye, ExternalLink } from "lucide-react";
import Image from 'next/image';
import BuyWebForm from "@/app/components/ui/design-web/BuyWebForm";
import Footer from "@/app/components/layout/Footer";
import AboutPageWeb from "@/app/components/ui/design-web/About";

import ZaloWidget from "@/app/components/ui/zalo2/page";
import MessengerWidget from "@/app/components/ui/messenger/page";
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
        }, [open, anchor, children, anchorBar]);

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

    // ---- Derived data dùng chung cho grid + nút "Xem thêm" (tránh lặp logic filter 2 nơi) ----
    const term = searchTerm.trim().toLowerCase();
    const filteredProducts = products.filter((p) => {
        if (activeFilter === 'all') return true;
        if (activeFilter === 'sale') return !!p.isDiscount;
        const catId = typeof p.category === 'object' && p.category ? (p.category as WebCategory)._id : (p.category as string);
        const typeId = typeof p.type === 'object' && p.type ? (p.type as WebType)._id : (p.type as string);
        return activeFilter === catId || activeFilter === typeId;
    }).filter((p) => {
        if (!term) return true;
        return p.name.toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term);
    });
    const displayedProducts = showAll ? filteredProducts : filteredProducts.slice(0, COLLAPSED_COUNT);
    const remainingCount = filteredProducts.length - COLLAPSED_COUNT;

    return (
        <>
            <Header />

            {/* ============ HERO ============ */}
            <section className="relative bg-white w-full overflow-hidden">
                {/* Nền trang trí */}
                <div className="pointer-events-none absolute -top-24 -right-24 w-[32rem] h-[32rem] bg-gradient-to-br from-orange-100 via-amber-50 to-transparent rounded-full blur-3xl opacity-70" />
                <div className="pointer-events-none absolute -bottom-32 -left-16 w-96 h-96 bg-gradient-to-tr from-red-50 to-transparent rounded-full blur-3xl opacity-60" />

                <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-16 lg:py-24">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

                        {/* Cột trái: nội dung */}
                        <div className="text-center lg:text-left">
                            <p className="text-sm md:text-base font-semibold text-orange-500 uppercase tracking-widest mb-3">
                                Dịch vụ thiết kế chuyên nghiệp
                            </p>

                            <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 leading-tight mb-4">
                                THIẾT KẾ{' '}
                                <span className="text-transparent bg-clip-text bg-linear-to-r from-orange-500 via-red-500 to-pink-500">
                                    WEBSITE
                                </span>
                            </h1>

                            <h2 className="text-xl md:text-2xl font-semibold text-gray-600 mb-6">
                                Chuyên nghiệp – <span className="text-red-500">chuẩn SEO</span> – trọn gói
                            </h2>

                            <p className="text-base md:text-lg text-gray-600 mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                                <b className="text-gray-800">Thiết kế website</b> chuẩn SEO giúp doanh nghiệp bứt phá trong kỷ nguyên số.
                                Đội ngũ <span className="font-bold text-orange-500">Anbi</span> cam kết mang đến giải pháp chuyên nghiệp,
                                tối ưu trải nghiệm người dùng và giúp thương hiệu của bạn nổi bật.
                            </p>

                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 mb-9 text-gray-700 max-w-xl mx-auto lg:mx-0">
                                {[
                                    'Giao diện độc quyền, phù hợp ngành nghề',
                                    'Tối ưu tốc độ, thân thiện di động',
                                    'Chuẩn SEO, dễ dàng lên top Google',
                                    'Bảo mật cao, dễ quản trị',
                                ].map((feature) => (
                                    <li key={feature} className="flex items-start gap-2.5 text-left">
                                        <span className="mt-0.5 w-5 h-5 shrink-0 flex items-center justify-center bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-full text-[10px]">✓</span>
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>

                            <div className="flex justify-center lg:justify-start">
                                <a
                                    href={zaloHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group inline-flex items-center gap-2 px-8 py-4 bg-linear-to-r from-orange-500 to-red-500 text-white font-bold rounded-full shadow-xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 transition-all duration-300 text-lg"
                                >
                                    Nhận tư vấn miễn phí
                                    <span className="group-hover:translate-x-1 transition-transform duration-300">→</span>
                                </a>
                            </div>
                        </div>

                        {/* Cột phải: slider giao diện */}
                        <div className="relative w-full flex justify-center items-center min-h-[420px]">
                            <div className="absolute inset-0 bg-linear-to-br from-orange-50 to-amber-50 rounded-3xl opacity-80" />

                            {loadingSliders ? (
                                <div className="relative z-10 text-center py-16">
                                    <div className="animate-spin w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4" />
                                    <p className="text-gray-500">Đang tải giao diện...</p>
                                </div>
                            ) : sliderImages.length === 0 ? (
                                <div className="relative z-10 text-center py-16">
                                    <Images className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                    <p className="text-gray-500 text-lg">Chưa có giao diện nào</p>
                                    <p className="text-gray-400 text-sm mt-2">Vui lòng thêm ảnh slider trong trang quản trị</p>
                                </div>
                            ) : (
                                <div className="relative z-10 w-full max-w-2xl flex items-center">
                                    {/* Khung ảnh + drag */}
                                    <div
                                        ref={sliderRef}
                                        className={`relative w-full flex items-center justify-center py-8 select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                                        onTouchStart={handleTouchStart}
                                        onTouchMove={handleTouchMove}
                                        onTouchEnd={handleTouchEnd}
                                        onMouseDown={handleMouseDown}
                                        onMouseMove={handleMouseMove}
                                        onMouseUp={handleMouseUp}
                                        onMouseLeave={handleMouseLeave}
                                    >
                                        <div className="relative z-20 w-full overflow-hidden rounded-2xl shadow-2xl border border-gray-100 bg-white">
                                            <div
                                                className={isDragging ? "" : "transition-all duration-500 ease-in-out"}
                                                style={{
                                                    transform: isDragging
                                                        ? `translateX(${dragOffset}px)`
                                                        : isAnimating
                                                            ? direction === "right" ? 'translateX(-100%)' : 'translateX(100%)'
                                                            : 'translateX(0)',
                                                    opacity: isAnimating ? 0 : 1
                                                }}
                                            >
                                                {sliderImages[currentSlide].link ? (
                                                    <a href={sliderImages[currentSlide].link} target="_blank" rel="noopener noreferrer" className="block">
                                                        <Image
                                                            src={sliderImages[currentSlide].url}
                                                            alt={sliderImages[currentSlide].alt || "Giao diện"}
                                                            width={800}
                                                            height={500}
                                                            className="w-full object-cover transition-transform duration-700 hover:scale-105"
                                                            style={{ maxHeight: '420px' }}
                                                        />
                                                    </a>
                                                ) : (
                                                    <Image
                                                        src={sliderImages[currentSlide].url}
                                                        alt={sliderImages[currentSlide].alt || "Giao diện"}
                                                        width={800}
                                                        height={500}
                                                        className="w-full object-cover"
                                                        style={{ maxHeight: '420px' }}
                                                    />
                                                )}

                                                <div className="p-4 text-center bg-white">
                                                    {sliderImages[currentSlide].link ? (
                                                        <a
                                                            href={sliderImages[currentSlide].link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-lg font-bold text-gray-800 hover:text-orange-500 transition-colors inline-flex items-center gap-1"
                                                        >
                                                            {sliderImages[currentSlide].alt || "Giao diện web"}
                                                            <span className="text-orange-500 text-sm">→</span>
                                                        </a>
                                                    ) : (
                                                        <h3 className="text-lg font-bold text-gray-800">{sliderImages[currentSlide].alt || "Giao diện web"}</h3>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Dots */}
                                        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex justify-center gap-2 z-30">
                                            {sliderImages.map((_, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => goToSlide(index)}
                                                    aria-label={`Đến giao diện ${index + 1}`}
                                                    className={`h-2 rounded-full transition-all duration-300 ${currentSlide === index ? 'bg-orange-500 w-5' : 'bg-gray-300 hover:bg-gray-400 w-2'}`}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* CSS Animation tùy chỉnh */}
            <style jsx>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.8s ease-out forwards;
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

            {/* ============ THANH LỌC (sticky) ============ */}
            <div className="border-b border-gray-200 sticky top-0 z-40 backdrop-blur-sm bg-white/95">
                <div className="max-w-7xl mx-auto px-3 md:px-8 py-3">
                    <div ref={filterBarRef} className="relative">
                        <button
                            onClick={() => scrollFilterToDirection('left')}
                            aria-label="Cuộn danh mục sang trái"
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 flex md:hidden bg-white/30 backdrop-blur-sm rounded-full p-1.5 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                        >
                            <ChevronLeft className="w-4 h-4 text-gray-700" />
                        </button>

                        <div
                            ref={filterScrollRef}
                            className="flex overflow-x-auto md:flex-wrap md:items-center md:justify-start gap-1.5 md:gap-2 scrollbar-hide px-8 md:px-0"
                        >
                            <button
                                onClick={() => { setActiveFilter("all"); setOpenDropdown(null); setShowAll(false); }}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-200 shrink-0 ${activeFilter === "all"
                                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-200"
                                    : "text-gray-600 hover:bg-orange-50 hover:text-orange-600"
                                    }`}
                            >
                                <Grid3X3 className="w-4 h-4 md:w-5 md:h-5" />
                                <span>Tất cả</span>
                            </button>

                            <button
                                onClick={() => { setActiveFilter("sale"); setOpenDropdown(null); setShowAll(false); }}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-200 shrink-0 ${activeFilter === "sale"
                                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-200"
                                    : "text-gray-600 hover:bg-orange-50 hover:text-orange-600"
                                    }`}
                            >
                                <Tag className="w-4 h-4 md:w-5 md:h-5" />
                                <span>Khuyến mãi</span>
                            </button>

                            {categories.map((cat) => {
                                const isActive = activeFilter === cat._id;
                                const isOpen = openDropdown === cat._id;
                                const categoryTypes = types.filter((t) => {
                                    if (typeof t.category === 'object' && t.category !== null) {
                                        return t.category._id === cat._id;
                                    }
                                    return t.category === cat._id;
                                });
                                const activeTypeForCat = categoryTypes.find(t => t._id === activeFilter) || null;

                                return (
                                    <div key={cat._id} className="relative category-dropdown shrink-0">
                                        <button
                                            ref={(el) => { categoryButtonRefs.current[cat._id] = el; }}
                                            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                                                e.stopPropagation();
                                                setActiveFilter(cat._id);
                                                setOpenDropdown(isOpen ? null : cat._id);
                                                setShowAll(false);
                                            }}
                                            className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold text-xs md:text-sm whitespace-nowrap transition-all duration-200 ${isActive
                                                ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-200"
                                                : "text-gray-600 hover:bg-orange-50 hover:text-orange-600"
                                                }`}
                                        >
                                            <Layers className="w-4 h-4 md:w-5 md:h-5" />
                                            <span>{activeTypeForCat ? activeTypeForCat.name : cat.name}</span>
                                            {categoryTypes.length > 0 && (
                                                <ChevronDown className={`w-3 h-3 md:w-4 md:h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                                            )}
                                        </button>

                                        {isOpen && categoryTypes.length > 0 && (
                                            <DropdownPortal anchor={categoryButtonRefs.current[cat._id] || null} anchorBar={filterBarRef.current} open={isOpen}>
                                                <div className="bg-white border border-stone-200 rounded-2xl shadow-xl shadow-stone-900/5 z-50 min-w-50 p-1.5">
                                                    {categoryTypes.map((type) => (
                                                        <button
                                                            key={type._id}
                                                            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                                                                e.stopPropagation();
                                                                setActiveFilter(type._id);
                                                                setOpenDropdown(null);
                                                                setShowAll(false);
                                                            }}
                                                            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs md:text-sm font-medium transition-colors duration-150 ${activeFilter === type._id
                                                                ? "bg-orange-50 text-orange-600"
                                                                : "text-gray-600 hover:bg-stone-50 hover:text-orange-600"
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

                        <button
                            onClick={() => scrollFilterToDirection('right')}
                            aria-label="Cuộn danh mục sang phải"
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 flex md:hidden bg-white/30 backdrop-blur-sm rounded-full p-1.5 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                        >
                            <ChevronRight className="w-4 h-4 text-gray-700" />
                        </button>
                    </div>

                    {/* ============ TÌM KIẾM (gộp chung khối với filter để đỡ chia nhỏ layout) ============ */}
                    <form
                        onSubmit={(e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); }}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-3"
                        aria-label="Tìm giao diện"
                    >
                        <div className="relative flex-1">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                <Search className="w-5 h-5" />
                            </span>
                            <input
                                type="text"
                                placeholder="Tìm theo từ khóa: bán hàng, spa, nhà hàng..."
                                value={searchTerm}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setSearchTerm(e.target.value); setShowAll(false); }}
                                className="w-full text-sm md:text-base pl-12 pr-10 py-3 bg-stone-50 border border-stone-200 rounded-full focus:ring-2 focus:ring-orange-100 focus:border-orange-400 focus:bg-white transition"
                                aria-label="Tìm giao diện theo từ khóa"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 px-1"
                                    aria-label="Xóa tìm kiếm"
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        <button
                            type="submit"
                            className="shrink-0 px-7 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full font-semibold shadow-sm shadow-orange-200 hover:shadow-md hover:shadow-orange-300 transition-shadow"
                        >
                            Tìm giao diện
                        </button>
                    </form>
                </div>
            </div>

            {/* ============ DANH SÁCH GIAO DIỆN ============ */}
            <section className="bg-stone-50 py-16 px-4 md:px-8">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-8">
                        <h2 className="text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
                            Giao diện web được mua nhiều nhất
                        </h2>
                        <p className="text-gray-500 text-lg max-w-2xl mx-auto">
                            Những mẫu thiết kế website được nhiều người dùng lựa chọn nhất
                        </p>
                    </div>

                    <div className="flex items-start gap-3 bg-white border border-stone-200 rounded-2xl px-5 py-4 mb-10 max-w-3xl mx-auto shadow-sm">
                        <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-blue-100 text-blue-600 text-xs font-bold flex items-center justify-center">i</span>
                        <p className="text-sm text-gray-600 leading-relaxed">
                            <span className="font-semibold text-stone-800">Lưu ý: </span>
                            Giá đã bao gồm thiết kế + tên miền (1 năm) và bảo hành 6 tháng. Website sẽ được chỉnh sửa theo nhu cầu của bạn.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                        {loadingProducts ? (
                            [1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
                                <div key={item} className="animate-pulse bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200">
                                    <div className="h-32 sm:h-44 bg-stone-100 flex items-center justify-center">
                                        <div className="text-stone-300 text-center">
                                            <div className="w-16 h-16 mx-auto mb-2 bg-stone-200 rounded-lg" />
                                            <span className="text-sm">Đang tải...</span>
                                        </div>
                                    </div>
                                    <div className="p-4 space-y-3">
                                        <div className="h-4 bg-stone-200 rounded w-3/4" />
                                        <div className="h-3 bg-stone-100 rounded w-1/2" />
                                    </div>
                                </div>
                            ))
                        ) : filteredProducts.length === 0 ? (
                            <div className="col-span-full text-center text-gray-500 py-12">
                                Không tìm thấy giao diện phù hợp.
                            </div>
                        ) : (
                            displayedProducts.map((prod) => (
                                <div
                                    key={prod._id}
                                    className="group flex flex-col h-full bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300 border border-stone-200"
                                >
                                    {/* Ảnh */}
                                    <div className="relative h-32 sm:h-44 bg-gray-50 overflow-hidden">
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

                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                            <div className="flex items-center gap-4 px-4">
                                                <a href={`/services/design-web/${getProductSlug(prod.name)}`} className="flex flex-col items-center">
                                                    <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transition-all duration-200 hover:scale-105 hover:bg-orange-500 hover:text-white">
                                                        <Eye size={20} />
                                                    </span>
                                                    <span className="mt-2 text-xs text-white/90">Xem</span>
                                                </a>
                                                {prod.link && (
                                                    <a href={prod.link} target="_blank" rel="noreferrer" className="flex flex-col items-center">
                                                        <span className="p-3 sm:p-4 bg-white rounded-full text-gray-900 shadow-md transition-all duration-200 hover:scale-105 hover:bg-blue-500 hover:text-white">
                                                            <ExternalLink size={20} />
                                                        </span>
                                                        <span className="mt-2 text-xs text-white/90">Demo</span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Nội dung: dùng flex-col + mt-auto để mọi thẻ cao bằng nhau và căn đáy đồng nhất */}
                                    <div className="flex flex-col flex-1 p-3 sm:p-5 gap-1.5">
                                        <p className="text-[10px] sm:text-xs font-medium text-orange-500 uppercase">
                                            {typeof prod.category === 'object' ? (prod.category as WebCategory).name : ''}
                                        </p>
                                        <h3 className="text-xs sm:text-base font-bold text-stone-800 leading-snug line-clamp-2">
                                            {prod.name}
                                        </h3>

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm sm:text-xl font-extrabold text-orange-600">
                                                {prod.sellingPrice ? prod.sellingPrice.toLocaleString() + '₫' : 'Liên hệ'}
                                            </span>
                                            {prod.originalPrice && (
                                                <span className="text-[10px] sm:text-xs text-stone-400 line-through">
                                                    {prod.originalPrice.toLocaleString() + '₫'}
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-[10px] sm:text-sm text-gray-600 line-clamp-2 sm:line-clamp-3">
                                            {stripHtml(prod.description)}
                                        </p>

                                        <div className="mt-auto pt-3 flex gap-2">
                                            <a
                                                href={prod.link || '#'}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex-1 px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm bg-white border border-stone-200 text-stone-600 rounded-full font-semibold text-center hover:border-orange-300 hover:text-orange-600 transition-colors duration-200"
                                            >
                                                Xem thử
                                            </a>
                                            <a
                                                href={`/services/design-web/${getProductSlug(prod.name)}`}
                                                className="flex-1 px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full font-semibold text-center hover:shadow-sm hover:shadow-orange-200 transition-shadow duration-200"
                                            >
                                                Chi tiết
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {!loadingProducts && remainingCount > 0 && (
                        <div className="mt-10 flex justify-center">
                            <button
                                onClick={() => setShowAll(prev => !prev)}
                                className="px-8 py-3 bg-white border border-orange-200 text-orange-600 font-semibold rounded-full hover:bg-orange-50 hover:border-orange-300 transition-colors duration-200 flex items-center gap-2 shadow-sm"
                            >
                                {showAll ? 'Thu gọn' : `Xem thêm (${remainingCount} giao diện nữa)`}
                                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showAll ? 'rotate-180' : ''}`} />
                            </button>
                        </div>
                    )}

                    {/* ============ MODAL CHI TIẾT SẢN PHẨM ============ */}
                    {detailOpen && selectedProduct && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl max-h-[90vh]">
                                <div className="grid grid-cols-1 md:grid-cols-2 h-full">
                                    <div className="h-64 md:h-auto bg-stone-100 flex items-center justify-center">
                                        <Image src={selectedProduct.image || '/placeholder-templates.png'} alt={selectedProduct.name} width={600} height={360} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="p-6 overflow-y-auto max-h-[90vh]">
                                        <p className="text-sm text-stone-400 mb-1">
                                            {typeof selectedProduct.category === 'object' ? (selectedProduct.category as WebCategory).name : ''} • {typeof selectedProduct.type === 'object' ? (selectedProduct.type as WebType).name : ''}
                                        </p>
                                        <h3 className="text-2xl md:text-3xl font-extrabold text-stone-900 mb-4">{selectedProduct.name}</h3>

                                        <div className="flex items-baseline gap-4 mb-5">
                                            <div className="text-3xl md:text-4xl font-extrabold text-orange-500">
                                                {selectedProduct.sellingPrice ? selectedProduct.sellingPrice.toLocaleString() + '₫' : 'Liên hệ'}
                                            </div>
                                            {selectedProduct.originalPrice && (
                                                <div className="text-sm text-stone-400 line-through">{selectedProduct.originalPrice.toLocaleString() + '₫'}</div>
                                            )}
                                        </div>

                                        <div className="text-gray-700 mb-6 leading-relaxed description-html" dangerouslySetInnerHTML={{ __html: decodeHtmlEntities(selectedProduct.description || '') }} />

                                        <div className="flex flex-wrap gap-3">
                                            <a href={selectedProduct.link || '#'} target="_blank" rel="noreferrer" className="px-6 py-3 bg-emerald-600 text-white rounded-full font-semibold hover:bg-emerald-700 transition-colors">
                                                Xem demo
                                            </a>
                                            <button onClick={() => { setShowBuyForm(true); setBuyProduct(selectedProduct); }} className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full font-semibold shadow-sm shadow-orange-200 hover:shadow-md hover:shadow-orange-300 transition-shadow">
                                                Mua ngay
                                            </button>
                                            <button onClick={() => { setDetailOpen(false); setSelectedProduct(null); setShowBuyForm(false); setBuyProduct(null); }} className="px-5 py-3 bg-stone-100 text-stone-600 rounded-full font-medium hover:bg-stone-200 transition-colors">
                                                Đóng
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ============ MODAL MUA NGAY ============ */}
                    {showBuyForm && buyProduct && (
                        <div className="fixed inset-0 z-60 flex items-center justify-center bg-stone-900/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
                                <div className="flex justify-end p-2">
                                    <button onClick={() => { setShowBuyForm(false); setBuyProduct(null); }} className="w-8 h-8 flex items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-600 text-xl transition-colors">×</button>
                                </div>
                                <div className="px-6 pb-6">
                                    <BuyWebForm productName={buyProduct.name} productPrice={buyProduct.sellingPrice} productOriginalPrice={buyProduct.originalPrice} />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <ZaloWidget />
                <MessengerWidget />
            </section>

            <Footer />
        </>
    );
}

export default DesignWebPage;