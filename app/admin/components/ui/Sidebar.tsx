"use client";
import React, { useState, useEffect, Suspense, lazy, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
    Settings,
    LayoutDashboard,
    CalendarArrowUp,
    Users,
    Newspaper,
    Box,
    Zap,
    ShoppingBasket,
    Mail,
    Receipt,
    BookUser,
    MessageCircleMore,
    ClipboardPenLine,
    Eye,
    ChartNoAxesCombined,
    CircleDollarSign,
    Clapperboard,
    Radio,
    Pen,
    Columns2,
    Key,
    Bell,

} from 'lucide-react';

// Import động các page bằng React.lazy - đặt ngoài component để không bị tạo lại mỗi lần render
const UserPage = lazy(() => import("../../user/page"));
const ProductPage = lazy(() => import("../../product/page"));
const InterfaceManagementPage = lazy(() => import("../../interface management/page"));
const ContactPage = lazy(() => import("../../contact/page"));
const WebManagementPage = lazy(() => import("../../web management/page"));
const VoucherPage = lazy(() => import("../../voucher/page"));
const ContactWebPage = lazy(() => import("../../contactWeb/page"));
const BlogsPage = lazy(() => import("../../blogs/page"));
const AboutPage = lazy(() => import("../../about/page"));
const SoftwarePage = lazy(() => import("../../software/page"));
const EventPage = lazy(() => import("../../event/page"));
const CommentsPage = lazy(() => import("../../comment/page"));
const EvaluatePage = lazy(() => import("../../evaluate/page"));
const AccessPage = lazy(() => import("../../access/page"));
const StatisticalPage = lazy(() => import("../../statistical/page"));
const TopUpPage = lazy(() => import("../../topup/page"));
const AdminVideoPage = lazy(() => import("../../video/page"));
const PageProductPage = lazy(() => import("../../pageproduct/page"));
const PromotionPage = lazy(() => import("../../promotion/page"));
//seo
const OderSEOPage = lazy(() => import("../../oderseo/page"));
const QuestionSeoPage = lazy(() => import("../../questionseo/page"));
// MMO
const ProductMMOPage = lazy(() => import("../../productMMO/page"));
const CategoryMMO = lazy(() => import("../../categoryMMO/page"));
const NotifyMMO = lazy(() => import("../../notifyMMO/page"));
const VoucherMMOPage = lazy(() => import("../../voucherMMO/page"));
const OrderMMOPage = lazy(() => import("../../oderMMO/page"));
const InterfaceMMO = lazy(() => import("../../interfaceMMO/page"));
const CommentMMOAdminPage = lazy(() => import("../../commentMMO/page"));
//forum
const ForumManagePage = lazy(() => import("../../forum/page"));
const AdminPostForumPage = lazy(() => import("../../postforum/page"));
const ShopMMO = lazy(() => import("../../shopMMO/page"));

//bell
const BellPage = lazy(() => import("../../bell/page"));


//quản lý thanh Sidebar
const ManageSidebar = lazy(() => import("../../manageSidebar/page"));

//Footer (page component)
const FooterPage = lazy(() => import("../../footer/page"));

// shoppe
const PageShoppe = lazy(() => import("../../shoppe/page"));
//box
const AdminBoxPage = lazy(() => import("../../box/page"));
//Tarot
const TarotPage = lazy(() => import("../../admintarot/page"));

