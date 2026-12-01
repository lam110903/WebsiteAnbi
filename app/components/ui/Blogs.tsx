"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link"; // Sử dụng Link từ next/link để tối ưu hóa điều hướng

interface Blog {
    _id: string;
    title: string;
    thumbnail: string;
    description: string;
    slug: string;
    createdAt: string;
    isFeatured: boolean;
}

// Hàm định dạng ngày tháng
const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

const Blogs = () => {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [isAutoScrollPaused, setIsAutoScrollPaused] = useState(false);

    // Touch scroll refs
    const scrollContainerRef = React.useRef<HTMLDivElement>(null);
    const touchStartX = React.useRef<number | null>(null);
    const touchScrollLeft = React.useRef<number>(0);
    const autoScrollTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
    const pauseTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

    // Touch event handlers
    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
        if (scrollContainerRef.current) {
            touchStartX.current = e.touches[0].clientX;
            touchScrollLeft.current = scrollContainerRef.current.scrollLeft;
        }
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        if (scrollContainerRef.current && touchStartX.current !== null) {
            const dx = touchStartX.current - e.touches[0].clientX;
            scrollContainerRef.current.scrollLeft = touchScrollLeft.current + dx;
        }
    };

    const handleTouchEnd = () => {
        touchStartX.current = null;
        pauseAutoScroll();
    };

    // Function to pause auto-scroll temporarily
    const pauseAutoScroll = () => {
        setIsAutoScrollPaused(true);
        if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
        pauseTimeoutRef.current = setTimeout(() => {
            setIsAutoScrollPaused(false);
        }, 3500); // Resume after 3.5 seconds
    };

    // Auto-scroll effect
    useEffect(() => {
        if (!scrollContainerRef.current || blogs.length === 0 || isAutoScrollPaused) {
            return;
        }

        const autoScroll = () => {
            if (scrollContainerRef.current) {
                const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
                const singleBlogWidth = 320 + 20; // Blog width + gap (approx)
                const totalSingleWidth = singleBlogWidth * blogs.length;

                // If reached the end of first loop, reset to start smoothly
                if (scrollLeft >= totalSingleWidth - clientWidth - 50) {
                    scrollContainerRef.current.scrollLeft = 0;
                } else {
                    scrollContainerRef.current.scrollBy({ left: 500, behavior: 'smooth' });
                }
            }
        };

        autoScrollTimeoutRef.current = setInterval(autoScroll, 2500); // Auto-scroll every 2.5 seconds

        return () => {
            if (autoScrollTimeoutRef.current) clearInterval(autoScrollTimeoutRef.current);
        };
    }, [blogs, isAutoScrollPaused]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (autoScrollTimeoutRef.current) clearInterval(autoScrollTimeoutRef.current);
            if (pauseTimeoutRef.current) clearTimeout(pauseTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        const fetchFeaturedBlogs = async () => {
            setLoading(true);
            setError(false);

            // Try to load cached featured blogs from localStorage for instant render
            try {
                const cached = typeof window !== 'undefined' ? localStorage.getItem('featuredBlogs_v1') : null;
                if (cached) {
                    const parsed = JSON.parse(cached) as { ts: number; data: Blog[] };
                    // Use cache if it's not older than 1 hour
                    if (parsed && parsed.ts && Date.now() - parsed.ts < 1000 * 60 * 60 && Array.isArray(parsed.data) && parsed.data.length > 0) {
                        setBlogs(parsed.data.slice(0, 6));
                        setLoading(false);
                    }
                }
            } catch (err) {
                // ignore cache errors
            }

            try {
                const res = await fetch('/api/blogs?isPublished=true&limit=6');

                if (!res.ok) {
                    const errorData = await res.json().catch(() => ({}));
                    throw new Error(`HTTP Error: ${res.status} - ${errorData.error || 'Unknown error'}`);
                }

                const data = await res.json();

                if (data.success && Array.isArray(data.data) && data.data.length > 0) {
                    const featuredBlogs = (data.data as Blog[])
                        .filter((b) => b.isFeatured === true)
                        .slice(0, 6);

                    const final = featuredBlogs.length === 0 ? data.data.slice(0, 6) : featuredBlogs;
                    setBlogs(final);

                    // Update cache
                    try {
                        if (typeof window !== 'undefined') {
                            localStorage.setItem('featuredBlogs_v1', JSON.stringify({ ts: Date.now(), data: final }));
                        }
                    } catch (err) {
                        // ignore localStorage write errors
                    }
                } else {
                    setBlogs([]);
                }
            } catch (e) {
                const errorMessage = e instanceof Error ? e.message : String(e);
                console.error('Lỗi khi tải bài viết nổi bật:', errorMessage);
                setError(true);
                setBlogs([]);
            } finally {
                setLoading(false);
            }
        };
        fetchFeaturedBlogs();
    }, []);

    return (
        // Thêm màu nền nhạt (bg-gray-50) để làm nổi bật nội dung hơn, thêm lớp max-w-7xl để container rộng hơn
        <div className="w-full flex justify-center">
            <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <section className="py-10 md:py-16 lg:py-20 bg-gray-50 rounded-2xl shadow-sm w-full">

                    {/* Phần Tiêu đề */}
                    <div className="text-center mb-10 md:mb-16">
                        {/* Sử dụng màu xanh sâu (blue-800) và font nặng hơn (extrabold) */}
                        <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 leading-tight">
                            BÀI VIẾT NỔI BẬT
                        </h3>
                        {/* Màu xám tối hơn để dễ đọc, max-w-2xl để căn giữa đoạn mô tả */}
                        <p className="mt-2 text-base text-gray-600 max-w-2xl mx-auto">
                            Cập nhật liên tục các thông tin, kiến thức và xu hướng mới nhất về Phát triển Phần Mềm và Công nghệ.
                        </p>
                    </div>

                    {/* Hiển thị Trạng thái */}
                    {loading ? (
                        <div className="text-center py-20 text-xl font-medium text-blue-600">
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600 inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Đang tải bài viết...
                        </div>
                    ) : error ? (
                        <div className="text-center py-20 text-xl text-red-500 bg-red-50 border border-red-200 rounded-lg p-6">
                            ❌ Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại sau.
                        </div>
                    ) : blogs.length === 0 ? (
                        <div className="text-center py-20 text-xl text-gray-500 bg-white border border-gray-200 rounded-lg p-6">
                            📝 Chưa có bài viết nổi bật nào được đăng.
                        </div>
                    ) : (
                        // Slider ngang với hỗ trợ vuốt/swipe
                        <div className="relative group">
                            {/* Nút di chuyển trái */}
                            <button
                                type="button"
                                aria-label="Cuộn trái"
                                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-blue-600 hover:text-white text-blue-600 shadow-lg rounded-full p-2 transition-all duration-200 border border-blue-100 opacity-0 group-hover:opacity-100"
                                onClick={() => {
                                    pauseAutoScroll();
                                    if (scrollContainerRef.current) {
                                        scrollContainerRef.current.scrollBy({ left: -400, behavior: 'smooth' });
                                    }
                                }}
                            >
                                <svg className="w-6 h-6 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path>
                                </svg>
                            </button>

                            <div
                                ref={scrollContainerRef}
                                className="flex gap-5 md:gap-6 overflow-x-auto scrollbar-hide px-2"
                                style={{
                                    scrollBehavior: 'smooth',
                                    WebkitOverflowScrolling: 'touch',
                                    scrollSnapType: 'x mandatory',
                                    scrollPaddingLeft: 16,
                                    scrollPaddingRight: 16,
                                    overscrollBehaviorX: 'contain',
                                }}
                                onTouchStart={handleTouchStart}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                                onClick={() => pauseAutoScroll()}
                            >
                                {[...blogs, ...blogs].map((blog, idx) => (
                                    <Link
                                        key={idx}
                                        href={`/news/${blog.slug}`}
                                        prefetch={false}
                                        className="min-w-[320px] max-w-[400px] w-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group border border-gray-100 transform hover:-translate-y-1 flex-shrink-0 snap-center"
                                        style={{ scrollSnapAlign: 'start' }}
                                    >
                                        <div className="relative w-full h-40 md:h-48">
                                            <Image
                                                src={blog.thumbnail || '/logo2.webp'}
                                                alt={blog.title}
                                                fill
                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                priority={idx === 0}
                                            />
                                            <span className="absolute top-3 right-3 bg-orange-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                                                Nổi bật
                                            </span>
                                        </div>
                                        <div className="p-3 md:p-4">
                                            <h3 className="font-bold text-base md:text-lg text-gray-900 group-hover:text-orange-600 line-clamp-2 transition-colors duration-300">
                                                {blog.title}
                                            </h3>
                                            <p className="text-gray-500 text-sm mt-2 line-clamp-3">
                                                {blog.description}
                                            </p>
                                            <div className="flex items-center mt-3 pt-3 border-t border-gray-100">
                                                <span className="text-xs text-gray-400 font-medium flex items-center">
                                                    <svg className="w-3.5 h-3.5 mr-2 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                                    {formatDate(blog.createdAt)}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            {/* Nút di chuyển phải */}
                            <button
                                type="button"
                                aria-label="Cuộn phải"
                                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-blue-600 hover:text-white text-blue-600 shadow-lg rounded-full p-2 transition-all duration-200 border border-blue-100 opacity-0 group-hover:opacity-100"
                                onClick={() => {
                                    pauseAutoScroll();
                                    if (scrollContainerRef.current) {
                                        scrollContainerRef.current.scrollBy({ left: 400, behavior: 'smooth' });
                                    }
                                }}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path>
                                </svg>
                            </button>

                            <style jsx>{`
                                .scrollbar-hide {
                                    -ms-overflow-style: none;
                                    scrollbar-width: none;
                                }
                                .scrollbar-hide::-webkit-scrollbar {
                                    display: none;
                                }
                            `}</style>
                        </div>
                    )}

                    {/* Thêm nút CTA (nếu cần) */}
                    {blogs.length > 0 && (
                        <div className="text-center mt-8 md:mt-10">
                            <Link
                                href="/news"
                                className="inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-full shadow-sm text-white bg-orange-600 hover:bg-orange-700 transition duration-300 transform hover:scale-105"
                            >
                                Xem Tất Cả Bài Viết
                                <svg className="ml-2 -mr-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
                            </Link>
                        </div>
                    )}

                </section>
            </div>
        </div>
    );
};

export default Blogs;