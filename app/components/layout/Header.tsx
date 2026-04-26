"use client";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { ChevronDown, Menu, X, ShoppingCart } from 'lucide-react';
import Profile from './Profile';
import NotificationDropdown from '../ui/forum/NotificationDropdown';
import { usePathname } from 'next/navigation';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
// import { link } from "fs"; // 💡 Đã xóa import không dùng tới

function Header() {
    // Lấy số lượng sản phẩm trong giỏ hàng
    const { user } = useFirebaseAuth();
    const [cartCount, setCartCount] = useState(0);
    const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
    const [systemNotificationsUnreadCount, setSystemNotificationsUnreadCount] = useState(0);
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
        about: string;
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
        about: "Về AnBi",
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
        ],
        products: [
            { href: "/product/linh-kien", label: "Phụ kiện & Linh kiện" },
            { href: "/product/san-pham-so", label: "Tài khoản số" },
        ]
    };
    // 💡 Xóa interface HeaderProps không cần thiết vì không dùng props currentPage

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

    // 💡 CẬP NHẬT: commonLinkClass để áp dụng màu và gạch dưới cho active state
    const commonLinkClass = (isActive: boolean) => {
        return `
            relative block py-3 px-1 transition duration-200
            ${isActive
                ? 'text-orange-600 after:w-full after:left-0'
                : 'text-gray-600 hover:text-orange-600 after:w-0 after:hover:w-full after:left-0'
            }
            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-orange-600 after:transition-all after:duration-300
        `;
    };

    const mobilePrimaryLinkClass = (isActive: boolean) => {
        return `block rounded-xl border px-3 py-3 text-[15px] transition ${isActive
            ? 'border-orange-200 bg-orange-50 text-orange-700 font-semibold'
            : 'border-transparent text-gray-700 hover:border-orange-100 hover:bg-orange-50/50 hover:text-orange-600'
            }`;
    };

    const mobileSubLinkClass = (isActive: boolean) => {
        return `flex items-center gap-2 rounded-lg border px-2.5 py-2.5 transition ${isActive
            ? 'border-orange-200 bg-orange-50 text-orange-700 font-medium'
            : 'border-transparent text-gray-700 hover:border-gray-200 hover:bg-gray-50 hover:text-orange-600'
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
            {/* MAIN HEADER */}
            <header className="bg-white shadow-lg sticky top-0 z-50 transition-all duration-300">
                <div className="max-w-7xl mx-auto flex items-center justify-between py-4 px-4">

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

                    {/* NAV DESKTOP */}
                    <nav className="hidden lg:flex flex-1 justify-center">
                        <ul className="flex gap-8 text-base font-semibold">
                            {/* 💡 CẬP NHẬT: ÁP DỤNG commonLinkClass */}
                            <li>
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
                                {/* 💡 CẬP NHẬT: Áp dụng commonLinkClass cho DIV bọc ngoài để có gạch chân active */}
                                <div className={`flex items-center gap-1 transition duration-200 ${commonLinkClass(isActivePath('/services'))} py-3!`}>
                                    <button
                                        type="button"
                                        ref={servicesButtonRef}
                                        onClick={() => setIsServicesOpen(s => !s)}
                                        aria-expanded={isServicesOpen}
                                        aria-haspopup="menu"
                                        aria-label={currentLangText.service}
                                        className="flex items-center gap-1" // Loại bỏ text-blue-600/hover:text-blue-600 khỏi button, để div xử lý
                                    >
                                        {currentLangText.service}
                                        <ChevronDown size={18} className={`transition-transform duration-300 ${isServicesOpen ? 'rotate-180' : 'rotate-0'}`} />
                                    </button>
                                </div>

                                {/* Dropdown giữ nguyên */}
                                <div
                                    ref={servicesRef}
                                    className={`${isServicesOpen ? 'block' : 'hidden'} absolute left-1/2 -translate-x-1/2 top-full pt-2 z-20`}
                                    role="menu"
                                >
                                    <div className="bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden min-w-50">
                                        <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-l border-t border-gray-100 rotate-45"></div>

                                        <div className="py-2">
                                            {currentLangText.services.map((item, index) => {
                                                const active = isActivePath(item.href) || hoveredService === item.href;
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        className={`
                                                            flex items-center gap-3 px-5 py-3 text-sm font-medium
                                                            transition-all duration-200
                                                            ${active
                                                                ? 'bg-linear-to-r from-blue-50 to-blue-100 text-blue-700 border-l-[3px] border-blue-500'
                                                                : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600 hover:pl-6'
                                                            }
                                                            ${index !== currentLangText.services.length - 1 ? 'border-b border-gray-50' : ''}
                                                        `}
                                                        onClick={() => { setOpen(false); setIsServicesOpen(false); setHoveredService(null); }}
                                                        onMouseEnter={() => setHoveredService(item.href)}
                                                        onMouseLeave={() => setHoveredService(null)}
                                                    >
                                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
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
                                {/* 💡 CẬP NHẬT: Áp dụng commonLinkClass cho DIV bọc ngoài để có gạch chân active */}
                                <div className={`flex items-center gap-1 transition duration-200 ${commonLinkClass(isActivePath('/product'))} py-3!`}>
                                    <button
                                        type="button"
                                        ref={productsButtonRef}
                                        onClick={() => setIsProductOpen(s => !s)}
                                        aria-expanded={isProductOpen}
                                        aria-haspopup="menu"
                                        aria-label={currentLangText.product}
                                        className="flex items-center gap-1" // Loại bỏ các class active không cần thiết trên button
                                    >
                                        {currentLangText.product}
                                        <ChevronDown size={18} className={`transition-transform duration-300 ${isProductOpen ? 'rotate-180' : 'rotate-0'}`} />
                                    </button>
                                </div>

                                {/* Dropdown giữ nguyên */}
                                <div
                                    ref={productsRef}
                                    className={`${isProductOpen ? 'block' : 'hidden'} absolute left-1/2 -translate-x-1/2 top-full pt-2 z-20`}
                                    role="menu"
                                >
                                    <div className="bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden min-w-55">
                                        <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-l border-t border-gray-100 rotate-45"></div>

                                        <div className="py-2">
                                            {currentLangText.products.map((item, index) => {
                                                const active = isActivePath(item.href) || hoveredService === item.href;
                                                return (
                                                    <Link
                                                        key={item.href}
                                                        href={item.href}
                                                        className={`
                                                            flex items-center gap-3 px-5 py-3 text-sm font-medium
                                                            transition-all duration-200
                                                            ${active
                                                                ? 'bg-linear-to-r from-blue-50 to-blue-100 text-blue-700 border-l-[3px] border-blue-500'
                                                                : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600 hover:pl-6'
                                                            }
                                                            ${index !== currentLangText.products.length - 1 ? 'border-b border-gray-50' : ''}
                                                        `}
                                                        onClick={() => { setOpen(false); setIsProductOpen(false); setHoveredService(null); }}
                                                        onMouseEnter={() => setHoveredService(item.href)}
                                                        onMouseLeave={() => setHoveredService(null)}
                                                    >
                                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                                        {item.label}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </li>

                            {/* 💡 CẬP NHẬT: ÁP DỤNG commonLinkClass */}
                            <li><Link href="/forum" className={commonLinkClass(isActivePath('/forum'))}>{currentLangText.forum}</Link></li>
                            <li><Link href="/news" className={commonLinkClass(isActivePath('/news'))}>{currentLangText.news}</Link></li>
                            <li><Link href="/about" className={commonLinkClass(isActivePath('/about'))}>{currentLangText.about}</Link></li>
                            <li><Link href="/contact" className={commonLinkClass(isActivePath('/contact'))}>{currentLangText.contact}</Link></li>
                        </ul>
                    </nav>

                    {/* 💡 ACTIONS & LANGUAGE SWITCHER DESKTOP */}
                    <div className="hidden lg:flex items-center gap-3">
                        <Profile texts={profileTexts} variant="desktop" />
                        <NotificationDropdown
                            unreadCount={unreadNotificationCount + systemNotificationsUnreadCount}
                            isBellActive={false}
                        />
                        <Link href="/cart" className="relative px-3 py-2 rounded-full hover:bg-gray-100 transition active:scale-95" aria-label="Giỏ hàng">
                            <ShoppingCart size={22} className="text-gray-700" />
                            {cartCount > 0 && (
                                <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold shadow-lg">{cartCount}</span>
                            )}
                        </Link>
                    </div>

                    {/* MOBILE MENU BUTTON & LANGUAGE TOGGLE (MOBILE) */}
                    <div className="lg:hidden flex items-center gap-2">
                        <NotificationDropdown
                            unreadCount={unreadNotificationCount + systemNotificationsUnreadCount}
                            isBellActive={false}
                        />
                        <Link href="/cart" className="relative px-2 py-2 rounded-full hover:bg-gray-100 transition active:scale-95" aria-label="Giỏ hàng">
                            <ShoppingCart size={22} className="text-gray-700" />
                            {cartCount > 0 && (
                                <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold shadow-lg">{cartCount}</span>
                            )}
                        </Link>
                        <Profile texts={profileTexts} variant="compact" />
                        <button
                            type="button"
                            onClick={() => setOpen(!open)}
                            aria-label={open ? "Đóng menu" : "Mở menu"}
                            className="text-gray-800 p-2 rounded-lg hover:bg-gray-100 active:scale-95 transition"
                        >
                            {open ? <X size={30} /> : <Menu size={30} />}
                        </button>
                    </div>

                </div>

                {/* MOBILE MENU OVERLAY */}
                <div
                    className={`fixed inset-0 z-40 transition-opacity duration-300 lg:hidden ${open ? "pointer-events-auto bg-black/45 opacity-100" : "pointer-events-none bg-black/0 opacity-0"}`}
                    onClick={() => setOpen(false)}
                >
                    <div className={`absolute right-0 top-0 h-full w-[88%] max-w-90 overflow-y-auto rounded-l-3xl border-l border-orange-100 bg-white p-5 shadow-2xl transition-transform duration-300 sm:p-6 ${open ? "translate-x-0" : "translate-x-full"}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* MOBILE LOGO + CLOSE BUTTON */}
                        <div className="flex justify-between items-center pb-6 border-b border-gray-100">
                            <span className="text-xl font-extrabold text-gray-900">{currentLangText.logo}</span>
                            <button type="button" onClick={() => setOpen(false)} aria-label="Đóng menu" className="text-gray-600 hover:text-red-500">
                                <X size={24} />
                            </button>
                        </div>

                        <nav className="mt-4 flex flex-col gap-2 pb-6 text-base font-medium text-gray-800" aria-label="Điều hướng di động">

                            {/* 💡 CẬP NHẬT: THÊM ACTIVE STATE CHO MOBILE */}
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
                            <Link href="/about"
                                className={mobilePrimaryLinkClass(isActivePath('/about'))}
                                onClick={() => setOpen(false)}
                            >
                                {currentLangText.about}
                            </Link>
                            <Link href="/contact"
                                className={mobilePrimaryLinkClass(isActivePath('/contact'))}
                                onClick={() => setOpen(false)}
                            >
                                {currentLangText.contact}
                            </Link>
                            {/* SERVICES MOBILE - Giữ nguyên logic active bên trong map */}
                            <details className="group rounded-xl border border-gray-100 bg-gray-50/60 px-3" open={isActivePath('/services')}> {/* 💡 Mở mặc định nếu đang ở trang con */}
                                <summary className={`flex list-none cursor-pointer items-center justify-between py-3 transition ${isActivePath('/services') ? 'text-orange-700 font-semibold' : 'text-gray-700 hover:text-orange-600'}`}>
                                    {currentLangText.service}
                                    <ChevronDown size={18} className="transition-transform duration-300 group-open:rotate-180" />
                                </summary>
                                <div className="mt-1 flex flex-col gap-2 pb-3 text-sm">
                                    {currentLangText.services.map((item) => {
                                        const active = isActivePath(item.href);
                                        return (
                                            <Link key={item.href} href={item.href}
                                                className={mobileSubLinkClass(active)}
                                                onClick={() => setOpen(false)}
                                            >
                                                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-orange-500' : 'bg-gray-300'}`}></span>
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </details>

                            {/* PRODUCT MOBILE (MỚI) - Giữ nguyên logic active bên trong map */}
                            <details className="group rounded-xl border border-gray-100 bg-gray-50/60 px-3" open={isActivePath('/product')}> {/* 💡 Mở mặc định nếu đang ở trang con */}
                                <summary className={`flex list-none cursor-pointer items-center justify-between py-3 transition ${isActivePath('/product') ? 'text-orange-700 font-semibold' : 'text-gray-700 hover:text-orange-600'}`}>
                                    {currentLangText.product}
                                    <ChevronDown size={18} className="transition-transform duration-300 group-open:rotate-180" />
                                </summary>
                                <div className="mt-1 flex flex-col gap-2 pb-3 text-sm">
                                    {currentLangText.products.map((item) => {
                                        const active = isActivePath(item.href);
                                        return (
                                            <Link key={item.href} href={item.href}
                                                className={mobileSubLinkClass(active)}
                                                onClick={() => setOpen(false)}
                                            >
                                                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-orange-500' : 'bg-gray-300'}`}></span>
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            </details>

                        </nav>
                    </div>
                </div>
            </header>

        </>
    );
}

export default Header;