export default function Sidebar() {
    const router = useRouter();

    // State xác định mục đang chọn
    const [activeSection, setActiveSection] = useState("giao-dien");
    // State thu gọn/mở rộng menu cha
    const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({ order: false });
    // State đếm số liên hệ mới
    const [newContactCount, setNewContactCount] = useState(0);
    // State đếm số liên hệ web mới
    const [newContactWebCount, setNewContactWebCount] = useState(0);
    // State lưu số liên hệ đã xem (để so sánh) - khởi tạo từ localStorage
    const [viewedContactCount, setViewedContactCount] = useState<number | null>(null);
    const [viewedContactWebCount, setViewedContactWebCount] = useState<number | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);

    // Load từ localStorage khi component mount
    useEffect(() => {
        const savedContactViewed = localStorage.getItem('viewedContactCount');
        const savedContactWebViewed = localStorage.getItem('viewedContactWebCount');

        if (savedContactViewed !== null) {
            setViewedContactCount(parseInt(savedContactViewed, 10));
        }
        if (savedContactWebViewed !== null) {
            setViewedContactWebCount(parseInt(savedContactWebViewed, 10));
        }
        setIsInitialized(true);
    }, []);

    // Kiểm tra xác thực admin từ cookie
    useEffect(() => {
        if (typeof window !== "undefined") {
            const isLoggedIn = document.cookie.includes("admin_logged_in=true");
            if (!isLoggedIn) {
                router.push("/admin/login");
            }
        }
    }, [router]);

    // Fetch số liên hệ mới
    const fetchNewContactCount = useCallback(async () => {
        try {
            const response = await fetch('/api/contacts?status=new&limit=1');
            const data = await response.json();
            if (data.success && data.data?.counts) {
                const newCount = data.data.counts.new || 0;
                setNewContactCount(newCount);
            }
        } catch (error) {
            console.error('Error fetching contact count:', error);
        }
    }, []);

    // Fetch số liên hệ web mới
    const fetchNewContactWebCount = useCallback(async () => {
        try {
            const response = await fetch('/api/contact-web?status=new&limit=1');
            const data = await response.json();
            if (data.success && data.counts) {
                const newCount = data.counts.new || 0;
                setNewContactWebCount(newCount);
            }
        } catch (error) {
            console.error('Error fetching contact web count:', error);
        }
    }, []);

    // Polling liên tục để cập nhật real-time (mỗi 5 giây)
    useEffect(() => {
        // Fetch ngay khi mount
        fetchNewContactCount();
        fetchNewContactWebCount();

        // Polling mỗi 5 giây để cập nhật real-time
        const interval = setInterval(() => {
            fetchNewContactCount();
            fetchNewContactWebCount();
        }, 5000); // 5 giây

        return () => clearInterval(interval);
    }, [fetchNewContactCount, fetchNewContactWebCount]);

    // Khi click vào tab contact, lưu số lượng hiện tại (đánh dấu đã xem) vào localStorage
    const handleMenuClick = (key: string) => {
        setActiveSection(key);
        if (key === 'contact') {
            setViewedContactCount(newContactCount);
            localStorage.setItem('viewedContactCount', newContactCount.toString());
        }
        if (key === 'contact-web') {
            setViewedContactWebCount(newContactWebCount);
            localStorage.setItem('viewedContactWebCount', newContactWebCount.toString());
        }
    };

    // Xử lý thu gọn/mở rộng menu cha
    const handleParentMenuToggle = (key: string) => {
        setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    // Định nghĩa cấu trúc menu
    const menuItems = [
        {
            key: "access",
            icon: Eye,
            label: "Quản lý Truy cập",
        },
        {
            key: "statistical",
            icon: ChartNoAxesCombined,
            label: "Quản lý Thống kê",
        },
        {
            key: "interface-management",
            icon: LayoutDashboard,
            label: "Quản lý giao diện",
        },
        {
            key: "nguoi-dung",
            icon: Users,
            label: "Quản Lý Người dùng",
        },
        {
            key: "product",
            icon: ShoppingBasket,
            label: "Quản lý Sản phẩm",
        },
        {
            key: "pageproduct",
            icon: ShoppingBasket,
            label: "Quản lý Trang sản phẩm",
            children: [
                { key: "pageproduct", label: "Giao diện sản phẩm" },
                { key: "promotion", label: "Sản phẩm khuyến mại" },
            ],
        },
        {
            key: "voucher",
            icon: Receipt,
            label: "Quản lý Voucher",
        },
        {
            key: "service",
            icon: Zap,
            label: "Quản lý phần mềm",
        },
        {
            key: "order",
            icon: Box,
            label: "Quản lý Đơn hàng",
            children: [
                { key: "order-software", label: "Đơn hàng Website" },
                { key: "order-hardware", label: "Đơn hàng phần cứng" },
            ],
        },
        {
            key: "web-management",
            icon: Box,
            label: "Quản lý Website",
        },
        {
            key: "tin-tuc",
            icon: Newspaper,
            label: "Quản lý Tin tức",
        },
        {
            key: "contact",
            icon: Mail,
            label: "Quản lý Liên hệ (chung)",
        },
        {
            key: "contact-web",
            icon: Mail,
            label: "Liên hệ phần mềm",
        },
        {
            key: "about",
            icon: BookUser,
            label: "Quản lý trang giới thiệu",
        },
        {
            key: "event",
            icon: CalendarArrowUp,
            label: "Quản lý sự kiện",
        },
        {
            key: "box",
            icon: Key,
            label: "Quản lý Hộp Quà",
        },
        {
            key: "tarot",
            icon: Key,
            label: "Quản lý bộ bài Tarot",
        },
        {
            key: "comment",
            icon: MessageCircleMore,
            label: "Quản lý Bình luận",
        },
        {
            key: "evaluate",
            icon: ClipboardPenLine,
            label: "Quản lý đánh giá",
        },
        {
            key: "topup-manage",
            icon: CircleDollarSign,
            label: "Quản lý đơn nạp",
        },
        {
            key: "video-manage",
            icon: Clapperboard,
            label: "Quản lý Video",
        },
        {
            key: "aa",
            icon: Radio,
            label: "Quản lý Mạng xã hội",
            children: [
                { key: "smm-interface", label: "Giao diện MMO" },
                { key: "productMMO", label: "Sản phẩm số" },
                { key: "categoryMMO", label: "Danh mục Sản phẩm số" },
                { key: "notifyMMO", label: "Thông báo MMO" },
                { key: "orderMMO", label: "Đơn hàng MMO" },
                { key: "voucherMMO", label: "Voucher MMO" },
                { key: "commentMMO", label: "Bình luận MMO" },
            ],
        },
        {
            key: "seo",
            icon: Pen,
            label: "Quản lý SEO",
            children: [
                { key: "seo-interface", label: "Giao diện SEO" },
                { key: "question-seo", label: "Câu hỏi về SEO" },
                { key: "oderseo", label: "Đơn hàng SEO" },
            ],
        },
        {
            key: "forum",
            icon: LayoutDashboard,
            label: "Quản lý Forum",
            children: [
                { key: "forum", label: "Các bài đăng tuyển dụng" },
                { key: "postforum", label: "Bài viết Forum" },
                { key: "shopMMO", label: "Quản lý Shop MMO" },
            ]
        },
        {
            key: "manage-sidebar",
            icon: Columns2,
            label: "Quản lý thanh Sidebar",
        },
        {
            key: "bell",
            icon: Bell,
            label: "Thông báo Chuông",
        },
        {
            key: "shoppe",
            icon: Bell,
            label: "Quản lý Shoppe",
        },
        {
            key: "footer",
            icon: Key,
            label: "Quản lý Footer",
        },

    ];

    // Import động các trang đơn hàng
    // const ServiceOrdersPage = lazy(() => import("../../orders/service/page"));
    const HardwareOrdersPage = lazy(() => import("../../orders/hardware/page"));
    const SoftwareOrdersPage = lazy(() => import("../../orders/software/page"));

    const renderSectionContent = () => {
        switch (activeSection) {
            case "access":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <AccessPage />
                    </Suspense>
                );
            case "statistical":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <StatisticalPage />
                    </Suspense>
                );
            case "interface-management":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <InterfaceManagementPage />
                    </Suspense>
                );
            case "nguoi-dung":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <UserPage />
                    </Suspense>
                );
            case "product":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ProductPage />
                    </Suspense>
                );
            case "voucher":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <VoucherPage />
                    </Suspense>
                );
            case "service":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <SoftwarePage />
                    </Suspense>
                );
            case "order-hardware":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <HardwareOrdersPage />
                    </Suspense>
                );
            case "order-software":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <SoftwareOrdersPage />
                    </Suspense>
                );
            case "web-management":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <WebManagementPage />
                    </Suspense>
                );
            case "tin-tuc":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <BlogsPage />
                    </Suspense>
                );
            case "contact":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ContactPage />
                    </Suspense>
                );
            case "contact-web":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ContactWebPage />
                    </Suspense>
                );
            case "about":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <AboutPage />
                    </Suspense>
                );
            case "event":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <EventPage />
                    </Suspense>
                );
            case "box":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <AdminBoxPage />
                    </Suspense>
                );
            case "tarot":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <TarotPage />
                    </Suspense>
                );
            case "comment":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <CommentsPage />
                    </Suspense>
                );
            case "evaluate":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <EvaluatePage />
                    </Suspense>
                );
            case "topup-manage":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <TopUpPage />
                    </Suspense>
                );
            case "video-manage":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <AdminVideoPage />
                    </Suspense>
                );
            case "pageproduct":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <PageProductPage />
                    </Suspense>
                );
            case "promotion":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <PromotionPage />
                    </Suspense>
                );
            //seo
            case "oderseo":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <OderSEOPage />
                    </Suspense>
                );
            case "question-seo":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <QuestionSeoPage />
                    </Suspense>
                );
            //MMO
            case "smm-interface":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <InterfaceMMO />
                    </Suspense>
                );
            case "productMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ProductMMOPage />
                    </Suspense>
                );
            case "categoryMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <CategoryMMO />
                    </Suspense>
                );
            case "notifyMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <NotifyMMO />
                    </Suspense>
                );
            case "voucherMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <VoucherMMOPage />
                    </Suspense>
                );
            case "orderMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <OrderMMOPage />
                    </Suspense>
                );
            case "forum":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ForumManagePage />
                    </Suspense>
                );
            case "postforum":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <AdminPostForumPage />
                    </Suspense>
                );
            case "commentMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <CommentMMOAdminPage />
                    </Suspense>
                );
            case "shopMMO":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ShopMMO />
                    </Suspense>
                );
            case "manage-sidebar":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <ManageSidebar />
                    </Suspense>
                );
            case "bell":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <BellPage />
                    </Suspense>
                );
            case "shoppe":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <PageShoppe />
                    </Suspense>
                );

            case "footer":
                return (
                    <Suspense fallback={<div>Đang tải...</div>}>
                        <FooterPage />
                    </Suspense>
                );
            case "cai-dat":
                return <div className="p-4">Nội dung Cài đặt ở đây.</div>;
            default:
                return null;
        }
    };

    return (
        <div className="flex min-h-screen">
            {/* Sidebar trái - Cố định */}
            <aside className="w-64 h-screen bg-gray-900 border-r border-gray-700 p-4 flex flex-col fixed top-0 left-0 overflow-y-auto z-40">
                <div className="text-xl font-bold text-white mb-6 uppercase tracking-wider">
                    Admin Anbi Web
                </div>
                <nav className="flex flex-col gap-1">
                    {menuItems.map((item) => {
                        if (!item.children) {
                            // Mục không có menu con
                            const isActive = activeSection === item.key;
                            const linkClasses = `
                                flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-200 relative
                                ${isActive
                                    ? "bg-blue-600 text-white shadow-md"
                                    : "text-gray-300 hover:bg-gray-700 hover:text-white"
                                }
                            `;
                            const IconComponent = item.icon;
                            const iconClasses = `w-5 h-5 ${isActive ? "text-white" : "text-blue-400"}`;
                            // ...badge logic giữ nguyên...
                            let badgeCount = 0;
                            if (isInitialized) {
                                if (item.key === "contact") {
                                    if (viewedContactCount === null) {
                                        badgeCount = newContactCount;
                                    } else if (newContactCount > viewedContactCount) {
                                        badgeCount = newContactCount - viewedContactCount;
                                    }
                                } else if (item.key === "contact-web") {
                                    if (viewedContactWebCount === null) {
                                        badgeCount = newContactWebCount;
                                    } else if (newContactWebCount > viewedContactWebCount) {
                                        badgeCount = newContactWebCount - viewedContactWebCount;
                                    }
                                }
                            }
                            const shouldShowBadge = badgeCount > 0 && activeSection !== item.key;
                            return (
                                <button
                                    key={item.key}
                                    className={linkClasses}
                                    onClick={() => handleMenuClick(item.key)}
                                >
                                    <div className="relative">
                                        <IconComponent className={iconClasses} />
                                        {shouldShowBadge && (
                                            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 animate-pulse">
                                                {badgeCount > 99 ? '99+' : badgeCount}
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-medium text-sm flex-1">{item.label}</span>
                                    {shouldShowBadge && (
                                        <span className="bg-red-500 text-white text-xs font-bold rounded-full px-2 py-0.5">
                                            {badgeCount > 99 ? '99+' : badgeCount}
                                        </span>
                                    )}
                                </button>
                            );
                        } else {
                            // Mục có menu con (ví dụ: Đơn hàng)
                            const isParentActive = item.children.some(child => activeSection === child.key);
                            const isOpen = openMenus[item.key] || isParentActive;
                            const linkClasses = `
                                flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-200 relative cursor-pointer
                                ${isParentActive
                                    ? "bg-blue-600 text-white shadow-md"
                                    : "text-gray-300 hover:bg-gray-700 hover:text-white"
                                }
                            `;
                            const IconComponent = item.icon;
                            const iconClasses = `w-5 h-5 ${isParentActive ? "text-white" : "text-blue-400"}`;
                            return (
                                <div key={item.key}>
                                    <div className={linkClasses} onClick={() => handleParentMenuToggle(item.key)}>
                                        <IconComponent className={iconClasses} />
                                        <span className="font-medium text-sm flex-1">{item.label}</span>
                                        <svg className={`w-4 h-4 ml-1 transition-transform duration-200 ${isOpen ? "rotate-90" : "rotate-0"}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                                    </div>
                                    {isOpen && (
                                        <div className="ml-7 flex flex-col gap-1 mt-1">
                                            {item.children.map(child => {
                                                const isActive = activeSection === child.key;
                                                return (
                                                    <button
                                                        key={child.key}
                                                        className={`px-3 py-2 rounded-lg text-left transition-colors duration-200 text-sm ${isActive ? "bg-blue-100 text-blue-800 font-bold" : "text-gray-500 hover:bg-gray-200 hover:text-blue-700"}`}
                                                        onClick={() => handleMenuClick(child.key)}
                                                    >
                                                        {child.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                    })}
                </nav>
                {/* Cài đặt */}
                <div className="mt-auto pt-4 border-t border-gray-700">
                    <button
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-200 ${activeSection === "cai-dat" ? "bg-blue-600 text-white shadow-md" : "text-gray-300 hover:bg-gray-700 hover:text-white"}`}
                        onClick={() => setActiveSection("cai-dat")}
                    >
                        <Settings className={`w-5 h-5 ${activeSection === "cai-dat" ? "text-white" : "text-blue-400"}`} />
                        <span className="font-medium text-sm">Cài đặt</span>
                    </button>
                </div>
            </aside>
            {/* Container nội dung động bên phải - thêm margin-left để tránh bị che bởi sidebar */}
            <div className="flex-1 bg-white ml-64 min-h-screen overflow-y-auto">
                {renderSectionContent()}
            </div>
        </div>
    );
}