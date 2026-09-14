"use client";
import React from "react";
import { useState, useMemo } from "react";
import Image from "next/image";
import { Code, Settings, HardDrive, CheckCircle2, BarChart3, ArrowRight } from "lucide-react";

// 1. ĐỊNH NGHĨA INTERFACE CHO TAB
interface ITab {
    id: number;
    title: string;
    icon: React.ReactNode;
    headline: string;
    content: string[];
    ctaText: string;
    ctaLink: string;
    image: string;
    imageAlt: string;
}

// 2. DỮ LIỆU CÁC TABS — nội dung ở mức vừa phải: ngắn gọn nhưng đủ ý, ảnh thật đúng chủ đề
const tabsData: ITab[] = [
    {
        id: 1,
        title: "Thiết kế Website",
        icon: <Code size={20} strokeWidth={2} />,
        headline: "Website chuẩn SEO, đẹp và chuyển đổi cao",
        content: [
            "Giao diện chuẩn SEO, tải trang nhanh",
            "Tối ưu trải nghiệm, tăng tỷ lệ chuyển đổi",
            "Bảo trì và hỗ trợ kỹ thuật 24/7",
        ],
        ctaText: "Xem dịch vụ thiết kế web",
        ctaLink: "/services/design-web",
        image:
            "https://images.unsplash.com/photo-1530435460869-d13625c69bbf?auto=format&fit=crop&w=1600&q=80",
        imageAlt: "Trang chủ website hiển thị trên màn hình máy tính",
    },
    {
        id: 2,
        title: "Phần mềm Quản trị",
        icon: <BarChart3 size={20} strokeWidth={2} />,
        headline: "Vận hành doanh nghiệp gọn trong một hệ thống",
        content: [
            "Quản lý bán hàng, kho và tài chính",
            "Báo cáo doanh thu theo thời gian thực",
            "CRM tích hợp, quản lý khách hàng dễ dàng",
        ],
        ctaText: "Tìm hiểu giải pháp ERP",
        ctaLink: "/services/design-software",
        image:
            "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80",
        imageAlt: "Báo cáo và biểu đồ thống kê kinh doanh trên laptop",
    },
    {
        id: 3,
        title: "Phần mềm AI",
        icon: <Settings size={20} strokeWidth={2} />,
        headline: "Tự động hóa vận hành với AI thông minh",
        content: [
            "Chatbot tự động tư vấn sản phẩm",
            "Tự động hóa quy trình, tiết kiệm 70% thời gian",
            "Mã QR động cho từng chiến dịch marketing",
        ],
        ctaText: "Xem sản phẩm AI",
        ctaLink: "/product/san-pham-so",
        image:
            "https://images.unsplash.com/photo-1744640326166-433469d102f2?auto=format&fit=crop&w=1600&q=80",
        imageAlt: "Chip AI phát sáng trên bảng mạch điện tử",
    },
    {
        id: 4,
        title: "Phần cứng",
        icon: <HardDrive size={20} strokeWidth={2} />,
        headline: "Linh kiện và phụ kiện công nghệ chính hãng",
        content: [
            "Linh kiện máy tính, laptop đầy đủ",
            "Phụ kiện gaming: bàn phím, chuột, tai nghe",
            "Bảo hành chính hãng, giao hàng tận nơi",
        ],
        ctaText: "Xem sản phẩm phần cứng",
        ctaLink: "/product/linh-kien",
        image:
            "https://images.unsplash.com/photo-1629429409772-20bcd53917d2?auto=format&fit=crop&w=1600&q=80",
        imageAlt: "Bàn phím cơ và thiết bị gaming",
    },
    {
        id: 6,
        title: "Sản phẩm số",
        icon: <Code size={20} strokeWidth={2} />,
        headline: "Khóa học và công cụ số, dùng được ngay",
        content: [
            "Kho template, theme và plugin đa dạng",
            "Khóa học chuyên sâu, cập nhật thực tế",
            "Bản quyền rõ ràng, hỗ trợ kỹ thuật lâu dài",
        ],
        ctaText: "Xem sản phẩm số",
        ctaLink: "/product/san-pham-so",
        image:
            "https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&w=1600&q=80",
        imageAlt: "Laptop mở cạnh sách, không gian học tập trực tuyến",
    },
];

const findActiveTab = (activeId: number): ITab | undefined => tabsData.find((t) => t.id === activeId);

