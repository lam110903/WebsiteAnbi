'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import { ArrowLeft, Tag, DollarSign, User, Play, Eye, ChevronDown, ChevronUp, Pencil, ChevronLeft, ChevronRight } from 'lucide-react';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';

declare global {
    interface Window {
        FB?: {
            XFBML?: {
                parse?: () => void;
            };
        };
        fbAsyncInit?: () => void;
        tiktok?: Record<string, unknown>;
    }
}

type ProductDetail = {
    _id: string;
    name: string;
    description?: string;
    images?: string[];
    sellingPrice?: number;
    price?: number;
    userId?: string;
    isActive?: boolean;
    category?: string;
    videoUrl?: string;
    views?: number;
};

export default function EditProductPage() {
    const params = useParams() as { id?: string };
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const id = params?.id || '';

    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandDescription, setExpandDescription] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [seller, setSeller] = useState<{ displayName?: string; photoURL?: string; uid?: string } | null>(null);
    const [sellerLoading, setSellerLoading] = useState(false);
    const [viewIncremented, setViewIncremented] = useState(false);

    // Fetch product on component mount or when id changes
    useEffect(() => {
        if (!id) return;

        setLoading(true);

        const fetchProduct = async () => {
            try {
                const res = await fetch(`/api/shopmmo/products/${id}`);
                const b = await res.json();
                setProduct(b.data || null);
                setCurrentImageIndex(0);

                // Fetch seller info
                if (b.data?.userId) {
                    setSellerLoading(true);
                    try {
                        const sellerRes = await fetch(`/api/users/${b.data.userId}`);
                        if (sellerRes.ok) {
                            const sellerData = await sellerRes.json();
                            if (sellerData?.data) {
                                setSeller({ ...sellerData.data, uid: b.data.userId });
                            } else {
                                setSeller({
                                    displayName: 'Người bán',
                                    photoURL: undefined,
                                    uid: b.data.userId,
                                });
                            }
                        } else {
                            setSeller({
                                displayName: 'Người bán',
                                photoURL: undefined,
                                uid: b.data.userId,
                            });
                        }
                    } catch (err) {
                        console.error('Failed to fetch seller info:', err);
                        setSeller({
                            displayName: 'Người bán',
                            photoURL: undefined,
                            uid: b.data.userId,
                        });
                    } finally {
                        setSellerLoading(false);
                    }
                }
            } catch (e) {
                setError(e instanceof Error ? e.message : String(e));
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    // Increment view count when product loads (only for non-owners, only once)
    useEffect(() => {
        // Reset when id changes
        setViewIncremented(false);
    }, [id]);

    useEffect(() => {
        // Guard conditions
        if (!product || viewIncremented || !user) return;

        // Skip if user is the owner
        if (user.uid === product.userId) {
            setViewIncremented(true);
            return;
        }

        // Increment view count
        const incrementView = async () => {
            try {
                const response = await fetch(`/api/shopmmo/products/${id}`, {
                    method: 'POST'
                });

                if (response.ok) {
                    const result = await response.json();
                    if (result.data) {
                        setProduct(result.data);
                    }
                }
            } catch (error) {
                console.error('Error incrementing view count:', error);
            } finally {
                setViewIncremented(true);
            }
        };

        incrementView();
    }, [product?._id, user?.uid, id, viewIncremented]);

    // Load SDK cho các video platform
    useEffect(() => {
        if (!product?.videoUrl) return;

        // Load TikTok embed script
        if (product.videoUrl.includes('tiktok.com')) {
            const script = document.createElement('script');
            script.src = 'https://www.tiktok.com/embed.js';
            script.async = true;
            document.body.appendChild(script);
            return () => {
                document.body.removeChild(script);
            };
        }

        // Load Instagram embed script
        if (product.videoUrl.includes('instagram.com')) {
            const script = document.createElement('script');
            script.src = 'https://www.instagram.com/embed.js';
            script.async = true;
            document.body.appendChild(script);
            return () => {
                document.body.removeChild(script);
            };
        }

        // Load Facebook SDK
        if (product.videoUrl.includes('facebook.com') || product.videoUrl.includes('fb.watch')) {
            window.fbAsyncInit = function () {
                window.FB?.XFBML?.parse?.();
            };
            if (!window.FB) {
                const script = document.createElement('script');
                script.src = 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v18.0';
                script.async = true;
                script.defer = true;
                script.crossOrigin = 'anonymous';
                document.body.appendChild(script);
                return () => {
                    if (document.body.contains(script)) {
                        document.body.removeChild(script);
                    }
                };
            }
        }
    }, [product?.videoUrl]);

    if (!id) return <div className="p-6">Không có sản phẩm</div>;

    const isOwner = !!(user?.uid && product?.userId && user.uid === product.userId);

    return (
        <>
            <NotifiMMO />
            <HeaderMMO />
            <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
                <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8">
                    <button
                        onClick={() => router.push('/ShopMMO')}
                        className="mb-6 inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium text-sm sm:text-base transition"
                    >
                        <ArrowLeft size={18} /> Quay về cửa hàng
                    </button>

                    {loading ? (
                        <div className="text-center py-12">Đang tải...</div>
                    ) : error ? (
                        <div className="text-center py-8 text-red-600">{error}</div>
                    ) : product ? (
                        <div className={`grid ${product.images && product.images.length > 0 ? 'grid-cols-1 md:grid-cols-3 lg:grid-cols-2' : 'grid-cols-1'} gap-4 sm:gap-6 md:gap-8`}>
                            {/* Hình ảnh */}
                            {product.images && product.images.length > 0 && (
                                <div className="space-y-3 sm:space-y-4">
                                    <div className="rounded-xl sm:rounded-2xl overflow-hidden bg-white shadow-md sm:shadow-lg border border-orange-100 relative">
                                        <div className="w-full aspect-square bg-white flex items-center justify-center">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={product.images[currentImageIndex]}
                                                alt={product.name}
                                                className="w-full h-full object-contain p-2 sm:p-3 md:p-4"
                                            />
                                        </div>

                                        {/* Nút điều hướng hình ảnh */}
                                        {product.images.length > 1 && (
                                            <>
                                                <button
                                                    onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? product.images!.length - 1 : prev - 1))}
                                                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                                                >
                                                    <ChevronLeft size={24} />
                                                </button>
                                                <button
                                                    onClick={() => setCurrentImageIndex((prev) => (prev === product.images!.length - 1 ? 0 : prev + 1))}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                                                >
                                                    <ChevronRight size={24} />
                                                </button>

                                                {/* Chỉ báo trang hiện tại */}
                                                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-xs font-medium">
                                                    {currentImageIndex + 1} / {product.images.length}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {product.images.length > 1 && (
                                        <div className="flex gap-2 overflow-x-auto pb-2">
                                            {product.images.map((src, i) => (
                                                <button
                                                    key={i}
                                                    onClick={() => setCurrentImageIndex(i)}
                                                    className={`shrink-0 h-16 sm:h-20 w-16 sm:w-20 rounded-lg overflow-hidden border-2 transition ${i === currentImageIndex
                                                        ? 'border-orange-500 ring-2 ring-orange-400'
                                                        : 'border-orange-200 hover:border-orange-500'
                                                        }`}
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img src={src} alt={`thumb-${i}`} className="w-full h-full object-cover" />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Thông tin sản phẩm */}
                            <div className="space-y-3 sm:space-y-4 md:col-span-2 lg:col-span-1">
                                {/* Header với edit button */}
                                <div className="flex items-start justify-between gap-3 sm:gap-4">
                                    <div className="flex-1">
                                        {/* Danh mục */}
                                        {product.category && (
                                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full mb-3 sm:mb-4">
                                                <Tag size={14} />
                                                {product.category.toUpperCase()}
                                            </div>
                                        )}
                                        {/* Tên sản phẩm */}
                                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 mb-2 break-words">
                                            {product.name}
                                        </h1>
                                    </div>

                                    {/* Edit button cho owner */}
                                    {isOwner && (
                                        <button
                                            onClick={() => router.push(`/forum/manage/product/${id}/edit`)}
                                            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm transition shrink-0"
                                        >
                                            <Pencil size={16} />
                                            <span className="hidden sm:inline">Chỉnh sửa</span>
                                        </button>
                                    )}
                                </div>

                                {/* Giá bán */}
                                <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-3 sm:p-4 border border-orange-200">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <DollarSign size={16} className="text-orange-600" />
                                            <span className="text-sm font-medium text-slate-700">Giá bán</span>
                                        </div>
                                        <p className="text-lg sm:text-xl font-bold text-orange-700">
                                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                                                product.sellingPrice ?? product.price ?? 0
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Thông tin người bán */}
                                {!isOwner && (
                                    <div className="bg-white rounded-lg sm:rounded-xl p-4 sm:p-5 border border-orange-100 shadow-sm">
                                        <div className="flex items-center gap-2 mb-3 sm:mb-4">
                                            <User size={18} className="text-orange-600" />
                                            <h3 className="font-semibold text-slate-900">Người bán</h3>
                                        </div>
                                        {sellerLoading ? (
                                            <div className="text-sm text-slate-500">Đang tải...</div>
                                        ) : seller?.displayName ? (
                                            <div className="space-y-3 sm:space-y-4">
                                                <div
                                                    onClick={() => seller.uid && router.push(`/forum/profile/${seller.uid}`)}
                                                    className="flex items-center gap-3 cursor-pointer hover:opacity-75 transition p-2 -mx-2 rounded"
                                                >
                                                    {seller.photoURL ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={seller.photoURL}
                                                            alt={seller.displayName}
                                                            className="w-14 h-14 rounded-full object-cover border-2 border-orange-200"
                                                        />
                                                    ) : (
                                                        <div className="w-14 h-14 rounded-full bg-orange-100 border-2 border-orange-200 flex items-center justify-center">
                                                            <User size={24} className="text-orange-600" />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{seller.displayName}</p>
                                                        <p className="text-xs text-slate-500">Xem trang cá nhân →</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-sm text-slate-500">Đang tải thông tin người bán...</div>
                                        )}
                                    </div>
                                )}

                                {/* Mô tả */}
                                {product.description && (
                                    <div className="bg-white rounded-lg sm:rounded-xl p-4 sm:p-5 border border-orange-100 shadow-sm">
                                        <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4">Mô tả</h2>
                                        <div
                                            className={`text-sm sm:text-base text-slate-700 leading-relaxed ${expandDescription ? '' : 'line-clamp-4'}`}
                                        >
                                            {product.description}
                                        </div>
                                        {product.description.length > 200 && (
                                            <button
                                                onClick={() => setExpandDescription(!expandDescription)}
                                                className="mt-3 sm:mt-4 inline-flex items-center gap-1.5 text-orange-600 hover:text-orange-700 font-medium text-sm transition"
                                            >
                                                {expandDescription ? (
                                                    <>
                                                        Thu gọn <ChevronUp size={16} />
                                                    </>
                                                ) : (
                                                    <>
                                                        Xem thêm <ChevronDown size={16} />
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Video */}
                                <div className="bg-white rounded-lg sm:rounded-xl p-4 sm:p-5 border border-orange-100 shadow-sm">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Play size={18} className="text-orange-600" />
                                        <h2 className="text-base sm:text-lg font-bold text-slate-900">Video</h2>
                                    </div>
                                    {product.videoUrl ? (
                                        <>
                                            {product.videoUrl.includes('tiktok.com') ||
                                                product.videoUrl.includes('vm.tiktok.com') ||
                                                product.videoUrl.includes('vt.tiktok.com') ? (
                                                <div className="rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center min-h-64 sm:min-h-80" suppressHydrationWarning>
                                                    {React.createElement('tiktok-embed', { href: product.videoUrl }, null) as React.ReactElement}
                                                </div>
                                            ) : product.videoUrl.includes('instagram.com') ? (
                                                <div className="rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center min-h-64 sm:min-h-80 p-2 sm:p-4">
                                                    <iframe
                                                        src={`https://www.instagram.com/p/${product.videoUrl.match(/\/p\/([A-Za-z0-9_-]+)/)?.[1]}/embed`}
                                                        width="100%"
                                                        height="400"
                                                        frameBorder="0"
                                                        scrolling="no"
                                                        allowTransparency
                                                        className="rounded-lg"
                                                    ></iframe>
                                                </div>
                                            ) : product.videoUrl.includes('facebook.com') || product.videoUrl.includes('fb.watch') ? (
                                                <div className="rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center min-h-64 sm:min-h-80">
                                                    <iframe
                                                        src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(product.videoUrl)}&show_text=false&appId=`}
                                                        width="100%"
                                                        height="400"
                                                        frameBorder="0"
                                                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                                        allowFullScreen
                                                        className="rounded-lg"
                                                    ></iframe>
                                                </div>
                                            ) : (
                                                <div className="rounded-lg overflow-hidden aspect-video bg-slate-900">
                                                    <iframe
                                                        className="w-full h-full"
                                                        src={product.videoUrl}
                                                        title="video"
                                                        frameBorder="0"
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                                                        allowFullScreen
                                                    />
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="rounded-lg bg-slate-50 p-6 sm:p-8 text-center">
                                            <Play size={40} className="mx-auto text-slate-300 mb-3" />
                                            <p className="text-slate-500 text-sm">Chưa có video</p>
                                        </div>
                                    )}
                                </div>

                                {/* Thông tin bán hàng */}
                                <div className="grid grid-cols-1 gap-3 sm:gap-4">
                                    <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg sm:rounded-xl p-4 border border-slate-200">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Eye size={18} className="text-slate-600" />
                                            <p className="text-sm text-slate-600 font-medium">Lượt xem</p>
                                        </div>
                                        <p className="font-bold text-slate-900 text-lg">{product.views ?? 0}</p>
                                    </div>
                                </div>

                                {/* Nút hành động */}
                                <button
                                    onClick={() => router.push('/ShopMMO')}
                                    className="w-full bg-gradient-to-r from-orange-400 to-orange-600 text-white font-semibold py-3 sm:py-4 rounded-lg sm:rounded-xl shadow-md hover:shadow-lg transition active:scale-95"
                                >
                                    ← Quay về cửa hàng
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8">Không tìm thấy sản phẩm</div>
                    )}
                </div>
            </div>
        </>
    );
}