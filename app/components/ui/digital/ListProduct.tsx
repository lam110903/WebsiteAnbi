"use client";
import React from 'react';
import { Star, ShoppingCart, Heart, Loader } from 'lucide-react';

interface Product {
    _id: string;
    name: string;
    slug: string;
    image: string;
    sellingPrice: number;
    originalPrice: number;
    rating: number;
    stock: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
}

interface ProductGridProps {
    products: Product[];
    loading: boolean;
    wishlist: string[];
    toggleWishlist: (id: string) => void;
    addToCart: (product: Product) => void;
    openProductDetail: (product: Product) => void;
}

const ProductGrid: React.FC<ProductGridProps> = ({
    products,
    loading,
    wishlist,
    toggleWishlist,
    addToCart,
    openProductDetail
}) => {
        const [categoryName, setCategoryName] = React.useState<string>("");
        React.useEffect(() => {
            if (typeof window !== "undefined") {
                const params = new URLSearchParams(window.location.search);
                setCategoryName(params.get("name") || "");
            }
        }, []);
        return (
            <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-10">
                <div className="mb-8">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
                        {categoryName ? `Danh mục: ${categoryName}` : 'Tất cả sản phẩm linh kiện'}
                    </h2>
                    <p className="text-gray-500 font-medium">
                        Tổng {products.length} sản phẩm
                    </p>
                </div>

            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader className="w-10 h-10 text-orange-500 animate-spin" />
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                    <p className="text-lg">Không có sản phẩm</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {products.map((product) => (
                        <div
                            key={product._id}
                            className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer"
                        >
                            {/* Hình ảnh */}
                            <div
                                className="relative overflow-hidden bg-gray-100 h-48"
                                onClick={() => openProductDetail(product)}
                            >
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                />
                                {product.isSale && (
                                    <div className="absolute top-3 right-3 bg-red-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">
                                        🔥 Sale
                                    </div>
                                )}
                                {product.isDiscount && (
                                    <div className="absolute top-3 left-3 bg-orange-500 text-white px-3 py-1 rounded-lg text-sm font-bold shadow-sm">
                                        Khuyến mãi
                                    </div>
                                )}
                            </div>

                            {/* Nội dung */}
                            <div className="p-4 flex-grow flex flex-col">
                                <div className="flex items-start justify-between gap-2">
                                    <h3
                                        onClick={() => openProductDetail(product)}
                                        className="font-bold text-gray-800 text-sm md:text-base line-clamp-2 group-hover:text-orange-500 transition-colors flex-grow"
                                    >
                                        {product.name}
                                    </h3>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleWishlist(product._id);
                                        }}
                                        className="flex-shrink-0 p-1.5 hover:bg-gray-100 rounded-full transition-all"
                                    >
                                        <Heart
                                            className={`w-5 h-5 transition-all ${wishlist.includes(product._id)
                                                ? 'text-red-500 fill-red-500'
                                                : 'text-gray-400 hover:text-red-500'
                                                }`}
                                        />
                                    </button>
                                </div>

                                <div className="flex items-center gap-1 mt-2">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i < Math.round(product.rating)
                                                ? 'text-yellow-400 fill-yellow-400'
                                                : 'text-gray-300'
                                                }`}
                                        />
                                    ))}
                                    <span className="text-xs text-gray-500 ml-1">({product.rating})</span>
                                </div>

                                <div className="mt-3 space-y-2 flex-grow">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg font-bold text-orange-500">
                                            {product.sellingPrice.toLocaleString('vi-VN')}₫
                                        </span>
                                        {product.originalPrice > product.sellingPrice && (
                                            <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">
                                                -{Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)}%
                                            </span>
                                        )}
                                    </div>
                                    <p className={`text-xs ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Hết hàng'}
                                    </p>
                                </div>

                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        addToCart(product);
                                    }}
                                    disabled={product.stock === 0}
                                    className={`mt-4 w-full py-2.5 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${product.stock === 0
                                        ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                        : 'bg-orange-500 text-white hover:bg-orange-600 active:scale-95'
                                        }`}
                                >
                                    <ShoppingCart className="w-4 h-4" />
                                    {product.stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};

export default ProductGrid;