// 3. COMPONENT CHÍNH
export default function FeatureSection() {
    const [active, setActive] = useState(1);

    const typingWords = useMemo(
        () => ["Thiết kế Website", "Phần mềm quản trị", "Phần mềm AI", "Sản phẩm số", "Phần cứng"],
        []
    );
    const [typedIndex, setTypedIndex] = useState(0);
    const [typedText, setTypedText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    React.useEffect(() => {
        const typingSpeed = 80;
        const deletingSpeed = 40;
        const pauseTime = 1200;
        let timer: ReturnType<typeof setTimeout>;
        const currentWord = typingWords[typedIndex];

        if (!isDeleting && typedText.length < currentWord.length) {
            timer = setTimeout(() => setTypedText(currentWord.slice(0, typedText.length + 1)), typingSpeed);
        } else if (isDeleting && typedText.length > 0) {
            timer = setTimeout(() => setTypedText(currentWord.slice(0, typedText.length - 1)), deletingSpeed);
        } else if (!isDeleting && typedText.length === currentWord.length) {
            timer = setTimeout(() => setIsDeleting(true), pauseTime);
        } else if (isDeleting && typedText.length === 0) {
            timer = setTimeout(() => {
                setIsDeleting(false);
                setTypedIndex((prev) => (prev + 1) % typingWords.length);
            }, 300);
        }
        return () => clearTimeout(timer);
    }, [typedText, isDeleting, typedIndex, typingWords]);

    const currentTab = useMemo(() => findActiveTab(active), [active]);
    if (!currentTab) return null;

    return (
        <section className="relative overflow-hidden bg-[#FAF9F6] py-14 sm:py-16 md:py-24">
            {/* một khối glow duy nhất phía sau — giữ sự tiết chế thay vì rải nhiều hiệu ứng */}
            <div
                aria-hidden
                className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-orange-200/30 blur-[110px]"
            />

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* TIÊU ĐỀ SECTION */}
                <div className="mx-auto mb-10 max-w-xl text-center sm:mb-14">
                    <h2 className="text-[28px] font-bold leading-tight text-[#14181F] sm:text-4xl md:text-[44px]">
                        Dịch vụ chỉ có tại Anbi
                    </h2>
                    <p className="mt-3 text-base text-[#8A8D95] sm:text-lg">
                        <span className="inline-block min-w-[190px] font-semibold text-orange-600 sm:min-w-[220px]">
                            {typedText}
                            <span className="ml-0.5 inline-block w-[2px] animate-[blink_1s_steps(2,start)_infinite] bg-orange-500 align-middle">
                                &nbsp;
                            </span>
                        </span>
                    </p>
                </div>

                {/* KHỐI TABS CHÍNH */}
                <div className="rounded-[28px] border border-[#ECE9E3] bg-white p-3 shadow-[0_20px_60px_-30px_rgba(20,24,31,0.25)] sm:p-5 md:p-8">
                    {/* 1. TABS MENU */}
                    <div
                        role="tablist"
                        aria-label="Danh mục dịch vụ"
                        className="mb-8 flex gap-2 overflow-x-auto scrollbar-hide sm:mb-10 sm:flex-wrap sm:gap-2.5 [-webkit-overflow-scrolling:touch]"
                    >
                        {tabsData.map((t) => {
                            const isActive = active === t.id;
                            return (
                                <button
                                    key={t.id}
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => setActive(t.id)}
                                    className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:px-5 sm:py-3 sm:text-[15px] ${isActive
                                        ? "bg-[#f57226] text-white"
                                        : "bg-[#F4F2ED] text-[#5B5F6B] hover:bg-[#ECE9E3] hover:text-[#14181F]"
                                        }`}
                                >
                                    <span className={isActive ? "text-orange-400" : "text-[#9A9DA6]"}>{t.icon}</span>
                                    <span className="whitespace-nowrap">{t.title}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* 2. NỘI DUNG & HÌNH ẢNH */}
                    <ContentDisplay currentTab={currentTab} />
                </div>
            </div>

            <style jsx global>{`
                @keyframes blink {
                    0%,
                    100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0;
                    }
                }
                @keyframes fadeSlide {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fadeSlide {
                    animation: fadeSlide 0.45s ease-out;
                }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </section>
    );
}

// 4. COMPONENT HIỂN THỊ NỘI DUNG — ảnh làm chủ đạo, chữ rút gọn tối đa
const ContentDisplay = ({ currentTab }: { currentTab: ITab }) => {
    return (
        <div key={currentTab.id} className="grid animate-fadeSlide gap-6 lg:grid-cols-5 lg:gap-10">
            {/* Hình ảnh — chiếm phần lớn diện tích, là điểm nhấn chính */}
            <div className="relative order-1 aspect-[16/11] overflow-hidden rounded-2xl sm:aspect-[16/9] lg:order-2 lg:col-span-3 lg:aspect-auto lg:h-full lg:min-h-[420px]">
                <Image
                    src={currentTab.image}
                    alt={currentTab.imageAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover"
                    priority={currentTab.id === 1}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#14181F] backdrop-blur-sm">
                    <span className="text-orange-500">{currentTab.icon}</span>
                    {currentTab.title}
                </span>
            </div>

            {/* Văn bản — ngắn gọn, chỉ giữ điều cốt lõi */}
            <div className="order-2 flex flex-col justify-center lg:order-1 lg:col-span-2">
                <h3 className="text-xl font-bold leading-snug text-[#14181F] sm:text-2xl">
                    {currentTab.headline}
                </h3>

                <ul className="mt-5 space-y-2.5 sm:mt-6">
                    {currentTab.content.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" strokeWidth={2} />
                            <span className="text-sm leading-relaxed text-[#3A3D45] sm:text-base">{item}</span>
                        </li>
                    ))}
                </ul>

                <a
                    href={currentTab.ctaLink}
                    className="group mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-[#14181F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-600 sm:mt-8"
                >
                    {currentTab.ctaText}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </a>
            </div>
        </div>
    );
};