'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Calendar, ChevronRight } from 'lucide-react';

interface IBlog {
    _id: string;
    title: string;
    slug: string;
    thumbnail: string;
    description?: string;
    category?: string | { _id: string; name: string; slug: string };
    createdAt?: string;
}

const BlogSkeleton = () => (
    <div className="animate-pulse flex flex-col gap-3">
        <div className="bg-gray-200 rounded-2xl w-full aspect-video"></div>
        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
        <div className="h-6 bg-gray-200 rounded w-full"></div>
        <div className="h-4 bg-gray-200 rounded w-2/3"></div>
    </div>
);

function BlogTech() {
    const [blogs, setBlogs] = useState<IBlog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchBlogs = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/blogs?page=1&limit=6&displayInHardware=true');
                const data = await response.json();

                let blogsData: IBlog[] = [];
                if (Array.isArray(data)) blogsData = data;
                else if (data?.data && Array.isArray(data.data)) blogsData = data.data;

                setBlogs(blogsData.slice(0, 6));
            } catch (error) {
                console.error('Error fetching blogs:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchBlogs();
    }, []);

    return (
        <section className="w-full bg-slate-50/50 py-8 sm:py-12 lg:py-16">
            <div className="max-w-screen-2xl mx-auto px-3 xs:px-4 sm:px-6 lg:px-8">

                {/* Header Section */}
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 sm:mb-10 lg:mb-12 gap-4">
                    <div className="space-y-1 sm:space-y-2 flex-1">
                        <h2 className="text-xl xs:text-2xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                            Tin tức <span className="text-orange-500">công nghệ</span>
                        </h2>
                    </div>

                    <Link
                        href="/news"
                        className="group flex items-center gap-2 bg-white text-slate-900 px-3 xs:px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-slate-200 shadow-sm hover:border-orange-500 hover:text-orange-600 transition-all duration-300 font-medium text-xs sm:text-sm whitespace-nowrap"
                    >
                        Tất cả bài viết
                        <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* Content Area */}
                {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 lg:gap-6">
                        {[...Array(6)].map((_, i) => <BlogSkeleton key={i} />)}
                    </div>
                ) : blogs.length === 0 ? (
                    <div className="bg-white rounded-2xl sm:rounded-3xl p-8 sm:p-12 md:p-16 lg:p-20 text-center border-2 border-dashed border-slate-200">
                        <p className="text-slate-400 font-medium text-sm sm:text-base">Hiện tại chưa có bài viết nào mới.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 lg:gap-6">
                        {blogs.map((blog) => (
                            <Link
                                key={blog._id}
                                href={`/news/${blog.slug || blog._id}`}
                                prefetch={false}
                                className="group flex flex-col bg-white border border-gray-200 rounded-lg sm:rounded-xl overflow-hidden shadow-sm hover:shadow-md lg:hover:shadow-lg hover:border-orange-300 transition-all duration-300 h-full"
                            >
                                {/* Thumbnail Container */}
                                <div className="relative aspect-video sm:aspect-[4/3] overflow-hidden shadow-sm flex-shrink-0">
                                    {blog.thumbnail ? (
                                        <Image
                                            src={blog.thumbnail}
                                            alt={blog.title}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-400 text-xs sm:text-sm">
                                            No Image
                                        </div>
                                    )}
                                </div>

                                {/* Card Body */}
                                <div className="flex flex-col flex-grow px-3 sm:px-4 py-3 sm:py-4">
                                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-2">
                                        <span className="text-[9px] xs:text-[10px] font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2 py-0.5 rounded flex-shrink-0">
                                            {typeof blog.category === 'string' ? blog.category : blog.category?.name || 'Tech'}
                                        </span>
                                        {blog.createdAt && (
                                            <span className="text-[9px] xs:text-[10px] text-slate-400 flex items-center gap-1 flex-shrink-0">
                                                <Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                                <span className="hidden xs:inline">{new Date(blog.createdAt).toLocaleDateString('vi-VN')}</span>
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-orange-500 transition-colors mb-2">
                                        {blog.title}
                                    </h3>
                                    <p className="text-sm xs:text-sm text-slate-500 line-clamp-2 leading-relaxed mb-2 flex-grow">
                                        {blog.description}
                                    </p>

                                    <div className="flex items-center text-[10px] xs:text-[11px] font-bold text-orange-500 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                                        ĐỌC TIẾP <ArrowRight className="ml-1 w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default BlogTech;