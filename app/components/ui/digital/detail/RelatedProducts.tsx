import React from 'react';
import { useRouter } from 'next/navigation';
import { Star } from 'lucide-react'; // Đảm bảo bạn đã cài đặt lucide-react

interface Product {
    _id: string;
    name: string;
    image: string;
    originalPrice: number;
    sellingPrice: number;
    rating: number;
}

interface RelatedProductsProps {
    products: Product[];
}

const RelatedProducts = ({ products }: RelatedProductsProps) => {
    const router = useRouter();

    if (!products || products.length === 0) return null;

    return (
        <section className="bg-white border-t border-gray-200">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-12">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">Sản phẩm liên quan</h2>
                    <p className="text-gray-600">Khám phá thêm các sản phẩm tương tự từ danh mục này</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {products.map((p) => (
                        <div
                            key={p._id}
                            onClick={() => router.push(`/product/linh-kien/${p._id}`)}
                            className="group bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-md hover:shadow-2xl transition-all duration-300 cursor-pointer hover:border-orange-300"
                        >
                            <div className="relative overflow-hidden bg-gray-100 h-40">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                                    suppressHydrationWarning
                                />
                                {p.originalPrice > p.sellingPrice && (
                                    <div className="absolute top-2 left-2 bg-gradient-to-r from-red-600 to-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-md">
                                        -{Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)}%
                                    </div>
                                )}
                            </div>

                            <div className="p-3 space-y-2">
                                <h3 className="font-bold text-gray-800 text-xs md:text-sm line-clamp-2 group-hover:text-orange-600 transition-colors">
                                    {p.name}
                                </h3>

                                <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-3 h-3 ${i < Math.round(p.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                        />
                                    ))}
                                    <span className="text-xs text-gray-500 ml-1">({p.rating})</span>
                                </div>

                                <div className="pt-1 border-t border-gray-100">
                                    <span className="text-sm font-bold text-orange-600">
                                        {p.sellingPrice.toLocaleString('vi-VN')}₫
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default RelatedProducts;