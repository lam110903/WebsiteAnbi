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
                const response = await fetch('/api/blogs?limit=6&displayInHardware=true');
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
        <section className="w-full bg-slate-50/50 py-16">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* Header Section */}
                <div className="flex flex-col sm:flex-row items-end justify-between mb-12 gap-4">
                    <div className="space-y-2">
                        <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                            TIN TỨC <span className="text-orange-500">CÔNG NGHỆ</span>
                        </h2>
                    </div>

                    <Link
                        href="/news"
                        className="group flex items-center gap-2 bg-white text-slate-900 px-5 py-2.5 rounded-full border border-slate-200 shadow-sm hover:border-orange-500 hover:text-orange-600 transition-all duration-300 font-medium"
                    >
                        Tất cả bài viết
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* Content Area */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-6">
                        {[...Array(6)].map((_, i) => <BlogSkeleton key={i} />)}
                    </div>
                ) : blogs.length === 0 ? (
                    <div className="bg-white rounded-3xl p-20 text-center border-2 border-dashed border-slate-200">
                        <p className="text-slate-400 font-medium">Hiện tại chưa có bài viết nào mới.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-6">
                        {blogs.map((blog) => (
                            <Link
                                key={blog._id}
                                href={`/news/${blog.slug || blog._id}`}
                                className="group flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-lg hover:border-orange-300 transition-all duration-300 p-0"
                            >
                                {/* Thumbnail Container */}
                                <div className="relative aspect-[4/3] rounded-lg overflow-hidden mb-3 shadow-sm">
                                    {blog.thumbnail ? (
                                        <Image
                                            src={blog.thumbnail}
                                            alt={blog.title}
                                            fill
                                            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-400">
                                            No Image
                                        </div>
                                    )}
                                </div>

                                {/* Card Body */}
                                <div className="flex flex-col flex-grow px-4 pb-4">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
                                            {typeof blog.category === 'string' ? blog.category : blog.category?.name || 'Tech'}
                                        </span>
                                        {blog.createdAt && (
                                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(blog.createdAt).toLocaleDateString('vi-VN')}
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="font-bold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-orange-500 transition-colors mb-2">
                                        {blog.title}
                                    </h3>

                                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                                        {blog.description}
                                    </p>

                                    <div className="flex items-center text-[11px] font-bold text-orange-500 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                                        ĐỌC TIẾP <ArrowRight className="ml-1 w-3 h-3" />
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