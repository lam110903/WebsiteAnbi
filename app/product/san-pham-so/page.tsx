'use client';
import React, { useState, useEffect } from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { FiSearch } from 'react-icons/fi';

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
            {/* Floating Search and Navigation Bar Section */}
            <div className="fixed top-0 left-0 right-0 z-40">
                <div className="bg-transparent">
                    <div className="max-w-full mx-auto px-4 py-3">
                        {/* Search Bar */}
                        <form onSubmit={handleSearch} className="relative w-full flex justify-center mb-3">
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
            </div>

            {/* Navigation Bar */}
            <div className='fixed top-[80px] left-0 right-0 w-full z-30'>
                <div className='bg-red-500 h-auto flex flex-col sm:flex-row items-center justify-between px-4 sm:px-6 py-3 text-white gap-4 sm:gap-0'>
                    <div className='flex flex-wrap gap-3 sm:gap-8 justify-center sm:justify-start'>
                        <button className='flex items-center gap-2 hover:opacity-80 text-sm sm:text-base'>
                            <span>📋</span>
                            <span>Danh mục</span>
                        </button>
                        <button className='flex items-center gap-2 hover:opacity-80 text-sm sm:text-base'>
                            <span>📍</span>
                            <span>Hướng dẫn</span>
                        </button>
                        <button className='flex items-center gap-2 hover:opacity-80 text-sm sm:text-base'>
                            <span>🏪</span>
                            <span>Cửa hàng</span>
                        </button>
                        <button className='flex items-center gap-2 hover:opacity-80 text-sm sm:text-base'>
                            <span>📞</span>
                            <span>Yêu cầu</span>
                        </button>
                        <button className='flex items-center gap-2 hover:opacity-80 text-sm sm:text-base'>
                            <span>💬</span>
                            <span>Liên hệ</span>
                        </button>
                    </div>
                    <div className='bg-yellow-300 text-red-600 px-3 sm:px-4 py-2 rounded font-bold text-sm sm:text-base whitespace-nowrap'>
                        DEAL GIÁ SỐC
                    </div>
                </div>
            </div>

            {/* Main Content */}
            {/* Tạo khoảng trống để không bị Search Bar và Navigation Bar (fixed) che mất */}
            <main className="flex-grow max-w-6xl mx-auto px-4 pt-44 sm:pt-52 pb-20">
                <div className="mb-8">
                    <a href="/d" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors">
                        <span>←</span>
                        <span>Trở về trang chủ</span>
                    </a>
                </div>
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