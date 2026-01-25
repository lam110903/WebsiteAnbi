"use client";
import React from "react";
import Link from "next/link";
import { House, Search as SearchIcon, ArrowRight, Cpu } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface ICategory {
    _id: string;
    name: string;
    image?: string;
}

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    image: string;
    originalPrice: number;
    sellingPrice: number;
    rating: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
    stock: number;
    description?: string;
    category?: string;
    manufacturer?: string;
    version?: string;
}

type Props = {
    dropdownRef: React.RefObject<HTMLDivElement | null>;
    searchDropdownRef: React.RefObject<HTMLDivElement | null>;
    showCategoriesDropdown: boolean;
    setShowCategoriesDropdown: React.Dispatch<React.SetStateAction<boolean>>;
    selectedCategory: string | null;
    setSelectedCategory: React.Dispatch<React.SetStateAction<string | null>>;
    searchTerm: string;
    setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
    categories: ICategory[];
    filteredProducts: IProduct[];
    openProductDetail: (product: IProduct) => void;
};

const ProductSearchBar: React.FC<Props> = ({
    dropdownRef,
    searchDropdownRef,
    showCategoriesDropdown,
    setShowCategoriesDropdown,
    selectedCategory,
    setSelectedCategory,
    searchTerm,
    setSearchTerm,
    categories,
    filteredProducts,
    openProductDetail,
}) => {
    const router = useRouter();
    return (
        <div className="sticky top-16 z-30 w-full shadow-sm">
            {/* Thanh Tìm Kiếm */}
            <div className="bg-white/80 backdrop-blur-md border-b border-white">
                <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-4">
                    <div className="flex items-center gap-4 relative">
                        {/* Nút danh mục */}
                        <div className="relative" ref={dropdownRef}>
                            <button
                                className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-lg border-2 border-white shadow-lg hover:bg-orange-600 transition-all"
                                onClick={() => setShowCategoriesDropdown((prev) => !prev)}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                                <span className="hidden sm:inline font-bold">Danh mục</span>
                            </button>
                            {showCategoriesDropdown && (
                                <div className="absolute left-0 mt-2 w-56 max-h-80 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                                    <button
                                        className={`w-full text-left px-4 py-2 hover:bg-orange-100 font-medium ${selectedCategory === null ? 'bg-orange-50 text-orange-600' : ''}`}
                                        onClick={() => {
                                            setSelectedCategory(null);
                                            setShowCategoriesDropdown(false);
                                        }}
                                    >
                                        Tất cả danh mục
                                    </button>
                                    {categories.map((cat) => (
                                        <button
                                            key={cat._id}
                                            className={`w-full text-left px-4 py-2 hover:bg-orange-100 ${selectedCategory === cat._id ? 'bg-orange-50 text-orange-600 font-semibold' : ''}`}
                                            onClick={() => {
                                                setShowCategoriesDropdown(false);
                                                router.push(`/categories/?id=${cat._id}&name=${encodeURIComponent(cat.name)}`);
                                            }}
                                        >
                                            {cat.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Ô tìm kiếm */}
                        <div className="flex-1 relative group">
                            <input
                                type="text"
                                placeholder="Tìm kiếm sản phẩm..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full rounded-lg border-2 border-white bg-white px-10 py-2.5 shadow-md focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all"
                            />
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            {/* Dropdown search results */}
                            {searchTerm.trim() !== "" && (
                                <div ref={searchDropdownRef} className="absolute left-0 top-[calc(100%+8px)] w-full bg-white rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] z-[100] border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    {/* Header của kết quả tìm kiếm với nút X đóng ở góc phải */}
                                    <div className="relative px-5 py-3 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center gap-2">
                                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">Kết quả tìm kiếm</span>
                                        <span className="text-[11px] font-bold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">
                                            {filteredProducts.length} sản phẩm
                                        </span>
                                        {/* Nút X đóng ở góc phải */}
                                        <button
                                            onClick={() => setSearchTerm("")}
                                            className="absolute top-2 right-2 p-1 rounded-full hover:bg-slate-200 transition-colors"
                                            aria-label="Đóng tìm kiếm"
                                            type="button"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                                        {filteredProducts.length === 0 ? (
                                            <div className="p-10 text-center flex flex-col items-center gap-3">
                                                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center">
                                                    <SearchIcon size={20} className="text-slate-300" />
                                                </div>
                                                <p className="text-slate-500 font-medium text-sm">Không tìm thấy sản phẩm phù hợp</p>
                                            </div>
                                        ) : (
                                            <div className="py-2">
                                                {filteredProducts.map(product => (
                                                    <div
                                                        key={product._id}
                                                        className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50 cursor-pointer transition-all duration-200 group"
                                                        onClick={() => openProductDetail(product)}
                                                    >
                                                        {/* Image Wrapper */}
                                                        <div className="w-14 h-14 flex-shrink-0 flex items-center justify-center bg-white border border-slate-100 rounded-xl overflow-hidden group-hover:border-orange-200 transition-colors">
                                                            {product.image ? (
                                                                <Image
                                                                    src={product.image}
                                                                    alt={product.name}
                                                                    width={50}
                                                                    height={50}
                                                                    className="object-contain p-1 group-hover:scale-110 transition-transform duration-300"
                                                                />
                                                            ) : (
                                                                <Cpu className="w-7 h-7 text-slate-200 group-hover:text-orange-400 transition-colors" />
                                                            )}
                                                        </div>
                                                        {/* Info */}
                                                        <div className="flex flex-col flex-1 min-w-0">
                                                            <span className="font-bold text-slate-700 text-sm group-hover:text-orange-600 transition-colors truncate">
                                                                {product.name}
                                                            </span>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <span className="text-orange-600 font-black text-sm">
                                                                    {product.sellingPrice?.toLocaleString('vi-VN')}đ
                                                                </span>
                                                                {product.originalPrice > product.sellingPrice && (
                                                                    <span className="text-slate-400 text-[11px] line-through font-medium">
                                                                        {product.originalPrice?.toLocaleString('vi-VN')}đ
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {/* Arrow icon on hover */}
                                                        <ArrowRight size={14} className="text-slate-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-orange-500" />
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {/* Breadcrumb */}
            <div className="bg-white/90 backdrop-blur-sm border-b border-gray-100">
                <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-2 text-sm text-gray-600 flex items-center gap-2">
                    <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-orange-500 transition-colors">
                        <House className="h-4 w-4" />
                        <span>Trang chủ</span>
                    </Link>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    <span className="text-gray-700 font-medium truncate">Linh kiện máy tính PC, Laptop, Điện Thoại</span>
                </div>
            </div>
        </div>
    );
};

export default ProductSearchBar;
