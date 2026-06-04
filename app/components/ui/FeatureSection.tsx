"use client";
import React from "react";
import { useState, useMemo } from "react";
import Image from "next/image";
import { Code, Settings, HardDrive, Zap, CheckCircle, BarChart3 } from 'lucide-react'; // 💡 Import Lucide Icons

// 1. ĐỊNH NGHĨA INTERFACE CHO TAB
interface ITab {
    id: number;
    title: string;
    icon: React.ReactNode;
    headline: string;
    content: string[];
    ctaText: string;
    ctaLink: string;
    imageSrc: {
        phone: string;
        tablet: string;
    };
    imageAlt: string;
}

// 2. DỮ LIỆU CÁC TABS VÀ NỘI DUNG RIÊNG BIỆT CỦA CHÚNG
const tabsData: ITab[] = [
    {
        id: 1,
        title: "Thiết kế Website",
        icon: <Code size={24} />, // 💡 Thay thế SVG bằng Lucide Icon
        headline: "Thiết Kế Website Chuyên Nghiệp - Tối Ưu Hiệu Quả Kinh Doanh",
        content: [
            "Thiết kế website chuẩn SEO, giao diện hiện đại, thân thiện người dùng.",
            "Phân tích hành vi người dùng – nguồn lưu lượng.",
            "Tối ưu trải nghiệm người dùng để tăng tỷ lệ chuyển đổi.",
            "Bảo trì và hỗ trợ kỹ thuật 24/7." // Thêm 1 mục để danh sách đồng đều hơn
        ],
        ctaText: "Tham khảo dịch vụ thiết kế web",
        ctaLink: "/services/design-web",
        imageSrc: { phone: "https://www.sapo.vn/Themes/Portal/Default/StylesV2/images/landingsite/ld-websitedesign/professionalwebsite/thiet-ke-giao-dien-website-chuan-seo.png", tablet: "https://www.sapo.vn/Themes/Portal/Default/StylesV2/images/landingsite/ld-websitedesign/professionalwebsite/thiet-ke-giao-dien-website-chuan-seo.png" },
        imageAlt: "Giao diện website responsive trên điện thoại và máy tính bảng"
    },
    {
        id: 2,
        title: "Phần mềm Quản trị",
        icon: <BarChart3 size={24} />, // 💡 Icon Quản trị doanh nghiệp
        headline: "Hệ thống Quản trị Doanh Nghiệp - Tối ưu Quy trình Kinh doanh",
        content: [
            "Quản lý toàn bộ quy trình kinh doanh: bán hàng, mua hàng, kho hàng và tài chính.",
            "Tự động hóa báo cáo doanh thu, tồn kho, và lợi nhuận theo thời gian thực.",
            "Hệ thống CRM tích hợp giúp quản lý khách hàng, dự án và hợp đồng hiệu quả.",
            "Phân tích dữ liệu và dashboard trực quan hỗ trợ quyết định kinh doanh."
        ],
        ctaText: "Tìm hiểu giải pháp ERP",
        ctaLink: "/services/design-software",
        imageSrc: { phone: "https://i.pinimg.com/736x/67/4d/09/674d09f6b84a8d92dd5f76be668c89d8.jpg", tablet: "https://i.pinimg.com/736x/67/4d/09/674d09f6b84a8d92dd5f76be668c89d8.jpg" },
        imageAlt: "Giao diện hệ thống quản trị doanh nghiệp trên máy tính"
    },
    {
        id: 3,
        title: "Phần Mềm AI",
        icon: <Settings size={24} />, // 💡 Thay thế SVG bằng Lucide Icon
        headline: "Đột Phá Hiệu Suất Với Hệ Sinh Thái Công Cụ Thông Minh",
        content: [
            "Thiết kế chatbot riêng cho website bán hàng tư vấn sản phẩm.",
            "Tự động hóa quy trình vận hành (Automation) giúp tiết kiệm 70% thời gian",
            "Hệ thống tạo mã QR động, cá nhân hóa cho từng chiến dịch Marketing.",
            "Các công cụ AI tự động hóa quy trình làm việc."
        ],
        ctaText: "Xem ngay sản phẩm AI",
        ctaLink: "/product/san-pham-so",
        imageSrc: { phone: "/images/mockup/phone-design.png", tablet: "https://i.pinimg.com/736x/b1/ab/2a/b1ab2ab1b20a918966cdd0b91a4fb2cd.jpg" },
        imageAlt: "Giao diện ứng dụng phần mềm trên thiết bị di động"
    },
    {
        id: 4,
        title: "Phần Cứng",
        icon: <HardDrive size={24} />, // 💡 Thay thế SVG bằng Lucide Icon
        headline: "Sản phẩm linh kiện phần cứng điện thoại, máy tính, laptop và phụ kiện chất lượng cao",
        content: [
            "Linh kiện máy tính, laptop: Bàn phím, chuột vi tính, tai nghe, cáp sạc , và GPU (Card đồ họa) mạnh mẽ.",
            "Thiết bị ngoại vi: Màn hình tần số quét cao (144Hz, 240Hz), Bàn phím cơ/membrane, Chuột gaming.",
            "Linh kiện điện thoại: Ốp lưng, cường lực, sạc nhanh, pin dự phòng, tai nghe true wireless.",
            "Bảo hành chính hãng, giao hàng tận nơi."
        ],
        ctaText: "Xem ngay sản phẩm",
        ctaLink: "/product/linh-kien",
        imageSrc: { phone: "https://i.pinimg.com/736x/2b/94/74/2b94748a1dfac4f156afd4b5e7999e75.jpg", tablet: "https://i.pinimg.com/736x/0c/9e/d4/0c9ed4627fca6ee7c0f47d724dbfb9ca.jpg" },
        imageAlt: "Thiết bị phần cứng máy tính và phụ kiện"
    },
    {
        id: 5,
        title: "Tối ưu Marketing",
        icon: <Zap size={24} />, // 💡 Thay thế SVG bằng Lucide Icon
        headline: "Công cụ Marketing hiệu quả, tăng tỷ lệ chuyển đổi bán hàng",
        content: [
            "Tối ưu hóa cho SEO, giúp nội dung của bạn lên top tìm kiếm Google.",
            "Tích hợp các công cụ Email Marketing tự động hóa và Chatbot hỗ trợ khách hàng.",
            "Quản lý và đo lường các chiến dịch quảng cáo đa kênh (Google Ads, Facebook Ads).",
            "Các dịch vụ mạng xã hội như: Tiktok, Facebook, Instagram, YouTube, Zalo..."
        ],
        ctaText: "Khám phá công cụ Marketing",
        ctaLink: "/services/dich-vu-seo",
        imageSrc: { phone: "/images/mockup/phone-marketing.png", tablet: "https://i.pinimg.com/736x/1b/c2/da/1bc2da17ca5fdf25ff407c1ffe60c8d7.jpg" },
        imageAlt: "Biểu đồ marketing và công cụ quảng cáo trên thiết bị"
    },
    {
        id: 6,
        title: "Sản phẩm số",
        icon: <Code size={24} />, // digital products
        headline: "Sản phẩm số chất lượng — khóa học, template, công cụ",
        content: [
            "Kho sản phẩm số: template, theme, plugin, tài liệu học tập.",
            "Khóa học và tài liệu hướng dẫn chuyên sâu, cập nhật thực tế.",
            "Công cụ/ứng dụng nhẹ hỗ trợ marketing và tự động hóa quy trình.",
            "Bản quyền rõ ràng, hỗ trợ kỹ thuật và cập nhật sản phẩm."
        ],
        ctaText: "Xem sản phẩm số",
        ctaLink: "/product/san-pham-so",
        imageSrc: { phone: "/images/mockup/phone-digital.png", tablet: "/ThietKe-41538.png" },
        imageAlt: "Sản phẩm số: khóa học, template và công cụ"
    },
];

