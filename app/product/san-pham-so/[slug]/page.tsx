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
        setSelectedImage(0);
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
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-8">
                        <button onClick={() => window.location.href = '/'} className="text-black-600 hover:underline">Trang chủ</button>
                        <span>/</span>
                        <button onClick={() => window.history.back()} className="text-black-600 hover:underline">
                            Sản phẩm số
                        </button>
                        <span>/</span>
                        <span className="text-gray-900 font-medium">{product.name}</span>
                    </div>

                    {/* Main Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
                        {/* Image Gallery */}
                        <div className="flex flex-col gap-4">
                            <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={variantImages?.[selectedImage] || mainImage}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                />
                                {variantDiscount > 0 && (
                                    <div className="absolute top-4 left-4 bg-red-600 text-white font-bold px-3 py-1 rounded text-sm">
                                        -{variantDiscount}%
                                    </div>
                                )}
                                {variantInventory === 0 && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                        <span className="text-white font-bold uppercase tracking-widest border border-white px-4 py-2">
                                            Hết hàng
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Thumbnail Images */}
                            {variantImages && variantImages.length > 1 && (
                                <div className="flex gap-2">
                                    {variantImages.map((img, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleImageClick(img)}
                                            className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${selectedImage === index
                                                ? 'border-blue-600'
                                                : 'border-gray-200 hover:border-gray-400'
                                                }`}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={img}
                                                alt={`Thumbnail ${index + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                        </button>
                                    ))}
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
                                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                                    {product.name}
                                </h1>
                                {product.sold !== undefined && (
                                    <p className="text-sm text-gray-600">
                                        Đã bán: <span className="font-semibold text-gray-900">{product.sold.toLocaleString('vi-VN')}</span>
                                    </p>
                                )}
                            </div>

                            {/* Price Section */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <div className="flex items-center gap-4 mb-2">
                                    <span className="text-4xl font-black text-red-600">
                                        {variantSellingPrice.toLocaleString('vi-VN')}đ
                                    </span>
                                    {variantDiscount > 0 && (
                                        <span className="text-lg text-gray-400 line-through">
                                            {variantOriginalPrice.toLocaleString('vi-VN')}đ
                                        </span>
                                    )}
                                </div>
                                {variantDiscount > 0 && (
                                    <p className="text-sm text-green-600 font-semibold">
                                        Tiết kiệm: {((variantOriginalPrice - variantSellingPrice) * (quantity || 1)).toLocaleString('vi-VN')}đ
                                    </p>
                                )}
                            </div>

                            {/* Variants Selection */}
                            {product.variants && product.variants.length > 0 && (
                                <div className="border-t border-gray-200 pt-6">
                                    <h3 className="text-sm font-bold text-gray-900 mb-3">Chọn loại sản phẩm:</h3>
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
                                                        setSelectedImage(0);
                                                    }}
                                                    className={`px-4 py-2 rounded-lg border-2 font-semibold transition-all ${selectedVariant?._id === variant._id
                                                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                                                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                                                        } ${vInventory === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                    disabled={vInventory === 0}
                                                >
                                                    <div className="text-center">
                                                        <div className="text-sm font-semibold text-gray-800">{variant.name}</div>
                                                        <div className="text-xs text-gray-600 mt-1">Giá loại:</div>
                                                        <div className="flex items-center justify-center gap-2 mt-1">
                                                            <span className="text-sm font-bold text-red-600">
                                                                {vSellingPrice.toLocaleString('vi-VN')}đ
                                                            </span>
                                                            {vDiscount > 0 && (
                                                                <span className="text-xs text-gray-400 line-through">
                                                                    {vOriginalPrice.toLocaleString('vi-VN')}đ
                                                                </span>
                                                            )}
                                                        </div>
                                                        {vDiscount > 0 && (
                                                            <div className="text-[10px] text-green-600 mt-1">
                                                                -{vDiscount}%
                                                            </div>
                                                        )}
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
                                        className="px-4 py-2 text-gray-600 hover:bg-gray-100"
                                    >
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={quantity}
                                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                        className="w-16 text-center py-2 outline-none"
                                    />
                                    <button
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="px-4 py-2 text-gray-600 hover:bg-gray-100"
                                    >
                                        +
                                    </button>
                                </div>

                                <button
                                    onClick={handleAddToCart}
                                    disabled={variantInventory === 0}
                                    className={`flex-1 py-3 px-6 rounded-lg font-bold text-white flex items-center justify-center gap-2 transition-all ${variantInventory > 0
                                        ? 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                                        : 'bg-gray-400 cursor-not-allowed'
                                        }`}
                                >
                                    <CreditCard className="w-5 h-5" />
                                    {variantInventory > 0 ? 'Mua Ngay' : 'Hết hàng'}
                                </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <button className="flex-1 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                                    <FiHeart className="w-5 h-5" />
                                    Yêu thích
                                </button>
                                <button className="flex-1 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                                    <FiShare2 className="w-5 h-5" />
                                    Chia sẻ
                                </button>
                            </div>

                            {/* Product Info Stats */}
                            <div className="grid grid-cols-3 gap-4 py-6 border-t border-gray-200">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-blue-600">100%</p>
                                    <p className="text-xs text-gray-600">Chính hãng</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-green-600">24h</p>
                                    <p className="text-xs text-gray-600">Giao hàng</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-red-600">7 ngày</p>
                                    <p className="text-xs text-gray-600">Hoàn tiền</p>
                                </div>
                            </div>
                        </div>
                    </div>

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
