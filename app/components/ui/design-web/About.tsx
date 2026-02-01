"use client";
import React, { useState, useEffect } from "react";

import { FaPencilRuler, FaSearch, FaGoogle, FaUserCog, FaLightbulb, FaChalkboardTeacher, FaChevronDown } from "react-icons/fa";

const SERVICES = [
    {
        icon: <FaSearch className="text-4xl text-orange-400" />, // Dịch vụ SEO
        title: "DỊCH VỤ SEO",
        desc: "Tối ưu hóa website, nâng cao thứ hạng trên Google, giúp doanh nghiệp tiếp cận khách hàng tiềm năng hiệu quả.",
        bullets: [
            "Phân tích từ khóa chuyên sâu",
            "Tối ưu nội dung và cấu trúc website",
            "Xây dựng liên kết chất lượng"
        ],
    },
    {
        icon: <FaGoogle className="text-4xl text-orange-400" />, // Quảng cáo Google
        title: "QUẢNG CÁO GOOGLE",
        desc: "Triển khai chiến dịch Google Ads chuyên nghiệp, tăng độ nhận diện thương hiệu và doanh số bán hàng.",
        bullets: [
            "Tối ưu chi phí quảng cáo",
            "Nhắm đúng đối tượng khách hàng",
            "Báo cáo minh bạch, hiệu quả"
        ],
    },
    {
        icon: <FaPencilRuler className="text-4xl text-orange-400" />, // Dịch vụ tên miền
        title: "DỊCH VỤ TÊN MIỀN",
        desc: "Đăng ký, quản lý tên miền uy tín, bảo vệ thương hiệu số cho doanh nghiệp của bạn.",
        bullets: [
            "Đăng ký tên miền nhanh chóng",
            "Hỗ trợ chuyển đổi, gia hạn dễ dàng",
            "Bảo mật thông tin khách hàng"
        ],
    },
    {
        icon: <FaPencilRuler className="text-4xl text-orange-400" />, // Dịch vụ hosting
        title: "DỊCH VỤ HOSTING LƯU TRỮ",
        desc: "Cung cấp hosting tốc độ cao, bảo mật, đảm bảo website hoạt động ổn định 24/7.",
        bullets: [
            "Dung lượng lớn, tốc độ cao",
            "Sao lưu dữ liệu định kỳ",
            "Hỗ trợ kỹ thuật 24/7"
        ],
    },
    {
        icon: <FaGoogle className="text-4xl text-orange-400" />, // Dịch vụ Gmail
        title: "DỊCH VỤ GMAIL",
        desc: "Triển khai Gmail doanh nghiệp, tăng tính chuyên nghiệp và bảo mật cho email công ty.",
        bullets: [
            "Cấu hình nhanh chóng, bảo mật cao",
            "Hỗ trợ chuyển dữ liệu email",
            "Tích hợp Google Workspace"
        ],
    },
    {
        icon: <FaUserCog className="text-4xl text-orange-400" />, // Quản trị website
        title: "QUẢN TRỊ WEBSITE",
        desc: "Hỗ trợ quản trị, cập nhật nội dung, tối ưu bảo mật và vận hành website hiệu quả.",
        bullets: [
            "Cập nhật nội dung thường xuyên",
            "Giám sát bảo mật website",
            "Tối ưu tốc độ tải trang"
        ],
    },
];

const OTHER_SERVICES = [
    { icon: <FaUserCog className="text-xl text-orange-400 mr-2" />, title: "Quản trị website", desc: "Hỗ trợ quản trị, cập nhật nội dung website chuyên nghiệp." },
    { icon: <FaLightbulb className="text-xl text-orange-400 mr-2" />, title: "Thiết kế logo & nhận diện thương hiệu", desc: "Tạo dựng hình ảnh thương hiệu mạnh mẽ." },
    { icon: <FaChalkboardTeacher className="text-xl text-orange-400 mr-2" />, title: "Đào tạo SEO & Digital Marketing", desc: "Chia sẻ kiến thức thực chiến, cập nhật xu hướng mới nhất." },
];


