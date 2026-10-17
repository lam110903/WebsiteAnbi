"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import PdfSlideViewer from "./PdfSlideViewer";

const samples = [
    {
        src: "/slide-samples/company-profile.webp",
        pages: "/slide-pages/company-profile",
        pageCount: 14,
        alt: "Slide giới thiệu Công ty TNHH Đào tạo và Giải pháp TN7",
        category: "Doanh nghiệp",
        title: "Giới thiệu Công ty TNHH Đào tạo và Giải pháp TN7",
        description: "Hồ sơ năng lực và định hướng kết nối doanh nghiệp Việt Nam – Canada.",
    },
    {
        src: "/slide-samples/startup-shrimp-farm.webp",
        pages: "/slide-pages/startup-shrimp-farm",
        pageCount: 43,
        alt: "Slide đề án đầu tư trang trại thực nghiệm nuôi tôm",
        category: "Khởi nghiệp",
        title: "Đề án trang trại nuôi tôm công nghệ cao",
        description: "Trình bày ý tưởng, mục tiêu và phương án phát triển mô hình nuôi tôm.",
    },
    {
        src: "/slide-samples/research-topic.webp",
        pages: "/slide-pages/research-topic",
        pageCount: 14,
        alt: "Slide nghiên cứu định hướng chọn ngành học",
        category: "Nghiên cứu",
        title: "Nghiên cứu định hướng chọn ngành học",
        description: "Bố cục học thuật, trực quan, phù hợp báo cáo và bảo vệ đề tài.",
    },
    {
        src: "/slide-samples/software-project.webp",
        pages: "/slide-pages/software-project",
        pageCount: 52,
        alt: "Slide quản lý dự án xây dựng cửa hàng thời trang",
        category: "Công nghệ",
        title: "Quản lý dự án xây dựng cửa hàng thời trang",
        description: "Mẫu thuyết trình dự án phần mềm từ kế hoạch đến nội dung triển khai.",
    },
    {
        src: "/slide-samples/bun-cha-hanoi.webp",
        pages: "/slide-pages/bun-cha-hanoi",
        pageCount: 7,
        alt: "Slide thuyết trình về bún chả Hà Nội",
        category: "Ẩm thực",
        title: "Khám phá ẩm thực Việt: Bún chả Hà Nội",
        description: "Kể câu chuyện món ăn và văn hóa ẩm thực qua hình ảnh sinh động.",
    },
];

export default function SlideSamples() {
    const carouselRef = useRef<HTMLDivElement>(null);
    const [selectedSample, setSelectedSample] = useState<(typeof samples)[number] | null>(null);

    useEffect(() => {
        if (!selectedSample) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setSelectedSample(null);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedSample]);

    const scrollCarousel = (direction: "left" | "right") => {
        const carousel = carouselRef.current;
        if (!carousel) return;

        const card = carousel.querySelector<HTMLElement>("[data-slide-card]");
        const distance = card ? card.offsetWidth + 28 : carousel.clientWidth;
        carousel.scrollBy({ left: direction === "left" ? -distance : distance, behavior: "smooth" });
    };

    return (
        <section className="overflow-hidden bg-white">
            <div className="mx-auto max-w-7xl px-4 py-20 md:px-8">
                <div className="mx-auto mb-12 max-w-2xl text-center">
                    <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-700">
                        <Sparkles size={15} aria-hidden="true" />
                        Góc trưng bày
                    </p>
                    <h2 className="text-3xl font-extrabold text-gray-900 md:text-4xl">
                        Một vài mẫu slide nổi bật
                    </h2>
                    <p className="mt-4 leading-relaxed text-gray-600">
                        Các slide được thiết kế và chỉnh sửa theo yêu cầu của khách hàng
                    </p>
                </div>

                <div
                    ref={carouselRef}
                    role="region"
                    className="flex snap-x snap-mandatory gap-7 overflow-x-auto scroll-smooth pb-5 [scrollbar-width:thin] [scrollbar-color:#fdba74_transparent]"
                    aria-label="Các mẫu slide, vuốt hoặc cuộn ngang để xem thêm"
                >
                    {samples.map(({ src, pages, pageCount, alt, category, title, description }) => (
                        <article key={src} data-slide-card className="w-[85%] shrink-0 snap-start sm:w-[70%] md:w-[calc((100%-1.75rem)/2)] xl:w-[calc((100%-3.5rem)/3)]">
                            <button
                                type="button"
                                onClick={() => setSelectedSample({ src, pages, pageCount, alt, category, title, description })}
                                aria-label={`Xem mẫu slide: ${title}`}
                                className="group w-full overflow-hidden rounded-3xl border border-gray-100 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-600"
                            >
                                <div className="relative aspect-video overflow-hidden bg-orange-50">
                                    <Image
                                        src={src}
                                        alt={alt}
                                        fill
                                        sizes="(max-width: 768px) 85vw, (max-width: 1280px) 50vw, 33vw"
                                        className="object-cover p-2 transition duration-500 group-hover:scale-105 md:p-3"
                                    />
                                    <span className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-bold text-orange-700 shadow-sm backdrop-blur">
                                        {category}
                                    </span>
                                </div>
                                <div className="flex min-h-36 items-start justify-between gap-4 p-6 md:p-7">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">{title}</h3>
                                        <p className="mt-2 leading-relaxed text-gray-600">{description}</p>
                                    </div>
                                    <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
                                        <ArrowUpRight size={20} aria-hidden="true" />
                                    </span>
                                </div>
                            </button>
                        </article>
                    ))}
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                    <p className="text-sm text-gray-500">Vuốt hoặc cuộn ngang để khám phá các mẫu slide</p>
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={() => scrollCarousel("left")}
                            aria-label="Xem mẫu slide trước"
                            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                        >
                            <ArrowLeft size={20} aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollCarousel("right")}
                            aria-label="Xem mẫu slide tiếp theo"
                            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                        >
                            <ArrowRight size={20} aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <div className="mt-10 text-center">
                    <a
                        href="#lien-he-bao-gia"
                        className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-6 py-3 font-semibold text-white shadow-lg shadow-orange-600/20 transition hover:-translate-y-0.5 hover:bg-orange-700"
                    >
                        Thiết kế mẫu riêng cho bạn
                        <ArrowUpRight size={18} aria-hidden="true" />
                    </a>
                </div>
            </div>

            {selectedSample && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-0 backdrop-blur-sm sm:p-6"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedSample(null);
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="slide-preview-title"
                        className="flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-none bg-white shadow-2xl sm:h-[90dvh] sm:max-h-[900px] sm:max-w-6xl sm:rounded-2xl"
                    >
                        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-3">
                            <div className="min-w-0">
                                <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
                                    {selectedSample.category}
                                </p>
                                <h3 id="slide-preview-title" className="line-clamp-2 text-sm font-bold text-gray-900 sm:text-base">
                                    {selectedSample.title}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSample(null)}
                                aria-label="Đóng phần xem slide"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                            >
                                <X size={22} aria-hidden="true" />
                            </button>
                        </div>
                        <PdfSlideViewer
                            key={selectedSample.pages}
                            pages={selectedSample.pages}
                            pageCount={selectedSample.pageCount}
                            title={selectedSample.title}
                        />
                    </div>
                </div>
            )}
        </section>
    );
}