// 3. HÀM TÌM KIẾM TAB (Đã thêm type)
const findActiveTab = (activeId: number): ITab | undefined => tabsData.find(t => t.id === activeId);

// 4. COMPONENT CHÍNH
export default function FeatureSection() {
    const [active, setActive] = useState(1);
    const [loading, setLoading] = useState(true);

    // Typing animation state
    const typingWords = useMemo(() => [
        "Thiết kế Website",
        "Phần mềm quản trị doanh nghiệp",
        "Phần mềm AI",
        "Sản phẩm số",
        "Phần cứng",
        "Marketing"
    ], []);
    const [typedIndex, setTypedIndex] = useState(0);
    const [typedText, setTypedText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const typingSpeed = 80;
    const deletingSpeed = 40;
    const pauseTime = 1200;

    React.useEffect(() => {
        let timer: NodeJS.Timeout;
        const currentWord = typingWords[typedIndex];
        if (!isDeleting && typedText.length < currentWord.length) {
            timer = setTimeout(() => {
                setTypedText(currentWord.slice(0, typedText.length + 1));
            }, typingSpeed);
        } else if (isDeleting && typedText.length > 0) {
            timer = setTimeout(() => {
                setTypedText(currentWord.slice(0, typedText.length - 1));
            }, deletingSpeed);
        } else if (!isDeleting && typedText.length === currentWord.length) {
            timer = setTimeout(() => setIsDeleting(true), pauseTime);
        } else if (isDeleting && typedText.length === 0) {
            timer = setTimeout(() => {
                setIsDeleting(false);
                setTypedIndex((prev) => (prev + 1) % typingWords.length);
            }, 400);
        }
        return () => clearTimeout(timer);
    }, [typedText, isDeleting, typedIndex, typingWords]);

    // Sử dụng useMemo để tránh currentTab được tính toán lại không cần thiết
    const currentTab = useMemo(() => findActiveTab(active), [active]);

    // Giữ nguyên logic loading
    React.useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 500); // Giảm thời gian loading
        return () => clearTimeout(timer);
    }, []);

    if (!currentTab) {
        return null;
    }

    return (
        <section className="py-10 sm:py-14 md:py-20 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-teal-200/20 to-blue-200/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-200/20 to-purple-200/20 rounded-full blur-3xl" />
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
                {/* TIÊU ĐỀ SECTION */}
                <div className="text-center mb-8 sm:mb-10 md:mb-14">
                    <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-600 via-orange-500 to-orange-500 animate-gradient">
                            Dịch Vụ chỉ có Tại Anbi
                        </span>
                    </h2>
                    <p className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg lg:text-xl text-gray-500 max-w-2xl mx-auto px-4">
                        Giải pháp toàn diện từ:
                        <span className="ml-2 font-semibold text-orange-500 typing-effect">
                            {typedText}
                            <span className="blinking-cursor">|</span>
                        </span>
                        .
                    </p>
                </div>

                {/* CONTAINER TABS CHÍNH */}
                <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-xl shadow-blue-100/50 p-3 sm:p-5 md:p-8 relative overflow-hidden border border-white/50 ring-1 ring-gray-100/50">
                    {/* Subtle gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/50 via-transparent to-blue-50/30 pointer-events-none" />

                    {/* Loading animation overlay */}
                    {loading && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/95 backdrop-blur-md">
                            <div className="relative">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-orange-500/20 rounded-full" />
                                <div className="absolute inset-0 w-12 h-12 sm:w-16 sm:h-16 border-4 border-transparent border-t-orange-500 rounded-full animate-spin" />
                            </div>
                        </div>
                    )}

                    {/* 💡 1. TABS MENU: Modern Pill Style - Full Content Display */}
                    <div className="relative -ml-3 sm:-ml-4 md:-ml-6 lg:-ml-8 p-2 sm:p-2.5 md:p-3 bg-gradient-to-r from-gray-100 to-gray-50 rounded-xl sm:rounded-2xl md:rounded-3xl mb-8 sm:mb-10 md:mb-12 overflow-x-auto md:overflow-visible scrollbar-hide z-10 [-webkit-overflow-scrolling:touch]">
                        <div className="flex flex-wrap md:flex-nowrap gap-2 sm:gap-2.5 md:gap-3 justify-start">
                            {tabsData.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setActive(t.id)}
                                    className={`
                                        group relative flex items-center gap-1.5 px-2.5 py-2 sm:px-4 sm:py-2.5 md:px-6 md:py-3 rounded-lg sm:rounded-xl md:rounded-2xl transition-all duration-300 font-medium text-xs sm:text-sm md:text-base whitespace-normal flex-shrink-0 min-w-fit
                                        ${active === t.id
                                            ? "bg-gradient-to-r from-orange-400 via-orange-400 to-orange-500 text-white shadow-lg shadow-orange-500/25 scale-[1.01]"
                                            : "text-gray-600 hover:text-gray-900 hover:bg-white/80 hover:shadow-md"
                                        }
                                    `}
                                >
                                    <div className={`transition-transform duration-300 flex-shrink-0 [&>svg]:w-4 [&>svg]:h-4 sm:[&>svg]:w-5 sm:[&>svg]:h-5 md:[&>svg]:w-6 md:[&>svg]:h-6 ${active === t.id ? "scale-110" : "text-orange-500 group-hover:scale-110"}`}>
                                        {t.icon}
                                    </div>
                                    <span className="font-semibold">{t.title}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 💡 2. KHU VỰC NỘI DUNG & HÌNH ẢNH */}
                    <div className={`transition-opacity duration-700 ${loading ? 'opacity-0' : 'opacity-100'}`}>
                        <ContentDisplay currentTab={currentTab} />
                    </div>

                </div>
                {/* Modern CSS animations */}
                <style jsx global>{`
                    @keyframes fadeIn {
                        0% { opacity: 0; }
                        100% { opacity: 1; }
                    }
                    @keyframes slideIn {
                        0% { opacity: 0; transform: translateY(20px); }
                        100% { opacity: 1; transform: translateY(0); }
                    }
                    @keyframes float {
                        0%, 100% { transform: translateY(0) rotate(-3deg); }
                        50% { transform: translateY(-10px) rotate(-3deg); }
                    }
                    @keyframes bounce-slow {
                        0%, 100% { transform: translateY(0); }
                        50% { transform: translateY(-8px); }
                    }
                    @keyframes pulse-slow {
                        0%, 100% { opacity: 0.5; transform: scale(1); }
                        50% { opacity: 0.8; transform: scale(1.05); }
                    }
                    @keyframes gradient {
                        0% { background-position: 0% 50%; }
                        50% { background-position: 100% 50%; }
                        100% { background-position: 0% 50%; }
                    }
                    .animate-fadeIn {
                        animation: fadeIn 0.5s ease-out;
                    }
                    .animate-slideIn {
                        animation: slideIn 0.6s ease-out;
                    }
                    .animate-float {
                        animation: float 4s ease-in-out infinite;
                    }
                    .animate-bounce-slow {
                        animation: bounce-slow 3s ease-in-out infinite;
                    }
                    .animate-pulse-slow {
                        animation: pulse-slow 4s ease-in-out infinite;
                    }
                    .animate-gradient {
                        background-size: 200% 200%;
                        animation: gradient 3s ease infinite;
                    }
                    .animate-spin {
                        animation: spin 1s linear infinite;
                    }
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                    /* Hide scrollbar */
                    .scrollbar-hide {
                        -ms-overflow-style: none;
                        scrollbar-width: none;
                    }
                    .scrollbar-hide::-webkit-scrollbar {
                        display: none;
                    }
                    /* Typing effect */
                    .typing-effect {
                        display: inline-block;
                        min-width: 120px;
                        white-space: nowrap;
                        overflow: hidden;
                        vertical-align: middle;
                    }
                    .blinking-cursor {
                        display: inline-block;
                        width: 1ch;
                        animation: blink-cursor 1s steps(2, start) infinite;
                    }
                    @keyframes blink-cursor {
                        0%, 100% { opacity: 1; }
                        50% { opacity: 0; }
                    }
                `}</style>
            </div>
        </section>
    );
}

