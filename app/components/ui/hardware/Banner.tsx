"use client"
import React from 'react';

function Banner() {
    return (
        <div className="relative w-full h-[300px] sm:h-[400px] md:h-[500px] overflow-hidden rounded-3xl group">
            {/* Lớp nền Image/Gradient */}
            <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?q=80&w=2070')`, // Bạn có thể thay link ảnh của bạn vào đây
                }}
            >
                {/* Overlay làm tối ảnh để nổi bật chữ */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent"></div>
            </div>

            {/* Nội dung Banner */}
            <div className="relative h-full flex flex-col justify-center px-8 sm:px-16 max-w-4xl">
                <span className="text-red-500 font-bold tracking-widest mb-4 animate-bounce">
                    SIÊU ƯU ĐÃI THÁNG 12
                </span>

                <h1 className="text-4xl sm:text-6xl font-extrabold text-white leading-tight mb-6">
                    Nâng Tầm Phong Cách <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-yellow-400">
                        Cùng TechStore
                    </span>
                </h1>

                <p className="text-gray-200 text-lg mb-8 max-w-md hidden sm:block">
                    Khám phá bộ sưu tập công nghệ mới nhất với mức giá cực kỳ ưu đãi. Giảm giá lên đến 50% cho tất cả phụ kiện.
                </p>

                <div className="flex gap-4">
                    <button className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-full transition-all shadow-lg hover:shadow-red-500/50">
                        Mua Ngay
                    </button>
                    <button className="px-8 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-md font-bold rounded-full transition-all">
                        Xem Chi Tiết
                    </button>
                </div>
            </div>

            {/* Hiệu ứng trang trí nhỏ ở góc */}
            <div className="absolute bottom-8 right-8 hidden lg:flex items-center gap-2 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center text-white font-bold">
                    -50%
                </div>
                <div className="text-white text-sm">
                    <p className="font-bold">Deal hời mỗi ngày</p>
                    <p className="text-gray-300">Áp dụng đến 31/12</p>
                </div>
            </div>
        </div>
    );
}

export default Banner;