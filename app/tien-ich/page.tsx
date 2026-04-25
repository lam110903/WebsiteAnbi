'use client';
import { useEffect, useState } from 'react';
import { ThumbsUp, FileText, Download, ShoppingCart, Music, QrCode, BarChart3, Subtitles, Gamepad2, BotMessageSquare } from 'lucide-react';
import HeaderMMO from '../components/ui/forum/HeaderMMO';
import NotifiMMO from '../components/ui/forum/NotifiMMO';
import { title } from 'process';

interface Utility {
    id: number;
    icon: React.ReactNode;
    title: string;
    description: string;
    link: string;
}

function Utilities() {
    const utilities: Utility[] = [
        {
            id: 1,
            icon: <FileText size={36} className="text-orange-500" />,
            title: 'ĐÁNH GIÁ CV TỪ CHUYÊN GIA',
            description: 'Đánh giá và cải thiện CV của bạn với chuyên gia hàng đầu trong ngành',
            link: '/tien-ich/cv-review',
        },
        {
            id: 2,
            icon: <BarChart3 size={36} className="text-orange-500" />,
            title: 'PHÂN TÍCH JD (JOB DESCRIPTION)',
            description: 'Phân tích và đánh giá mô tả công việc để hiểu rõ yêu cầu và cơ hội',
            link: '/tien-ich/jd-analysis',
        },
        {
            id: 3,
            icon: <Download size={36} className="text-orange-500" />,
            title: 'TẢI VIDEO TỪ LINK',
            description: 'Công cụ tải video nhanh chóng và dễ dàng từ các nền tảng phổ biến như Facebook, TikTok...',
            link: '/tien-ich/download-videos',
        },
        {
            id: 4,
            icon: <Music size={36} className="text-orange-500" />,
            title: 'TẢI AUDIO TỪ VIDEO',
            description: 'Trích xuất audio chất lượng cao từ video một cách dễ dàng và nhanh chóng',
            link: '/tien-ich/audio-extraction',
        },
        {
            id: 5,
            icon: <Subtitles size={36} className="text-orange-500" />,
            title: 'TẠO TRANSCRIPT TỪ AUDIO',
            description: 'Chuyển đổi audio thành văn bản với độ chính xác cao bằng công nghệ AI',
            link: '/tien-ich/transcript-generator',
        },
        {
            id: 6,
            icon: <QrCode size={36} className="text-orange-500" />,
            title: 'TẠO QR CODE',
            description: 'Tạo mã QR chuyên nghiệp cho liên kết, văn bản và thông tin liên hệ',
            link: '/tien-ich/qr-code-generator',
        },
        {
            id: 7,
            icon: <Gamepad2 size={36} className="text-orange-500" />,
            title: 'MUA THẺ GAME VÀ DỊCH VỤ',
            description: 'Mua thẻ game và dịch vụ trực tuyến với giá cả cạnh tranh và giao hàng nhanh chóng',
            link: '/tien-ich/other',
        },
        {
            id: 8,
            icon: <BotMessageSquare size={36} className="text-orange-500" />,
            title: 'TIỆN ÍCH TỪ AI',
            description: 'Khám phá các công cụ AI tiên tiến để nâng cao năng suất và sáng tạo của bạn',
            link: '/tien-ich/ai-tools',
        },
    ];

    return (
        <div className="min-h-screen bg-white">
            <NotifiMMO />
            <HeaderMMO />

            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="mb-16">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 tracking-tight">TIỆN ÍCH NỔI BẬT</h1>
                    <div className="w-12 h-1 bg-orange-500 rounded-full mb-6"></div>
                    <p className="text-gray-600 text-base leading-relaxed max-w-2xl">
                        Khám phá các công cụ và dịch vụ hữu ích để nâng cao trải nghiệm của bạn trên nền tảng
                    </p>
                </div>

                {/* Utilities Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-16">
                    {utilities.map((utility) => (
                        <a
                            key={utility.id}
                            href={utility.link}
                            className="group relative bg-white border border-orange-400 rounded-xl p-6 transition-all duration-300 hover:border-orange-500 hover:shadow-md"
                        >
                            {/* Number Badge */}
                            <div className="absolute top-4 right-4 text-lg font-semibold text-gray-400 group-hover:text-orange-400 transition-colors duration-300">
                                {String(utility.id).padStart(2, '0')}
                            </div>

                            {/* Icon Container */}
                            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-orange-50 border border-orange-100 group-hover:bg-orange-100 transition-colors duration-300">
                                {utility.icon}
                            </div>

                            {/* Content */}
                            <div>
                                <h3 className="text-base font-semibold text-gray-900 mb-2 group-hover:text-orange-600 transition-colors duration-300">
                                    {utility.title}
                                </h3>
                                <p className="text-gray-600 text-sm leading-relaxed group-hover:text-gray-700 transition-colors duration-300">
                                    {utility.description}
                                </p>
                            </div>

                            {/* Arrow indicator */}
                            <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <svg
                                    className="w-4 h-4 text-orange-500 group-hover:translate-x-0.5 transition-transform"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                </svg>
                            </div>
                        </a>
                    ))}
                </div>

                {/* Divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent mb-12"></div>
            </div>
        </div>
    );
}

export default Utilities;