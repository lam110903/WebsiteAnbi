"use client"
import React from 'react';
import ZaloWidget from '../zalo2/page';
import MessengerWidget from '../messenger/page';

function Banner() {
    return (
        <div className="relative w-full overflow-hidden bg-[#0f0a05] h-28 sm:h-36 md:h-44 shadow-2xl border-y border-orange-500/10">

            {/* Lớp ảnh nền: Sử dụng hình ảnh liên quan đến data hoặc network */}
            <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[10000ms] hover:scale-110"
                style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070&auto=format&fit=crop')`,
                }}
            >
                {/* Overlay: Chuyển màu từ cam đậm sang đen để chữ luôn nổi bật */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#1a0f00] via-[#1a0f00]/80 to-orange-500/10"></div>
            </div>

            {/* Container nội dung */}
            <div className="relative h-full max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between gap-4">

                {/* Khối bên trái: Nội dung chính */}
                <div className="flex flex-col justify-center min-w-0 z-10">
                    {/* Badge: Nhấn mạnh chuyển đổi số */}
                    <div className="flex items-center gap-2 mb-2">
                        <span className="flex h-2 w-2 rounded-full bg-orange-500 animate-ping"></span>
                        <span className="text-orange-400 font-bold text-[10px] md:text-xs tracking-[0.2em] uppercase">
                            Digital Transformation 2026
                        </span>
                    </div>

                    {/* Tiêu đề chính: Sử dụng Gradient màu Cam */}
                    <h2 className="text-white text-base sm:text-xl md:text-3xl font-extrabold leading-tight">
                        THIẾT KẾ PHẦN MỀM <br className="sm:hidden" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-yellow-400">
                            QUẢN LÝ DOANH NGHIỆP TOÀN DIỆN
                        </span>
                    </h2>

                    {/* Dòng danh mục sản phẩm (Badge Style) */}
                    <div className="mt-3 flex flex-wrap gap-1.5 md:gap-3">
                        {['ERP', 'CRM', 'HRM', 'DMS', 'LMS', 'PMS'].map((item) => (
                            <span key={item} className="text-[9px] md:text-xs font-black text-orange-200 bg-orange-500/10 px-2.5 py-1 rounded-md border border-orange-500/20 backdrop-blur-md">
                                {item}
                            </span>
                        ))}
                    </div>
                </div>


            </div>

            {/* Trang trí: Hiệu ứng Grid ẩn */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
                style={{ backgroundImage: `radial-gradient(#fff 1px, transparent 1px)`, backgroundSize: '24px 24px' }}>
            </div>

            {/* Hiệu ứng Flare sáng ở góc */}
            <div className="absolute -top-1/2 -right-1/4 w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-[120px] pointer-events-none"></div>

            <style jsx>{`
                @keyframes shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                .animate-shimmer {
                    animation: shimmer 8s infinite linear;
                }
            `}</style>

            {/* Hiệu ứng tia sáng chạy ngang */}
            <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,165,0,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-shimmer pointer-events-none"></div>
            <ZaloWidget />
            <MessengerWidget />
        </div>
    );
}

export default Banner;