'use client';
import React, { useState, useEffect, useCallback, useRef } from "react";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import Link from "next/link";
import Image from "next/image";
import { Loader2, Calendar, Eye, ChevronRight, ChevronLeft, Tag, Folder, ArrowRight } from "lucide-react";

interface BlogCategory {
    _id: string;
    name: string;
    slug: string;
    description?: string;
}

interface Blog {
    _id: string;
    title: string;
    slug: string;
    thumbnail: string;
    description: string;
    category: BlogCategory;
    views: number;
    createdAt: string;
    tags: string[];
}

function NewPage() {
    const [categories, setCategories] = useState<BlogCategory[]>([]);
    const [blogsByCategory, setBlogsByCategory] = useState<{ [key: string]: Blog[] }>({});
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [loadingBlogs, setLoadingBlogs] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const filterScrollRef = useRef<HTMLDivElement>(null);
    const [touchStart, setTouchStart] = useState(0);
    // Removed unused touchEnd

    // Fetch categories
    const fetchCategories = useCallback(async (): Promise<BlogCategory[] | null> => {
        try {
            const response = await fetch('/api/blog-categories');
            const data = await response.json();
            if (data.success && Array.isArray(data.data)) {
                const cats = data.data.filter((cat: BlogCategory) => cat);
                setCategories(cats);
                return cats;
            }
            return null;
        } catch (error) {
            console.error('Error fetching categories:', error);
            return null;
        }
    }, []);

    // Fetch blogs
    const fetchBlogs = useCallback(async (): Promise<{ [key: string]: Blog[] } | null> => {
        try {
            const searchParams = new URLSearchParams({
                page: String(currentPage),
                limit: '20',
                isPublished: 'true',
            });
            if (selectedCategory !== 'all') searchParams.set('category', selectedCategory);
            const response = await fetch(`/api/blogs?${searchParams}`);
            const data = await response.json();
            if (data.success && Array.isArray(data.data)) {
                setTotalPages(data.pagination?.totalPages || 1);
                // Group blogs by category
                const grouped: { [key: string]: Blog[] } = {};
                data.data.forEach((blog: Blog) => {
                    const catId = typeof blog.category === 'object' ? blog.category._id : blog.category;
                    if (!grouped[catId]) {
                        grouped[catId] = [];
                    }
                    grouped[catId].push(blog);
                });
                setBlogsByCategory(grouped);
                return grouped;
            }
            return null;
        } catch (error) {
            console.error('Error fetching blogs:', error);
            return null;
        }
    }, [currentPage, selectedCategory]);

    useEffect(() => {
        // Try to read cache first for instant render
        // Removed unused cacheCategories, cacheBlogs
        try {
            if (typeof window !== 'undefined') {
                const cached = localStorage.getItem('news_page_v1');
                if (cached) {
                    const parsed = JSON.parse(cached) as { ts: number; categories?: BlogCategory[]; blogsByCategory?: { [key: string]: Blog[] } };
                    if (parsed && parsed.ts && Date.now() - parsed.ts < 1000 * 60 * 60) {
                        if (parsed.categories) {
                            setCategories(parsed.categories);
                            setLoadingCategories(false);
                        }
                        if (parsed.blogsByCategory) {
                            setBlogsByCategory(parsed.blogsByCategory);
                            setLoadingBlogs(false);
                        }
                    }
                }
            }
        } catch { }

        // Fetch categories
        fetchCategories().then((cats) => {
            if (cats) setCategories(cats);
            setLoadingCategories(false);
            // Update cache
            try {
                if (typeof window !== 'undefined') {
                    const cached = localStorage.getItem('news_page_v1');
                    let parsed: Record<string, unknown> = {};
                    if (cached) parsed = JSON.parse(cached);
                    parsed.ts = Date.now();
                    parsed.categories = cats || undefined;
                    localStorage.setItem('news_page_v1', JSON.stringify(parsed));
                }
            } catch { }
        });
    }, [fetchCategories]);

    useEffect(() => {
        setLoadingBlogs(true);
        fetchBlogs().then((blogs) => {
            if (blogs) setBlogsByCategory(blogs);
            setLoadingBlogs(false);
            // Update cache
            try {
                if (typeof window !== 'undefined') {
                    const cached = localStorage.getItem('news_page_v1');
                    let parsed: Record<string, unknown> = {};
                    if (cached) parsed = JSON.parse(cached);
                    parsed.ts = Date.now();
                    parsed.blogsByCategory = blogs || undefined;
                    localStorage.setItem('news_page_v1', JSON.stringify(parsed));
                }
            } catch { }
        });
    }, [fetchBlogs]);

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    // Get all blogs
    const getAllBlogs = () => {
        return Object.values(blogsByCategory).flat().sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    };

    // Get displayed blogs
    const getDisplayedBlogs = () => {
        if (selectedCategory === "all") {
            return getAllBlogs();
        }
        return blogsByCategory[selectedCategory] || [];
    };

    // Scroll filter categories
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

    // Handle swipe on touch
    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        const endX = e.changedTouches[0].clientX;
        if (touchStart - endX > 50) {
            scrollFilterToDirection('right');
        } else if (endX - touchStart > 50) {
            scrollFilterToDirection('left');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
            <Header />

            {/* Hero Section */}
            <div
                className="
    relative w-full
    h-[180px] md:h-[160px] lg:h-[160px]
    flex items-center justify-center
    bg-[url('https://images.unsplash.com/photo-1504711434969-e33886168f5c')]
    bg-cover bg-center
  "
            >
                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-cyan-900/60 to-slate-900/90" />

                {/* Content */}
                <div className="relative z-10 text-center px-6">
                    <p className="text-orange-300 text-xs md:text-sm font-semibold tracking-[5px] uppercase mb-3">
                        Anbi Company
                    </p>

                    <h1 className="
      text-3xl md:text-5xl lg:text-6xl
      font-extrabold text-white
      drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)]
    ">
                        Tin Tức & Cập Nhật
                    </h1>

                    <div className="mt-4 mx-auto w-24 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full" />
                </div>
                {totalPages > 1 && (
                    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Phân trang bài viết">
                        <button
                            type="button"
                            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                            disabled={currentPage === 1}
                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Trang trước
                        </button>
                        <span className="text-sm text-gray-600">Trang {currentPage}/{totalPages}</span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                            disabled={currentPage === totalPages}
                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Trang sau
                        </button>
                    </nav>
                )}
            </div>


            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 py-12">
                {(loadingCategories || loadingBlogs) && categories.length === 0 && Object.keys(blogsByCategory).length === 0 ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
                    </div>
                ) : (
                    <>
                        {/* Category Filter Tabs */}
                        <div className="mb-10">
                            <div className="relative group">
                                {/* Left Arrow */}
                                <button
                                    onClick={() => scrollFilterToDirection('left')}
                                    className="absolute left-0 top-1/2 -translate-y-1/2 z-20 flex bg-white/30 backdrop-blur-sm rounded-full p-1.5 md:p-2 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                                >
                                    <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 text-gray-700" />
                                </button>

                                <div
                                    ref={filterScrollRef}
                                    onTouchStart={handleTouchStart}
                                    onTouchEnd={handleTouchEnd}
                                    className="flex gap-2 md:gap-3 overflow-x-auto pb-2 md:pb-0 scrollbar-hide px-10 sm:px-12 md:px-0 scroll-smooth"
                                >
                                    <button
                                        onClick={() => { setSelectedCategory("all"); setCurrentPage(1); }}
                                        className={`flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base font-medium transition-all duration-300 flex-shrink-0 ${selectedCategory === "all"
                                            ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
                                            : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                                            }`}
                                    >
                                        <Folder className="w-4 h-4" />
                                        Tất cả ({getAllBlogs().length})
                                    </button>
                                    {categories.map((category) => (
                                        <button
                                            key={category._id}
                                            onClick={() => { setSelectedCategory(category._id); setCurrentPage(1); }}
                                            className={`flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base font-medium transition-all duration-300 flex-shrink-0 whitespace-nowrap ${selectedCategory === category._id
                                                ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/30"
                                                : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                                                }`}
                                        >
                                            <Tag className="w-4 h-4" />
                                            {category.name} ({blogsByCategory[category._id]?.length || 0})
                                        </button>
                                    ))}
                                </div>

                                {/* Right Arrow */}
                                <button
                                    onClick={() => scrollFilterToDirection('right')}
                                    className="absolute right-0 top-1/2 -translate-y-1/2 z-20 flex bg-white/30 backdrop-blur-sm rounded-full p-1.5 md:p-2 shadow-lg hover:bg-white/50 transition-all items-center justify-center"
                                >
                                    <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-700" />
                                </button>
                            </div>
                        </div>

                        {/* Display Mode: Show by category or filtered */}
                        {selectedCategory === "all" ? (
                            // Show blogs grouped by category
                            <div className="space-y-16">
                                {categories.map((category) => {
                                    const categoryBlogs = blogsByCategory[category._id] || [];
                                    if (categoryBlogs.length === 0) return null;

                                    return (
                                        <section key={category._id} className="animate-fade-in">
                                            {/* Category Header */}
                                            <div className="flex items-center justify-between mb-8">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-1.5 h-10 bg-gradient-to-b from-cyan-500 to-blue-500 rounded-full"></div>
                                                    <div>
                                                        <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
                                                            {category.name}
                                                        </h2>
                                                        {category.description && (
                                                            <p className="text-gray-500 text-sm mt-1">{category.description}</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => { setSelectedCategory(category._id); setCurrentPage(1); }}
                                                    className="flex items-center gap-1 text-cyan-600 hover:text-cyan-700 font-medium text-sm transition-colors"
                                                >
                                                    Xem tất cả
                                                    <ChevronRight className="w-4 h-4" />
                                                </button>
                                            </div>

                                            {/* Blog Grid */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                                                {categoryBlogs.slice(0, 4).map((blog) => (
                                                    <Link
                                                        key={blog._id}
                                                        href={`/news/${blog.slug}`}
                                                        prefetch={false}
                                                        className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-500 border border-gray-100"
                                                    >
                                                        <div className="relative overflow-hidden h-36">
                                                            <Image
                                                                src={blog.thumbnail || '/logo2.webp'}
                                                                alt={blog.title}
                                                                fill
                                                                className="object-cover group-hover:scale-110 transition-transform duration-700"
                                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                                                quality={60}
                                                                placeholder="empty"
                                                            />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                                            <div className="absolute top-2 left-2">
                                                                <span className="px-2 py-0.5 bg-white/90 backdrop-blur-sm text-cyan-600 rounded-full text-[10px] font-semibold">
                                                                    {category.name}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="p-4">
                                                            <h3 className="font-bold text-gray-800 group-hover:text-cyan-600 transition-colors line-clamp-2 mb-2 text-base">
                                                                {blog.title}
                                                            </h3>
                                                            <p className="text-gray-500 line-clamp-2 mb-3 text-sm">
                                                                {blog.description}
                                                            </p>
                                                            <div className="flex items-center justify-between text-[10px] text-gray-400">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="flex items-center gap-1">
                                                                        <Calendar className="w-3 h-3" />
                                                                        {formatDate(blog.createdAt)}
                                                                    </span>
                                                                    <span className="flex items-center gap-1">
                                                                        <Eye className="w-3 h-3" />
                                                                        {blog.views}
                                                                    </span>
                                                                </div>
                                                                <span className="flex items-center gap-1 text-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    Đọc tiếp <ArrowRight className="w-3.5 h-3.5" />
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </Link>
                                                ))}
                                            </div>
                                        </section>
                                    );
                                })}

                                {/* Empty state */}
                                {categories.every(cat => !blogsByCategory[cat._id]?.length) && (
                                    <div className="text-center py-20">
                                        <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                                            <Folder className="w-10 h-10 text-gray-400" />
                                        </div>
                                        <h3 className="text-xl font-semibold text-gray-800 mb-2">Đang tải bài viết...</h3>
                                        <p className="text-gray-500">Các bài viết sẽ được cập nhật sớm</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            // Show filtered blogs
                            <div>
                                {/* Selected Category Header */}
                                {categories.find(c => c._id === selectedCategory) && (
                                    <div className="flex items-center gap-3 mb-8">
                                        <div className="w-1.5 h-10 bg-gradient-to-b from-cyan-500 to-blue-500 rounded-full"></div>
                                        <div>
                                            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
                                                {categories.find(c => c._id === selectedCategory)?.name}
                                            </h2>
                                            <p className="text-gray-500 text-sm mt-1">
                                                {getDisplayedBlogs().length} bài viết
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Blog Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                                    {getDisplayedBlogs().map((blog) => (
                                        <Link
                                            key={blog._id}
                                            href={`/news/${blog.slug}`}
                                            prefetch={false}
                                            className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-500 border border-gray-100"
                                        >
                                            <div className="relative h-36 overflow-hidden">
                                                <Image
                                                    src={blog.thumbnail || '/logo2.webp'}
                                                    alt={blog.title}
                                                    fill
                                                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                                                    quality={60}
                                                    placeholder="empty"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                                {blog.category && typeof blog.category === 'object' && (
                                                    <div className="absolute top-2 left-2">
                                                        <span className="px-2 py-0.5 bg-white/90 backdrop-blur-sm text-cyan-600 rounded-full text-[10px] font-semibold">
                                                            {blog.category.name}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-4">
                                                <h3 className="font-bold text-gray-800 group-hover:text-cyan-600 transition-colors line-clamp-2 mb-2 text-base">
                                                    {blog.title}
                                                </h3>
                                                <p className="text-gray-500 text-sm line-clamp-2 mb-3">
                                                    {blog.description}
                                                </p>
                                                <div className="flex items-center justify-between text-[10px] text-gray-400">
                                                    <div className="flex items-center gap-2">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-3 h-3" />
                                                            {formatDate(blog.createdAt)}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Eye className="w-3 h-3" />
                                                            {blog.views}
                                                        </span>
                                                    </div>
                                                    <span className="flex items-center gap-1 text-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        Đọc tiếp <ArrowRight className="w-3 h-3" />
                                                    </span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>

                                {/* Empty state */}
                                {getDisplayedBlogs().length === 0 && (
                                    <div className="text-center py-20">
                                        <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                                            <Folder className="w-10 h-10 text-gray-400" />
                                        </div>
                                        <h3 className="text-xl font-semibold text-gray-800 mb-2">Chưa có bài viết nào</h3>
                                        <p className="text-gray-500">Danh mục này chưa có bài viết</p>
                                    </div>
                                )}
                                {totalPages > 1 && (
                                    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Phân trang bài viết">
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                                            disabled={currentPage === 1}
                                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Trang trước
                                        </button>
                                        <span className="text-sm text-gray-600">Trang {currentPage}/{totalPages}</span>
                                        <button
                                            type="button"
                                            onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                                            disabled={currentPage === totalPages}
                                            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            Trang sau
                                        </button>
                                    </nav>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            <Footer />
        </div>
    );
}
export default NewPage;