function AboutPageWeb() {
    const [expanded, setExpanded] = useState(false);

    const visibleServices = expanded ? SERVICES : SERVICES.slice(0, 3);

    return (
        <div className="relative min-h-screen py-12 px-2 sm:px-0 bg-gradient-to-br from-[#f6f8fb] via-[#f0e9ff] to-[#e0f7fa] overflow-x-hidden">
            {/* Glassmorphism Card Container */}
            <div className="max-w-6xl mx-auto text-center">
                <div className="relative mb-2">
                    <span className="absolute left-1/2 -translate-x-1/2 text-[60px] sm:text-[90px] font-black text-gray-200 opacity-30 select-none top-0 pointer-events-none" style={{ zIndex: 0 }}>Service</span>
                    <h1 className="relative z-10 text-2xl sm:text-3xl md:text-4xl font-black text-gray-800 mb-2 mt-2">
                        Ngoài <span className="text-orange-400">Thiết Kế Website</span> tại <span className="text-orange-400">Anbi</span> còn
                    </h1>
                </div>
                <p className="text-gray-500 mb-8 max-w-2xl mx-auto">
                    Anbi không chỉ thiết kế website mà còn cung cấp trọn gói các dịch vụ số giúp doanh nghiệp phát triển mạnh mẽ trên môi trường Internet.
                </p>
                {/* Service Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                    {visibleServices.map((s, idx) => (
                        <div
                            key={idx}
                            className="group bg-white/70 backdrop-blur-lg rounded-3xl shadow-xl p-7 flex flex-col items-center border border-gray-100 hover:scale-[1.03] hover:shadow-2xl transition-all duration-300 relative overflow-hidden animate-fadeIn"
                            style={{ minHeight: 370 }}
                        >
                            <div className="absolute -top-8 -right-8 w-32 h-32 bg-gradient-to-tr from-orange-200 via-pink-200 to-purple-200 opacity-30 rounded-full blur-2xl z-0" />
                            <div className="relative z-10 flex flex-col items-center mb-4">
                                <div className="mb-3 animate-bounce-slow">{s.icon}</div>

                            </div>
                            <div className="flex-1 relative z-10 w-full">
                                <h3 className="text-xl font-bold text-gray-800 mb-2 uppercase tracking-wide group-hover:text-orange-500 transition-colors">{s.title}</h3>
                                <p className="text-gray-600 text-base mb-3 min-h-[48px]" dangerouslySetInnerHTML={{ __html: s.desc }} />
                                <ul className="list-none pl-0 space-y-1">
                                    {s.bullets && s.bullets.map((b, i) => (
                                        <li key={i} className="flex items-start"><span className="text-orange-400 mr-2 text-lg">&#9658;</span><span className="text-gray-700 text-sm">{b}</span></li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Show More / Show Less Button */}
                {SERVICES.length > 3 && (
                    <div className="flex justify-center mb-16">
                        <button
                            onClick={() => setExpanded(!expanded)}
                            className="group px-8 py-3 bg-gradient-to-r from-orange-400 to-orange-500 hover:from-orange-500 hover:to-orange-600 text-white font-bold rounded-full transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl hover:scale-105"
                        >
                            {expanded ? "Thu Gọn" : "Xem Thêm"}
                            <FaChevronDown className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
                        </button>
                    </div>
                )}

            </div>

            {/* Custom Animations */}
            <style jsx>{`
                .animate-gradient-x {
                    background-size: 200% 200%;
                    animation: gradient-x 4s ease-in-out infinite;
                }
                @keyframes gradient-x {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                .animate-bounce-slow {
                    animation: bounce-slow 2.5s infinite;
                }
                @keyframes bounce-slow {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-10px); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.5s ease-in-out;
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </div>
    );
}
export default AboutPageWeb;