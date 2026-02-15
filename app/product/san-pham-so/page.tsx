'use client';
import React, { useState, useEffect } from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { FiSearch } from 'react-icons/fi';
import BannerSps from '@/app/components/ui/sanphamso/Banner';
import ImageMMO from '@/app/components/ui/sanphamso/ImageMMO';
import Notification from '@/app/components/ui/sanphamso/Notification';
import OutstandingMMO from '@/app/components/ui/sanphamso/OutstandingMMO';
import SellWell from '@/app/components/ui/sanphamso/SellWell';
import Discount from '@/app/components/ui/sanphamso/Discount';
import ProductCategory from '@/app/components/ui/sanphamso/ProductCategory';

function SanPhamSo() {
    const [searchValue, setSearchValue] = useState('');
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        // Xử lý logic tìm kiếm tại đây
        console.log('Đang tìm kiếm:', searchValue);
    };

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />
            {/* Fixed Search Bar Section */}
            <div className="fixed top-23 left-0 right-0 z-40 bg-white border-b border-gray-100 shadow-sm">
                <div className="max-w-full mx-auto px-4 py-3">
                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="relative w-full flex justify-center">
                        <div className="group flex items-center bg-gray-50 rounded-full border border-gray-200 hover:border-blue-400 hover:bg-white transition-all duration-300 overflow-hidden shadow-inner w-full sm:max-w-md">
                            <input
                                type="text"
                                placeholder="Tìm sản phẩm số..."
                                value={searchValue}
                                onChange={(e) => setSearchValue(e.target.value)}
                                className="flex-1 px-5 py-2.5 bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                            />
                            <button
                                type="submit"
                                className="pr-4 pl-2 text-gray-400 group-hover:text-blue-500 transition-colors"
                            >
                                <FiSearch size={20} />
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            <BannerSps />
            <ImageMMO />
            <Notification />
            <OutstandingMMO />
            <SellWell />
            <Discount />
            <ProductCategory />
            {/* Main Content */}
            <main className="flex-grow max-w-6xl mx-auto px-4 pt-24 pb-20">
                <div className="max-w-3xl">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                        Sản phẩm số
                    </h1>
                    <p className="text-lg text-gray-600 leading-relaxed mb-4">
                        Chúng tôi cung cấp các sản phẩm số chất lượng cao, bao gồm phần mềm,
                        ứng dụng di động, và các giải pháp kỹ thuật số khác để đáp ứng nhu cầu của khách hàng.
                    </p>
                    <p className="text-lg text-gray-600 leading-relaxed mb-10">
                        Tất cả sản phẩm của chúng tôi được thiết kế để mang lại hiệu quả tối ưu
                        và trải nghiệm người dùng tốt nhất.
                    </p>
                </div>

                {/* Danh sách sản phẩm demo */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[...Array(6)].map((_, i) => (
                        <div
                            key={i}
                            className="group p-6 rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md hover:border-blue-100 transition-all duration-300"
                        >
                            <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-500 transition-colors">
                                <span className="text-blue-600 font-bold group-hover:text-white">{i + 1}</span>
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                Giải pháp số tối ưu {i + 1}
                            </h3>
                            <p className="text-gray-500 text-sm leading-relaxed">
                                Mô tả chi tiết về sản phẩm số này. Tối ưu hóa quy trình làm việc và tăng cường bảo mật cho doanh nghiệp của bạn.
                            </p>
                            <button className="mt-4 text-sm font-medium text-blue-600 hover:text-blue-700">
                                Xem chi tiết →
                            </button>
                        </div>
                    ))}
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default SanPhamSo;  