// 5. COMPONENT HIỂN THỊ NỘI DUNG (Modern & Beautiful)
const ContentDisplay = ({ currentTab }: { currentTab: ITab }) => {
    return (
        <div
            key={currentTab.id}
            className="flex flex-col lg:flex-row gap-6 sm:gap-8 lg:gap-12 w-full animate-slideIn relative z-10"
        >
            {/* Văn bản */}
            <div className="w-full lg:w-1/2 order-2 lg:order-1 flex flex-col justify-center">
                {/* Badge */}
                <div className="mb-3 sm:mb-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs sm:text-sm font-medium text-teal-700 bg-teal-50 rounded-full border border-teal-100">
                        <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-pulse" />
                        {currentTab.title}
                    </span>
                </div>

                <h3 className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-bold text-gray-900 mb-4 sm:mb-5 md:mb-6 leading-tight">
                    {currentTab.headline}
                </h3>

                <div className="space-y-2.5 sm:space-y-3 md:space-y-4 mb-6 sm:mb-8">
                    {currentTab.content.map((item: string, i: number) => (
                        <div
                            key={i}
                            className="flex gap-2.5 sm:gap-3 items-start p-2.5 sm:p-3 rounded-xl bg-gradient-to-r from-gray-50 to-transparent hover:from-teal-50 hover:to-transparent transition-all duration-300 group"
                            style={{ animationDelay: `${i * 0.1}s` }}
                        >
                            <span className="flex-shrink-0 w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                                <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" strokeWidth={3} />
                            </span>
                            <p className="flex-1 text-xs sm:text-sm md:text-base text-gray-600 leading-relaxed group-hover:text-gray-900 transition-colors">{item}</p>
                        </div>
                    ))}
                </div>

                <a
                    href={currentTab.ctaLink}
                    className="inline-flex items-center gap-2 w-fit bg-gradient-to-r from-teal-500 via-cyan-500 to-blue-500 text-white px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-3.5 rounded-xl sm:rounded-2xl text-sm sm:text-base font-bold shadow-lg shadow-teal-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-teal-500/30 hover:-translate-y-0.5 active:translate-y-0 group"
                >
                    <span>{currentTab.ctaText}</span>
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                </a>
            </div>

            {/* Hình ảnh Mockup */}
            <div className="w-full lg:w-1/2 flex items-center justify-center relative min-h-[260px] sm:min-h-[360px] md:min-h-[480px] lg:min-h-[520px] order-1 lg:order-2 mb-2 sm:mb-4 lg:mb-0">
                {/* Background glow effect */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-48 h-48 sm:w-64 sm:h-64 md:w-80 md:h-80 bg-gradient-to-br from-teal-400/20 via-cyan-400/20 to-blue-400/20 rounded-full blur-3xl animate-pulse-slow" />
                </div>

                {/* Main Mockup: Larger single display (phone removed) */}
                <div className="relative z-10 mx-auto">
                    <Image
                        src={currentTab.imageSrc.tablet}
                        alt={currentTab.imageAlt}
                        width={900}
                        height={600}
                        className="mx-auto object-contain w-[340px] sm:w-[540px] md:w-[760px] lg:w-[920px] xl:w-[1080px] h-auto rounded-2xl shadow-2xl ring-1 ring-black/5 transition-transform duration-500 hover:scale-[1.02] rotate-0 sm:-rotate-2 sm:translate-x-1"
                        unoptimized
                    />
                </div>

                {/* Floating elements */}
                <div className="absolute top-4 right-4 sm:top-8 sm:right-8 w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl shadow-lg animate-bounce-slow opacity-80" style={{ animationDelay: '0.5s' }} />
                <div className="absolute bottom-4 left-4 sm:bottom-8 sm:left-8 w-6 h-6 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg shadow-lg animate-bounce-slow opacity-80" style={{ animationDelay: '0.7s' }} />
            </div>
        </div>
    );
};