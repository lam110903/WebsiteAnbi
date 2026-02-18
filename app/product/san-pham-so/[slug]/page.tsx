'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { FiShoppingCart, FiHeart, FiShare2 } from 'react-icons/fi';
import { CreditCard } from 'lucide-react';

interface Product {
    _id?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    inventory: number;
    description?: string;
    category?: string;
    sold?: number;
    isOutstanding?: boolean;
    isBestSelling?: boolean;
    isDiscounted?: boolean;
    variants?: Variant[];
    uses?: string;
    notes?: string;
}

interface Variant {
    _id?: string;
    name: string;
    images: string[];
    sellingPrice: number;
    originalPrice: number;
    inventory: number;
}

function ProductDetail() {
    const [showShare, setShowShare] = useState(false);
    const [copied, setCopied] = useState(false);
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    const handleShareClick = () => {
        setShowShare((prev) => !prev);
    };

    const handleCopy = () => {
        if (shareUrl) {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
        }
    };

    const handleSharePlatform = (platform: string) => {
        let url = '';
        const encodedUrl = encodeURIComponent(shareUrl);
        switch (platform) {
            case 'facebook':
                url = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
                break;
            case 'zalo':
                url = `https://zalo.me/share/url?url=${encodedUrl}`;
                break;
            case 'messenger':
                url = `https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=123456789&redirect_uri=${encodedUrl}`;
                break;
            default:
                break;
        }
        if (url) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
        setShowShare(false);
    };
    const params = useParams();
    const slug = params?.slug as string || '';

    const [product, setProduct] = useState<Product | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);

    const fetchProductDetail = useCallback(async () => {
        try {
            const response = await fetch('/api/admin/products-mmo');
            if (!response.ok) throw new Error('Failed to fetch products');
            const data = await response.json();
            const products = Array.isArray(data.data) ? data.data : [];

            const foundProduct = products.find((p: Product) => p._id === slug);
            if (foundProduct) {
                setProduct(foundProduct);
                // Set default variant if available
                if (foundProduct.variants && foundProduct.variants.length > 0) {
                    setSelectedVariant(foundProduct.variants[0]);
                    setSelectedImage(0);
                } else {
                    setSelectedVariant(null);
                }
                // Lấy 4 sản phẩm cùng danh mục làm sản phẩm liên quan
                const related = products
                    .filter((p: Product) => p.category === foundProduct.category && p._id !== slug)
                    .slice(0, 4);
                setRelatedProducts(related);
            }
        } catch (error) {
            console.error('Error fetching product:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (slug) {
            fetchProductDetail();
        }
    }, [slug, fetchProductDetail]);

    // Reset image index when variant changes
    useEffect(() => {
        // If the variant has images, show the first image of that variant
        if (selectedVariant && selectedVariant.images && selectedVariant.images.length > 0) {
            setSelectedImage(0);
        } else {
            setSelectedImage(0);
        }
    }, [selectedVariant]);

    const calculateDiscount = (originalPrice: number, sellingPrice: number): number => {
        if (originalPrice === 0) return 0;
        return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
    };

    const handleAddToCart = () => {
        if (product && quantity > 0) {
            console.log(`Thêm ${quantity} sản phẩm vào giỏ hàng:`, product.name);
            // TODO: Gọi API thêm vào giỏ hàng
        }
    };

    const handleImageClick = (imageUrl: string) => {
        // If product has variants, find which variant has this image
        if (product?.variants && product.variants.length > 0) {
            const variantWithImage = product.variants.find(v =>
                v.images && Array.isArray(v.images) && v.images.some((img: string) => img === imageUrl)
            );

            if (variantWithImage) {
                // Switch to the variant that has this image
                setSelectedVariant(variantWithImage);
                // Find the correct image index in that variant
                const imgIndex = variantWithImage.images.indexOf(imageUrl);
                setSelectedImage(imgIndex >= 0 ? imgIndex : 0);
                return;
            }
        }

        // If no variants or image not found in variants, just find index in current images
        const imgIndex = variantImages.indexOf(imageUrl);
        if (imgIndex >= 0) {
            setSelectedImage(imgIndex);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-white">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
                <Footer />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen flex flex-col bg-white">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-gray-500 text-lg mb-4">Không tìm thấy sản phẩm</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    const discount = calculateDiscount(product.originalPrice, product.sellingPrice);
    const mainImage = product.images?.[0] || '/images/placeholder.jpg';

    // Get active variant data with safe fallbacks
    const activeVariant = selectedVariant || (product.variants?.[0] || null);
    const variantImages = activeVariant?.images || product.images || [];
    const variantSellingPrice = (activeVariant?.sellingPrice && activeVariant.sellingPrice > 0)
        ? activeVariant.sellingPrice
        : product.sellingPrice;
    const variantOriginalPrice = (activeVariant?.originalPrice && activeVariant.originalPrice > 0)
        ? activeVariant.originalPrice
        : product.originalPrice;
    const variantInventory = (activeVariant?.inventory && activeVariant.inventory > 0)
        ? activeVariant.inventory
        : product.inventory;
    const variantDiscount = calculateDiscount(variantOriginalPrice, variantSellingPrice);

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />

            {/* Product Detail Section */}
            <div className="flex-1 py-8">
                <div className="max-w-7xl mx-auto px-4">
                    {/* Breadcrumb */}
                    <nav className="flex items-center gap-2 text-base mb-8" aria-label="Breadcrumb">
                        <ol className="flex items-center gap-2">
                            <li>
                                <button
                                    onClick={() => window.location.href = '/'}
                                    className="flex items-center gap-1 text-gray-500 hover:text-orange-600 transition-colors font-medium px-2 py-1 rounded hover:bg-blue-50"
                                    aria-label="Trang chủ"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7m-9 2v8m4-8v8m5 0a2 2 0 002-2V7a2 2 0 00-.59-1.41l-7-7a2 2 0 00-2.82 0l-7 7A2 2 0 003 7v11a2 2 0 002 2h3" /></svg>
                                    Trang chủ
                                </button>
                            </li>
                            <li>
                                <span className="text-gray-400">/</span>
                            </li>
                            <li>
                                <button
                                    onClick={() => window.history.back()}
                                    className="flex items-center gap-1 text-gray-500 hover:text-orange-600 transition-colors font-medium px-2 py-1 rounded hover:bg-blue-50"
                                    aria-label="Sản phẩm số"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" /></svg>
                                    Sản phẩm số
                                </button>
                            </li>
                            <li>
                                <span className="text-gray-400">/</span>
                            </li>
                            <li>
                                <span className="text-gray-900 font-bold bg-blue-50 px-2 py-1 rounded">
                                    {product.name}
                                </span>
                            </li>
                        </ol>
                    </nav>

                    {/* Main Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
                        {/* Image Gallery */}
                        <div className="flex flex-col gap-5 items-center">
                            <div className="relative" style={{ width: '380px', height: '380px' }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={variantImages?.[selectedImage] || mainImage}
                                    alt={product.name}
                                    className="object-cover w-full h-full"
                                    style={{ maxWidth: '380px', maxHeight: '380px', margin: '0 auto', borderRadius: '12px' }}
                                />
                                {/* Discount badge removed from image, now shown next to original price */}
                                {variantInventory === 0 && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                        <span className="text-white font-bold uppercase tracking-widest border border-white px-5 py-2 text-lg">
                                            Hết hàng
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Thumbnail Images: show all product images below the main image */}
                            {product.images && product.images.length > 1 && (
                                <div className="flex gap-4 justify-center mt-2 flex-wrap">
                                    {product.images.map((img, index) => {
                                        // Determine if this image is currently shown as main
                                        const isSelected = variantImages[selectedImage] === img;
                                        return (
                                            <button
                                                key={index}
                                                onClick={() => handleImageClick(img)}
                                                className={`relative w-16 h-16 rounded border-2 transition-all ${isSelected
                                                    ? 'border-blue-600'
                                                    : 'border-gray-200 hover:border-gray-400'
                                                    }`}
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={img}
                                                    alt={`Thumbnail ${index + 1}`}
                                                    className="w-full h-full object-cover"
                                                    style={{ maxWidth: '64px', maxHeight: '64px' }}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Product Info */}
                        <div className="flex flex-col gap-6">
                            {/* Badges */}
                            <div className="flex gap-2 flex-wrap">
                                {product.isOutstanding && (
                                    <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Nổi bật
                                    </span>
                                )}
                                {product.isBestSelling && (
                                    <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Bán chạy
                                    </span>
                                )}
                                {product.isDiscounted && (
                                    <span className="bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Khuyến mãi
                                    </span>
                                )}
                            </div>

                            {/* Product Name */}
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-1">
                                    {product.name}
                                </h1>
                                {/* Price Section - now directly under name */}
                                <div className="bg-gray-50 p-3 rounded-lg mb-1">
                                    <div className="flex items-center gap-3 mb-0">
                                        <span className="text-2xl md:text-3xl font-black text-red-600">
                                            {variantSellingPrice.toLocaleString('vi-VN')}đ
                                        </span>
                                        {variantDiscount > 0 && (
                                            <>
                                                <span className="text-base md:text-lg text-gray-400 line-through">
                                                    {variantOriginalPrice.toLocaleString('vi-VN')}đ
                                                </span>
                                                <span className="ml-2 inline-block bg-red-600 text-white font-bold px-2 py-0.5 rounded text-xs align-middle">
                                                    -{variantDiscount}%
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    {variantDiscount > 0 && (
                                        <p className="text-xs md:text-sm text-green-600 font-semibold">
                                            Tiết kiệm: {((variantOriginalPrice - variantSellingPrice) * (quantity || 1)).toLocaleString('vi-VN')}đ
                                        </p>
                                    )}
                                </div>
                                {/* Công dụng - moved up, right below price */}
                                {product.uses && (
                                    <div className="bg-gray-50 p-3 rounded-lg mb-2 mt-0">
                                        <h4 className="text-sm font-bold text-gray-900 mb-2">Công dụng</h4>
                                        <ul className="list-disc pl-6 text-gray-700 text-sm">
                                            {product.uses.split('\n').filter((line: string) => line.trim() !== '').map((line: string, idx: number) => (
                                                <li key={idx}>{line}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {product.sold !== undefined && (
                                    <p className="text-sm text-gray-600 mb-2">
                                        Đã bán: <span className="font-semibold text-gray-900">{product.sold.toLocaleString('vi-VN')}</span>
                                    </p>
                                )}
                            </div>

                            {/* Variants Selection */}
                            {product.variants && product.variants.length > 0 && (
                                <div className="border-t border-gray-200 pt-6">
                                    <h3 className="text-sm font-bold text-gray-900 mb-3">Phân loại:</h3>
                                    <div className="flex flex-wrap gap-3">
                                        {product.variants.map((variant) => {
                                            // Use variant price if available, otherwise use product price
                                            const vSellingPrice = (variant.sellingPrice && variant.sellingPrice > 0) ? variant.sellingPrice : product.sellingPrice;
                                            const vOriginalPrice = (variant.originalPrice && variant.originalPrice > 0) ? variant.originalPrice : product.originalPrice;
                                            const vInventory = (variant.inventory && variant.inventory > 0) ? variant.inventory : product.inventory;
                                            const vDiscount = calculateDiscount(vOriginalPrice, vSellingPrice);

                                            return (
                                                <button
                                                    key={variant._id}
                                                    onClick={() => {
                                                        setSelectedVariant(variant);
                                                        // Show the first image of the selected variant if available
                                                        if (variant.images && variant.images.length > 0) {
                                                            setSelectedImage(0);
                                                        } else {
                                                            setSelectedImage(0);
                                                        }
                                                    }}
                                                    className={`px-4 py-2 rounded-lg border-2 font-semibold transition-all ${selectedVariant?._id === variant._id
                                                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                                                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                                                        } ${vInventory === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                    disabled={vInventory === 0}
                                                >
                                                    <div className="text-center">
                                                        <div className="text-sm font-semibold text-gray-800">{variant.name}</div>
                                                        <div className="flex items-center justify-center gap-2 mt-1">
                                                            <span className="text-sm font-bold text-red-600">
                                                                {vSellingPrice.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        </div>
                                                        {vInventory === 0 && (
                                                            <div className="text-[10px] text-red-600 mt-1">Hết hàng</div>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Inventory Status */}
                            <div className={`p-4 rounded-lg text-sm font-semibold ${variantInventory > 0
                                ? 'bg-green-50 text-green-700'
                                : 'bg-red-50 text-red-700'
                                }`}>
                                {variantInventory > 0
                                    ? `✓ Còn ${variantInventory} sản phẩm`
                                    : '✗ Hết hàng'}
                            </div>

                            {/* Quantity & Add to Cart */}
                            <div className="flex gap-4">
                                <div className="flex items-center border border-gray-300 rounded-lg">
                                    <button
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                                    >
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={quantity}
                                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                        className="w-14 text-sm text-center py-2 outline-none"
                                    />
                                    <button
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                                    >
                                        +
                                    </button>
                                </div>

                                <button
                                    onClick={handleAddToCart}
                                    disabled={variantInventory === 0}
                                    className={`flex-1 py-2.5 px-5 rounded-lg font-bold text-sm text-white flex items-center justify-center gap-2 transition-all ${variantInventory > 0
                                        ? 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                                        : 'bg-gray-400 cursor-not-allowed'
                                        }`}
                                >
                                    <CreditCard className="w-5 h-5" />
                                    {variantInventory > 0 ? 'Mua Ngay' : 'Hết hàng'}
                                </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 mt-2">
                                <button className="flex-1 py-2.5 border-2 border-gray-300 rounded-lg font-semibold text-sm text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                                    <FiHeart className="w-5 h-5" />
                                    Yêu thích
                                </button>
                                <div className="relative flex-1">
                                    <button
                                        type="button"
                                        onClick={handleShareClick}
                                        className="w-full py-2.5 border-2 border-gray-300 rounded-lg font-semibold text-sm text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                                    >
                                        <FiShare2 className="w-5 h-5" />
                                        Chia sẻ
                                    </button>
                                    {showShare && (
                                        <div className="absolute z-20 top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg p-3 animate-fadeIn">
                                            <div className="flex flex-col gap-2">
                                                <button onClick={() => handleSharePlatform('facebook')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-blue-700 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor"><path d="M29 0h-26c-1.654 0-3 1.346-3 3v26c0 1.654 1.346 3 3 3h13v-12h-4v-5h4v-3.5c0-3.033 2.467-5.5 5.5-5.5h4.5v5h-4.5c-.276 0-.5.224-.5.5v3.5h5l-1 5h-4v12h7c1.654 0 3-1.346 3-3v-26c0-1.654-1.346-3-3-3z" /></svg>
                                                    Facebook
                                                </button>
                                                <button onClick={() => handleSharePlatform('zalo')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-cyan-700 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 48 48" fill="currentColor"><circle cx="24" cy="24" r="24" fill="#0088FF" /><text x="50%" y="55%" text-anchor="middle" fill="#fff" font-size="16" font-family="Arial" dy=".3em">Zalo</text></svg>
                                                    Zalo
                                                </button>
                                                <button onClick={() => handleSharePlatform('messenger')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-blue-600 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor"><path d="M16 3c-7.168 0-13 5.168-13 11.5 0 3.168 1.664 6.002 4.5 7.998v5.002c0 .276.224.5.5.5.104 0 .205-.033.289-.096l4.211-3.154c1.13.312 2.33.5 3.5.5 7.168 0 13-5.168 13-11.5s-5.832-11.5-13-11.5zM9.5 17.5l3.5-4.5 4 4.5 5.5-7-9 7z" /></svg>
                                                    Messenger
                                                </button>
                                                <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-green-50 text-green-700 font-semibold transition-all">
                                                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" /><rect x="3" y="3" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" /></svg>
                                                    Sao chép liên kết
                                                    {copied && <span className="ml-2 text-green-600">✓</span>}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Product Info Stats */}
                            <div className="grid grid-cols-3 gap-4 py-6 border-t border-gray-200">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-blue-600">100%</p>
                                    <p className="text-xs text-gray-600">Chính hãng</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-green-600">10/10</p>
                                    <p className="text-xs text-gray-600">Bảo mật</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-red-600">7 ngày</p>
                                    <p className="text-xs text-gray-600">Hoàn tiền</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Lưu ý */}
                    {product.notes && product.notes.trim() !== '' && (
                        <div className="mt-8 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                            <h3 className="text-lg font-semibold text-yellow-700 mb-2">Lưu ý</h3>
                            <div className="text-yellow-800 whitespace-pre-line text-sm">{product.notes}</div>
                        </div>
                    )}

                    {/* Product Description */}
                    {product.description && (

                        <div className="bg-gray-50 p-8 rounded-lg mb-16">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">Chi tiết sản phẩm</h2>
                            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                                {product.description}
                            </div>

                        </div>
                    )}

                    {/* Related Products */}
                    {relatedProducts.length > 0 && (
                        <div className="mb-16">
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Sản phẩm liên quan</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {relatedProducts.map((p) => {
                                    const relatedDiscount = calculateDiscount(p.originalPrice, p.sellingPrice);
                                    return (
                                        <a
                                            key={p._id}
                                            href={`/product/san-pham-so/${p._id}`}
                                            className="bg-white rounded-lg border border-gray-100 overflow-hidden hover:shadow-lg transition-all"
                                        >
                                            <div className="relative aspect-[4/3] bg-gray-100">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={p.images?.[0] || '/images/placeholder.jpg'}
                                                    alt={p.name}
                                                    className="w-full h-full object-cover hover:scale-105 transition-transform"
                                                />
                                                {relatedDiscount > 0 && (
                                                    <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
                                                        -{relatedDiscount}%
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-4">
                                                <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 mb-3">
                                                    {p.name}
                                                </h3>
                                                <div className="flex flex-col">
                                                    <span className="text-red-600 font-black text-base">
                                                        {p.sellingPrice.toLocaleString('vi-VN')}đ
                                                    </span>
                                                    {relatedDiscount > 0 && (
                                                        <span className="text-[10px] text-gray-400 line-through">
                                                            {p.originalPrice.toLocaleString('vi-VN')}đ
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default ProductDetail;
