'use client';
import React, { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Heart, Loader, ShoppingCart, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface IProduct {
    _id: string;
    name: string;
    image: string;
    originalPrice: number;
    sellingPrice: number;
    rating: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
    stock: number;
}

function Outstanding() {
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const [products, setProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingToCart, setAddingToCart] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);
    const router = useRouter();

    useEffect(() => {
        fetchFeaturedProducts();
    }, []);

    // Auto scroll effect
    useEffect(() => {
        if (!scrollRef.current || products.length === 0) return;

        const autoScrollInterval = setInterval(() => {
            if (!scrollRef.current) return;

            const container = scrollRef.current;
            const cardWidth = container.querySelector('div')?.offsetWidth || 0;
            const gap = 16; // gap-4 = 16px
            const scrollAmount = cardWidth + gap;

            // Check if we've reached the end
            if (container.scrollLeft + container.clientWidth >= container.scrollWidth - 10) {
                // Reset to beginning
                container.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
                // Scroll one product to the left
                container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            }
        }, 3000); // Scroll every 3 seconds

        return () => clearInterval(autoScrollInterval);
    }, [products]);

    const fetchFeaturedProducts = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/admin/products');
            const data = await res.json();
            const allProducts = Array.isArray(data) ? data : data.data || [];
            const featured = allProducts.filter((p: IProduct) => p.isFeatured).slice(0, 15);
            setProducts(featured);
        } catch (error) {
            console.error('Error fetching featured products:', error);
        } finally {
            setLoading(false);
        }
    };

    const scroll = (direction: 'left' | 'right') => {
        const el = scrollRef.current;
        if (!el) return;
        const { scrollLeft, clientWidth } = el;
        const scrollTo = direction === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth;
        el.scrollTo({ left: scrollTo, behavior: 'smooth' });
    };

    const handleAddToCart = async (product: IProduct) => {
        setAddingToCart(product._id);
        try {
            // Giả lập thêm vào giỏ hàng
            await new Promise(resolve => setTimeout(resolve, 500));
            alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
            // TODO: Thêm logic thực tế để thêm vào giỏ hàng
        } catch (error) {
            console.error('Error adding to cart:', error);
            alert('Có lỗi xảy ra!');
        } finally {
            setAddingToCart(null);
        }
    };

    const handleToggleFavorite = (productId: string) => {
        alert('Đã thêm vào yêu thích!');
        // TODO: Thêm logic yêu thích
    };

    // Drag to scroll functionality
    const handleMouseDown = (e: React.MouseEvent) => {
        if (!scrollRef.current) return;
        setIsDragging(true);
        setStartX(e.pageX - scrollRef.current.offsetLeft);
        setScrollLeft(scrollRef.current.scrollLeft);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging || !scrollRef.current) return;
        e.preventDefault();
        const x = e.pageX - scrollRef.current.offsetLeft;
        const walk = (x - startX) * 2; // Multiply by 2 for faster scrolling
        scrollRef.current.scrollLeft = scrollLeft - walk;
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
    };

    const createSlug = (name: string) => {
        return name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-');
    };

    const handleProductClick = (product: IProduct) => {
        if (!isDragging) {
            const slug = createSlug(product.name);
            router.push(`/product/linh-kien/${slug}`);
        }
    };

    if (loading) {
        return (
            <section className="max-w-screen-2xl mx-auto px-4 py-8">
                <div className="relative rounded-3xl bg-[#f85151] p-6 shadow-xl h-80 flex items-center justify-center">
                    <Loader className="w-10 h-10 text-white animate-spin" />
                </div>
            </section>
        );
    }

    if (products.length === 0) {
        return (
            <section className="max-w-screen-2xl mx-auto px-4 py-8">
                <div className="relative rounded-3xl bg-[#f85151] p-6 shadow-xl h-80 flex items-center justify-center">
                    <p className="text-white text-xl font-bold">Không có sản phẩm nổi bật</p>
                </div>
            </section>
        );
    }

    return (
        <section className="max-w-screen-2xl mx-auto px-2 sm:px-4 py-4 sm:py-8">
            <div className="relative rounded-2xl sm:rounded-3xl bg-[#f85151] p-4 sm:p-6 shadow-xl">
                {/* Header Title */}
                <div className="flex items-center justify-center mb-4 sm:mb-6">
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white flex items-center gap-2 italic uppercase tracking-wider">
                        <span className="bg-white text-[#f85151] rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center not-italic text-base sm:text-xl">🔥</span>
                        Sản phẩm <span className="text-yellow-300">nổi bật</span>
                    </h3>
                </div>

                {/* Navigation Buttons (Tràn viền 2 bên) */}
                <button
                    onClick={() => scroll('left')}
                    className="hidden sm:flex absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-100 transition-colors"
                >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                </button>
                <button
                    onClick={() => scroll('right')}
                    className="hidden sm:flex absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-gray-100 transition-colors"
                >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                </button>

                {/* Product List Container */}
                <div
                    ref={scrollRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseLeave}
                    className={`flex gap-2 sm:gap-3 md:gap-4 overflow-x-auto scrollbar-hide px-1 sm:px-2 pb-2 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', userSelect: 'none' }}
                >
                    {products.map((p) => (
                        <div
                            key={p._id}
                            onClick={() => handleProductClick(p)}
                            className="group bg-white rounded-lg sm:rounded-xl p-2 sm:p-3 flex-shrink-0 w-[calc(50%-4px)] sm:w-[calc(33.333%-8px)] md:w-[calc(25%-12px)] lg:w-[calc(20%-12.8px)] relative flex flex-col hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                        >
                            {/* Badges */}
                            <div className="absolute top-1 sm:top-2 left-1 sm:left-2 right-1 sm:right-2 flex justify-between items-start z-10">
                                {p.isSale && (
                                    <span className="bg-gradient-to-r from-red-600 to-red-500 text-white text-[8px] sm:text-[9px] font-bold px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md shadow-lg">
                                        Giảm {Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)}%
                                    </span>
                                )}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleFavorite(p._id);
                                    }}
                                    className="ml-auto bg-white/90 backdrop-blur-sm p-1 sm:p-1.5 rounded-full shadow-md hover:bg-red-50 hover:scale-110 transition-all"
                                >
                                    <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-red-500" />
                                </button>
                            </div>

                            {p.isDiscount && (
                                <div className="absolute top-1 sm:top-2 left-1/2 -translate-x-1/2 z-10">
                                    <span className="bg-gradient-to-r from-blue-500 to-blue-400 text-white text-[8px] sm:text-[9px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full shadow-md">
                                        Trả góp 0%
                                    </span>
                                </div>
                            )}

                            {/* Image */}
                            <div className="relative mt-4 sm:mt-6 h-20 sm:h-24 md:h-28 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden group-hover:scale-105 transition-transform duration-300">
                                <Image
                                    src={p.image}
                                    alt={p.name}
                                    fill
                                    className="object-contain p-1 sm:p-2"
                                />
                            </div>

                            {/* Info */}
                            <div className="mt-2 sm:mt-3 flex-1 flex flex-col">
                                <h4 className="text-[10px] sm:text-xs font-bold text-gray-800 line-clamp-2 h-6 sm:h-8 mb-1 sm:mb-2 group-hover:text-blue-600 transition-colors leading-tight">
                                    {p.name}
                                </h4>

                                {/* Price */}
                                <div className="flex flex-col gap-0.5 sm:gap-1 mb-1 sm:mb-2">
                                    <span className="text-red-600 font-black text-sm sm:text-base md:text-lg">
                                        {p.sellingPrice.toLocaleString('vi-VN')}₫
                                    </span>
                                    {p.originalPrice > p.sellingPrice && (
                                        <span className="text-gray-400 text-[9px] sm:text-[10px] md:text-[11px] line-through">
                                            {p.originalPrice.toLocaleString('vi-VN')}₫
                                        </span>
                                    )}
                                </div>

                                {/* Rating and Favorite */}
                                <div className="flex items-center justify-between mb-1 sm:mb-2 pt-1 sm:pt-2 border-t border-gray-100">
                                    <div className="flex items-center gap-0.5">
                                        <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-yellow-400 text-yellow-400" />
                                        <span className="text-[9px] sm:text-[10px] font-semibold text-gray-600">
                                            {p.rating}
                                        </span>
                                    </div>

                                </div>

                                {/* Add to Cart Button */}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddToCart(p);
                                    }}
                                    disabled={p.stock <= 0 || addingToCart === p._id}
                                    className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white font-bold py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 text-[10px] sm:text-xs"
                                >
                                    {addingToCart === p._id ? (
                                        <>
                                            <Loader className="w-3.5 h-3.5 animate-spin" />
                                            <span>Đang thêm...</span>
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingCart className="w-3.5 h-3.5" />
                                            <span>{p.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default Outstanding;