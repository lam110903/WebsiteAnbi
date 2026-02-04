'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

interface Product {
    _id: string;
    name: string;
    slug?: string;
    image?: string;
    sellingPrice?: number;
    originalPrice?: number;
    stock?: number;
}

interface Video {
    _id: string;
    title: string;
    youtubeLink: string;
    channelName: string;
    channelUrl: string;
    productIds: string[];
    createdAt: string;
}

interface VideoWithProducts extends Video {
    products: Product[];
}

function ReviewPage() {
    const router = useRouter();
    const [videos, setVideos] = useState<VideoWithProducts[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchVideos = async () => {
            try {
                const res = await fetch('/api/admin/videos');
                const data = await res.json();
                if (data.success) {
                    // Fetch products for each video
                    const videosWithProducts = await Promise.all(
                        (data.data || []).map(async (video: Video) => {
                            try {
                                const productsRes = await fetch('/api/admin/products');
                                const productsData = await productsRes.json();
                                const allProducts = Array.isArray(productsData)
                                    ? productsData
                                    : productsData.products || productsData.data || [];

                                const products = allProducts.filter((p: Product) =>
                                    video.productIds.includes(p._id)
                                );

                                return {
                                    ...video,
                                    products,
                                } as VideoWithProducts;
                            } catch (error) {
                                console.error('Error fetching products:', error);
                                return {
                                    ...video,
                                    products: [],
                                } as VideoWithProducts;
                            }
                        })
                    );
                    setVideos(videosWithProducts);
                }
            } catch (error) {
                console.error('Error fetching videos:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchVideos();
    }, []);

    const extractYouTubeId = (link: string) => {
        const regex = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        const match = link.match(regex);
        return match ? match[1] : null;
    };

    const getYouTubeEmbedUrl = (link: string) => {
        const id = extractYouTubeId(link);
        return id ? `https://www.youtube.com/embed/${id}` : '';
    };

    return (
        <div className="w-full flex justify-center bg-gray-50">
            <div className="container max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
                <section className="py-6 sm:py-8 md:py-12 lg:py-16 bg-white rounded-lg sm:rounded-2xl w-full">

                    {/* Tiêu đề */}
                    <div className="mb-6 sm:mb-8 md:mb-10 pb-4 sm:pb-5 md:pb-6 border-b border-gray-200 px-3 sm:px-4 md:px-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">
                                Review Sản Phẩm
                            </h1>
                            <span className="hidden sm:block text-gray-300 text-2xl">|</span>
                            <Link href="/reviews" className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2 transition text-sm sm:text-base">
                                Xem YouTube
                                <svg className="w-4 sm:w-5 h-4 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </Link>
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading ? (
                        <div className="text-center py-12 sm:py-16 md:py-20 text-sm sm:text-base font-medium text-blue-600 px-3 sm:px-4">
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600 inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Đang tải review...
                        </div>
                    ) : videos.length === 0 ? (
                        <div className="text-center py-12 sm:py-16 md:py-20 text-sm sm:text-base text-gray-500 px-3 sm:px-4">
                            Chưa có review nào. Hãy quay lại sau!
                        </div>
                    ) : (
                        <div className="relative px-0 sm:px-0">
                            {/* Horizontal Scroll Container */}
                            <div className="flex overflow-x-auto gap-2 sm:gap-3 pb-4 scroll-smooth snap-x snap-mandatory" style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}>
                                {videos.map((video) => (
                                    <div
                                        key={video._id}
                                        className="flex-shrink-0 w-72 sm:w-80 md:w-60 bg-white rounded-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 group snap-center flex flex-col"
                                    >
                                        {/* Video Container - Vertical Format */}
                                        <div className="relative w-full bg-black aspect-[9/16] overflow-hidden">
                                            {getYouTubeEmbedUrl(video.youtubeLink) ? (
                                                <iframe
                                                    width="100%"
                                                    height="100%"
                                                    src={getYouTubeEmbedUrl(video.youtubeLink)}
                                                    frameBorder="0"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    allowFullScreen
                                                    className="w-full h-full"
                                                ></iframe>
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                                    Video không hợp lệ
                                                </div>
                                            )}
                                            {/* Top Right - Subscribe Button */}
                                            {video.channelUrl && (
                                                <a
                                                    href={video.channelUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold hover:bg-red-600 transition cursor-pointer z-10"
                                                >
                                                    Đăng ký
                                                </a>
                                            )}

                                            {/* Bottom - Title Overlay */}
                                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/80 via-black/40 to-transparent p-3">
                                                {/* <h3 className="text-white font-bold text-xs sm:text-sm line-clamp-3 leading-tight">
                                                    {video.title}
                                                </h3> */}
                                            </div>
                                        </div>

                                        {/* Products Section */}
                                        {video.products.length > 0 ? (
                                            <div className="p-2 sm:p-3 space-y-1 sm:space-y-1.5 flex-1 flex flex-col justify-between bg-white border-t border-gray-100">
                                                {video.products.slice(0, 2).map((product) => (
                                                    <div
                                                        key={product._id}
                                                        onClick={() => router.push(`/product/linh-kien/${product.slug || product._id}`)}
                                                        className="flex gap-2 items-start text-xs cursor-pointer hover:bg-blue-50 p-1.5 rounded transition-colors h-16 sm:h-20"
                                                    >
                                                        {product.image && (
                                                            <Image
                                                                src={product.image}
                                                                alt={product.name}
                                                                width={40}
                                                                height={40}
                                                                className="rounded object-cover flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12"
                                                            />
                                                        )}
                                                        <div className="flex-1 flex flex-col justify-start min-w-0">
                                                            <h4 className="text-xs sm:text-sm font-semibold text-gray-900 line-clamp-2 hover:text-blue-600 transition-colors">
                                                                {product.name}
                                                            </h4>
                                                            <div className="flex items-center gap-1 flex-wrap mt-1">
                                                                <span className="text-orange-600 font-bold text-xs">
                                                                    {(product.sellingPrice || 0).toLocaleString('vi-VN')}₫
                                                                </span>
                                                                {product.originalPrice && product.originalPrice > (product.sellingPrice || 0) && (
                                                                    <span className="text-gray-500 text-xs line-through">
                                                                        {product.originalPrice.toLocaleString('vi-VN')}₫
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {video.products.length > 2 && (
                                                    <div className="text-xs text-gray-500 text-center py-1">
                                                        +{video.products.length - 2} sản phẩm khác
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-center py-3 text-gray-500 text-xs">
                                                Không có sản phẩm
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

export default ReviewPage;