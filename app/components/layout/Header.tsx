"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import {
    ChevronDown,
    Menu,
    X,
    ShoppingCart,
    Monitor,
    Code2,
    TrendingUp,
    Cpu,
    CreditCard,
    Layers,
} from 'lucide-react';
import Profile from './Profile';
import NotificationDropdown from '../ui/forum/NotificationDropdown';
import { usePathname } from 'next/navigation';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';

// Icon map cho từng mục dropdown — giúp menu dễ quét hơn, không chỉ là chữ
const SERVICE_ICONS: Record<string, React.ElementType> = {
    "/services/design-web": Monitor,
    "/services/design-software": Code2,
    "/services/dich-vu-seo": TrendingUp,
    "/services/design-slide": Layers,
};
const PRODUCT_ICONS: Record<string, React.ElementType> = {
    "/product/linh-kien": Cpu,
    "/product/san-pham-so": CreditCard,
};

function Header() {
    // Lấy số lượng sản phẩm trong giỏ hàng
    const { user } = useFirebaseAuth();
    const [cartCount, setCartCount] = useState(0);
    const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
    const [systemNotificationsUnreadCount, setSystemNotificationsUnreadCount] = useState(0);

    // Trạng thái cuộn trang — làm thanh header "đặc" dần khi cuộn xuống
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const fetchCart = async () => {
            if (!user) {
                setCartCount(0);
                return;
            }
            try {
                const token = await user.getIdToken();
                const res = await fetch('/api/cart', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();
                setCartCount(Array.isArray(data.cart)
                    ? data.cart.reduce((sum: number, item: { quantity?: number }) => sum + (item.quantity || 1), 0)
                    : 0);
            } catch {
                setCartCount(0);
            }
        };
        fetchCart();
        // Lắng nghe sự kiện cập nhật giỏ hàng
        const handleCartUpdate = () => {
            fetchCart();
        };
        window.addEventListener('cart-updated', handleCartUpdate);
        return () => {
            window.removeEventListener('cart-updated', handleCartUpdate);
        };
    }, [user]);

    // Fetch notification counts
    useEffect(() => {
        let cancelled = false;

        const fetchUnreadCount = async () => {
            if (!user) {
                if (!cancelled) {
                    setUnreadNotificationCount(0);
                    setSystemNotificationsUnreadCount(0);
                }
                return;
            }

            try {
                // Fetch forum notifications
                const forumResponse = await fetch('/api/forum/notifications?limit=50', {
                    headers: {
                        Authorization: `Bearer ${await user.getIdToken()}`,
                    },
                });

                let forumUnreadCount = 0;
                if (forumResponse.ok) {
                    const result = await forumResponse.json();
                    forumUnreadCount = Array.isArray(result.data)
                        ? result.data.filter((item: Record<string, unknown>) => !Boolean(item.isRead)).length
                        : 0;
                }

                // Fetch system notifications
                const systemResponse = await fetch('/api/notifications');
                let systemUnreadCount = 0;
                if (systemResponse.ok) {
                    const result = await systemResponse.json();
                    systemUnreadCount = Array.isArray(result.data)
                        ? result.data.filter((item: Record<string, unknown>) => {
                            if (item.isRead === true) return false;
                            const recipientIds = item.recipientIds as unknown;
                            if (recipientIds === 'all') return true;
                            if (Array.isArray(recipientIds) && recipientIds.includes(user.uid)) {
                                return true;
                            }
                            return false;
                        }).length
                        : 0;
                }

                if (!cancelled) {
                    setUnreadNotificationCount(forumUnreadCount);
                    setSystemNotificationsUnreadCount(systemUnreadCount);
                }
            } catch {
                if (!cancelled) {
                    setUnreadNotificationCount(0);
                    setSystemNotificationsUnreadCount(0);
                }
            }
        };

        fetchUnreadCount();

        // Poll every 60 seconds (giảm từ 10s xuống 60s để tiết kiệm Firestore quota)
        const interval = window.setInterval(fetchUnreadCount, 60_000);

        // Stop polling when tab is not visible (tiết kiệm thêm khi user không xem)
        const handleVisibilityChange = () => {
            if (document.hidden) {
                clearInterval(interval);
            } else {
                // Resume polling khi tab active lại
                fetchUnreadCount();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Listen for notification read event
        const handleNotificationRead = () => {
            fetchUnreadCount();
        };
        window.addEventListener('bellNotificationRead', handleNotificationRead);

        const handleFocus = () => fetchUnreadCount();
        window.addEventListener('focus', handleFocus);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('bellNotificationRead', handleNotificationRead);
            window.removeEventListener('focus', handleFocus);
        };
    }, [user]);

    const [open, setOpen] = useState(false);
    const [isServicesOpen, setIsServicesOpen] = useState(false);
    const [isProductOpen, setIsProductOpen] = useState(false);

    const servicesRef = useRef<HTMLDivElement | null>(null);
    const servicesButtonRef = useRef<HTMLButtonElement | null>(null);
    const productsRef = useRef<HTMLDivElement | null>(null);
    const productsButtonRef = useRef<HTMLButtonElement | null>(null);
    const closeTimeoutRef = useRef<number | null>(null);
    const [hoveredService, setHoveredService] = useState<string | null>(null);

    const currentLangText: {
        home: string;

        product: string;
        forum: string;
        contact: string;
        news: string;
        logo: string;
        service: string;
        services: Array<{ href: string; label: string }>;
        products: Array<{ href: string; label: string }>;
        login: string;
        logout: string;
        confirmLogoutTitle: string;
        confirmLogoutMessage: string;
        confirmLogoutCancel: string;
        confirmLogoutConfirm: string;
    } = {
        home: "Trang chủ",

        contact: "Liên hệ",
        product: "Sản phẩm",
        forum: "Diễn đàn",
        news: "Tin tức",
        logo: "AnBi ",
        service: "Dịch vụ",
        login: "Đăng nhập",
        logout: "Đăng xuất",
        confirmLogoutTitle: 'Xác nhận đăng xuất',
        confirmLogoutMessage: 'Bạn có chắc muốn đăng xuất khỏi tài khoản không?',
        confirmLogoutCancel: 'Hủy',
        confirmLogoutConfirm: 'Đăng xuất',
        services: [
            { href: "/services/design-web", label: "Thiết Kế Website" },
            { href: "/services/design-software", label: "Lập Trình Phần Mềm" },
            { href: "/services/dich-vu-seo", label: "Dịch Vụ SEO" },
            { href: "/services/design-slide", label: "Thiết Kế Slide" },
        ],
        products: [
            { href: "/product/linh-kien", label: "Phụ kiện & Linh kiện" },
            { href: "/product/san-pham-so", label: "Tài khoản số" },
        ]
    };

    // Giữ nguyên useEffect khóa cuộn trang
    useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [open]);

    // Giữ nguyên useEffect đóng dropdown khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node | null;
            if (isServicesOpen) {
                if (servicesRef.current && !servicesRef.current.contains(target) && servicesButtonRef.current && !servicesButtonRef.current.contains(target)) {
                    setIsServicesOpen(false);
                }
            }
            if (isProductOpen) {
                if (productsRef.current && !productsRef.current.contains(target) && productsButtonRef.current && !productsButtonRef.current.contains(target)) {
                    setIsProductOpen(false);
                }
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isServicesOpen, isProductOpen]);

    // 💡 Pill nav: chữ đổi màu + nền pill trượt mượt khi active/hover, thay cho gạch chân cũ
    const commonLinkClass = (isActive: boolean) => {
        return `
            relative block rounded-full px-4 py-2 text-[15px] font-semibold transition-colors duration-200
            ${isActive
                ? 'text-white'
                : 'text-slate-600 hover:text-slate-900'
            }
        `;
    };

    const mobilePrimaryLinkClass = (isActive: boolean) => {
        return `block rounded-2xl px-4 py-3.5 text-[15px] transition ${isActive
            ? 'bg-slate-900 text-white font-semibold shadow-sm shadow-slate-900/20'
            : 'text-slate-700 hover:bg-slate-100'
            }`;
    };

    const mobileSubLinkClass = (isActive: boolean) => {
        return `flex items-center gap-3 rounded-xl px-3 py-3 transition ${isActive
            ? 'bg-amber-50 text-amber-800 font-medium ring-1 ring-amber-200'
            : 'text-slate-600 hover:bg-slate-100'
            }`;
    };

    const pathname = usePathname();

    // Giữ nguyên hàm kiểm tra đường dẫn
    function isActivePath(href: string) {
        try {
            const norm = (p: string | null | undefined) => {
                const s = (p || '').replaceAll('\\', '/');
                // Xóa dấu '/' thừa ở cuối, trừ trường hợp nó là '/'
                return s.replace(/\/+$/, '') || '/';
            };
            const p = norm(pathname);
            const h = norm(href);
            // Kiểm tra khớp hoàn toàn HOẶC đường dẫn hiện tại bắt đầu bằng liên kết (cho các đường dẫn con)
            return p === h || (h !== '/' && p.startsWith(h + '/'));
        } catch {
            return false;
        }
    }

    // Profile texts for the Profile component
    const profileTexts = {
        login: currentLangText.login,
        logout: currentLangText.logout,
        confirmLogoutTitle: currentLangText.confirmLogoutTitle,
        confirmLogoutMessage: currentLangText.confirmLogoutMessage,
        confirmLogoutCancel: currentLangText.confirmLogoutCancel,
        confirmLogoutConfirm: currentLangText.confirmLogoutConfirm,
    };

    return (
        <>
            {/* MAIN HEADER — nền kính mờ (glass), đặc dần khi cuộn trang */}
            <header
                className={`sticky top-0 z-50 transition-all duration-300 ${scrolled
                    ? 'bg-white/90 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur-lg'
                    : 'bg-white/70 shadow-[0_1px_0_0_rgba(15,23,42,0.06)] backdrop-blur-md'
                    }`}
            >
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 py-3 px-4">

                    {/* LOGO */}
                    <Link href="/" className="flex items-center gap-3">
                        <div className="
                            w-14 h-14 md:w-16 md:h-16 
                            flex items-center justify-center 
                            rounded-full 
                            bg-white 
                            shadow-xl 
                            ring-white transition duration-300 hover:scale-105
                        ">
                            <Image
                                src="/logo2.png"
                                alt="AnBi"
                                width={70}
                                height={70}
                                className="rounded-full object-cover"
                            />
                        </div>
                        <div className="hidden md:flex flex-col leading-tight">
                            <span className="text-xl font-extrabold text-red-400">Anbi</span>
                        </div>
                    </Link>

                    {/* NAV DESKTOP — thanh pill nền xám nhạt, active là pill màu cam */}
                    <nav className="hidden lg:flex flex-1 justify-center">
                        <ul className="flex items-center gap-1 rounded-full bg-slate-100/80 p-1.5 text-base">
                            <li className="relative">
                                {isActivePath('/') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <Link href="/" className={commonLinkClass(isActivePath('/'))}>
                                    {currentLangText.home}
                                </Link>
                            </li>

                            {/* SERVICES DROPDOWN DESKTOP */}
                            <li
                                className="relative cursor-pointer"
                                onMouseEnter={() => {
                                    if (closeTimeoutRef.current) {
                                        clearTimeout(closeTimeoutRef.current);
                                        closeTimeoutRef.current = null;
                                    }
                                    setIsServicesOpen(true);
                                    setIsProductOpen(false);
                                }}
                                onMouseLeave={() => {
                                    closeTimeoutRef.current = window.setTimeout(() => {
                                        setIsServicesOpen(false);
                                        setHoveredService(null);
                                    }, 180);
                                }}
                            >
                                {isActivePath('/services') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <button
                                    type="button"
                                    ref={servicesButtonRef}
                                    onClick={() => setIsServicesOpen(s => !s)}
                                    aria-expanded={isServicesOpen}
                                    aria-haspopup="menu"
                                    aria-label={currentLangText.service}
                                    className={`relative flex items-center gap-1 ${commonLinkClass(isActivePath('/services'))}`}
                                >
                                    {currentLangText.service}
                                    <ChevronDown size={16} className={`transition-transform duration-300 ${isServicesOpen ? 'rotate-180' : 'rotate-0'}`} />
                                </button>

                                {/* Dropdown */}
                                <div
                                    ref={servicesRef}
                                    className={`${isServicesOpen ? 'block' : 'hidden'} absolute left-1/2 -translate-x-1/2 top-full pt-3 z-20`}
                                    role="menu"
                                >
                                    <div className="w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl shadow-slate-900/10">
                                        <div className="py-2">
                                            {currentLangText.services.map((item) => {
                                                const active = isActivePath(item.href) || hoveredService === item.href;
                                                const Icon = SERVICE_ICONS[item.href] ?? Monitor;
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        className={`
                                                            mx-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium
                                                            transition-colors duration-150
                                                            ${active
                                                                ? 'bg-orange-50 text-orange-700'
                                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                                            }
                                                        `}
                                                        onClick={() => { setOpen(false); setIsServicesOpen(false); setHoveredService(null); }}
                                                        onMouseEnter={() => setHoveredService(item.href)}
                                                        onMouseLeave={() => setHoveredService(null)}
                                                    >
                                                        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500'}`}>
                                                            <Icon size={16} />
                                                        </span>
                                                        {item.label}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </li>

                            {/* PRODUCT DROPDOWN DESKTOP */}
                            <li
                                className="relative cursor-pointer"
                                onMouseEnter={() => {
                                    if (closeTimeoutRef.current) {
                                        clearTimeout(closeTimeoutRef.current);
                                        closeTimeoutRef.current = null;
                                    }
                                    setIsProductOpen(true);
                                    setIsServicesOpen(false);
                                }}
                                onMouseLeave={() => {
                                    closeTimeoutRef.current = window.setTimeout(() => {
                                        setIsProductOpen(false);
                                        setHoveredService(null);
                                    }, 180);
                                }}
                            >
                                {isActivePath('/product') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <button
                                    type="button"
                                    ref={productsButtonRef}
                                    onClick={() => setIsProductOpen(s => !s)}
                                    aria-expanded={isProductOpen}
                                    aria-haspopup="menu"
                                    aria-label={currentLangText.product}
                                    className={`relative flex items-center gap-1 ${commonLinkClass(isActivePath('/product'))}`}
                                >
                                    {currentLangText.product}
                                    <ChevronDown size={16} className={`transition-transform duration-300 ${isProductOpen ? 'rotate-180' : 'rotate-0'}`} />
                                </button>

                                {/* Dropdown */}
                                <div
                                    ref={productsRef}
                                    className={`${isProductOpen ? 'block' : 'hidden'} absolute left-1/2 -translate-x-1/2 top-full pt-3 z-20`}
                                    role="menu"
                                >
                                    <div className="w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl shadow-slate-900/10">
                                        <div className="py-2">
                                            {currentLangText.products.map((item) => {
                                                const active = isActivePath(item.href) || hoveredService === item.href;
                                                const Icon = PRODUCT_ICONS[item.href] ?? Cpu;
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        className={`
                                                            mx-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium
                                                            transition-colors duration-150
                                                            ${active
                                                                ? 'bg-orange-50 text-orange-700'
                                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                                            }
                                                        `}
                                                        onClick={() => { setOpen(false); setIsProductOpen(false); setHoveredService(null); }}
                                                        onMouseEnter={() => setHoveredService(item.href)}
                                                        onMouseLeave={() => setHoveredService(null)}
                                                    >
                                                        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500'}`}>
                                                            <Icon size={16} />
                                                        </span>
                                                        {item.label}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </li>

                            <li className="relative">
                                {isActivePath('/forum') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <Link href="/forum" className={commonLinkClass(isActivePath('/forum'))}>{currentLangText.forum}</Link>
                            </li>
                            <li className="relative">
                                {isActivePath('/news') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <Link href="/news" className={commonLinkClass(isActivePath('/news'))}>{currentLangText.news}</Link>
                            </li>
                            <li className="relative">
                                {isActivePath('/contact') && (
                                    <span className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-sm shadow-orange-500/30" />
                                )}
                                <Link href="/contact" className={commonLinkClass(isActivePath('/contact'))}>{currentLangText.contact}</Link>
                            </li>
                        </ul>
                    </nav>

                    {/* ACTIONS DESKTOP */}
                    <div className="hidden lg:flex items-center gap-1.5">
                        <Profile texts={profileTexts} variant="desktop" />
                        <NotificationDropdown
                            unreadCount={unreadNotificationCount + systemNotificationsUnreadCount}
                            isBellActive={false}
                        />
                        {/* <Link href="/cart" className="relative rounded-full p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95" aria-label="Giỏ hàng">
                            <ShoppingCart size={21} />
                            {cartCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                                    {cartCount}
                                </span>
                            )}
                        </Link> */}
                    </div>

                    {/* MOBILE MENU BUTTON & ACTIONS */}
                    <div className="lg:hidden flex items-center gap-1">
                        <NotificationDropdown
                            unreadCount={unreadNotificationCount + systemNotificationsUnreadCount}
                            isBellActive={false}
                        />
                        {/* <Link href="/cart" className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100 active:scale-95" aria-label="Giỏ hàng">
                            <ShoppingCart size={21} />
                            {cartCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                                    {cartCount}
                                </span>
                            )}
                        </Link> */}
                        <Profile texts={profileTexts} variant="compact" />
                        <button
                            type="button"
                            onClick={() => setOpen(!open)}
                            aria-label={open ? "Đóng menu" : "Mở menu"}
                            className="ml-1 rounded-xl p-2 text-slate-800 transition hover:bg-slate-100 active:scale-95"
                        >
                            {open ? <X size={26} /> : <Menu size={26} />}
                        </button>
                    </div>

                </div>
            </header>

            {/* MOBILE MENU OVERLAY — tách khỏi <header> để không kẹt trong lớp sticky/backdrop-blur */}
            <div
                className={`fixed inset-0 z-40 transition-opacity duration-300 lg:hidden ${open ? "pointer-events-auto bg-slate-900/50 opacity-100" : "pointer-events-none bg-slate-900/0 opacity-0"}`}
                onClick={() => setOpen(false)}
            >
                <div
                    className={`absolute right-0 top-0 h-full w-[86%] max-w-90 overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-300 ease-out sm:p-6 ${open ? "translate-x-0" : "translate-x-full"}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* MOBILE LOGO + CLOSE BUTTON */}
                    <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                        <span className="text-xl font-extrabold text-gray-900">{currentLangText.logo}</span>
                        <button type="button" onClick={() => setOpen(false)} aria-label="Đóng menu" className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
                            <X size={22} />
                        </button>
                    </div>

                    <nav className="mt-4 flex flex-col gap-1.5 pb-6 text-base text-slate-800" aria-label="Điều hướng di động">
                        <Link href="/"
                            className={mobilePrimaryLinkClass(isActivePath('/'))}
                            onClick={() => setOpen(false)}
                        >
                            {currentLangText.home}
                        </Link>
                        <Link href="/forum"
                            className={mobilePrimaryLinkClass(isActivePath('/forum'))}
                            onClick={() => setOpen(false)}
                        >
                            {currentLangText.forum}
                        </Link>
                        <Link href="/news"
                            className={mobilePrimaryLinkClass(isActivePath('/news'))}
                            onClick={() => setOpen(false)}
                        >
                            {currentLangText.news}
                        </Link>
                        <Link href="/contact"
                            className={mobilePrimaryLinkClass(isActivePath('/contact'))}
                            onClick={() => setOpen(false)}
                        >
                            {currentLangText.contact}
                        </Link>

                        {/* SERVICES MOBILE */}
                        <details className="group rounded-2xl bg-slate-50 px-3" open={isActivePath('/services')}>
                            <summary className={`flex list-none cursor-pointer items-center justify-between py-3.5 text-[15px] transition ${isActivePath('/services') ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                                {currentLangText.service}
                                <ChevronDown size={18} className="text-slate-400 transition-transform duration-300 group-open:rotate-180" />
                            </summary>
                            <div className="flex flex-col gap-1.5 pb-3 text-sm">
                                {currentLangText.services.map((item) => {
                                    const active = isActivePath(item.href);
                                    const Icon = SERVICE_ICONS[item.href] ?? Monitor;
                                    return (
                                        <Link key={item.href} href={item.href}
                                            className={mobileSubLinkClass(active)}
                                            onClick={() => setOpen(false)}
                                        >
                                            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${active ? 'bg-amber-100 text-amber-700' : 'bg-white text-slate-400'}`}>
                                                <Icon size={14} />
                                            </span>
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        </details>

                        {/* PRODUCT MOBILE */}
                        <details className="group rounded-2xl bg-slate-50 px-3" open={isActivePath('/product')}>
                            <summary className={`flex list-none cursor-pointer items-center justify-between py-3.5 text-[15px] transition ${isActivePath('/product') ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                                {currentLangText.product}
                                <ChevronDown size={18} className="text-slate-400 transition-transform duration-300 group-open:rotate-180" />
                            </summary>
                            <div className="flex flex-col gap-1.5 pb-3 text-sm">
                                {currentLangText.products.map((item) => {
                                    const active = isActivePath(item.href);
                                    const Icon = PRODUCT_ICONS[item.href] ?? Cpu;
                                    return (
                                        <Link key={item.href} href={item.href}
                                            className={mobileSubLinkClass(active)}
                                            onClick={() => setOpen(false)}
                                        >
                                            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${active ? 'bg-amber-100 text-amber-700' : 'bg-white text-slate-400'}`}>
                                                <Icon size={14} />
                                            </span>
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        </details>
                    </nav>
                </div>
            </div>
        </>
    );
}

export default Header;