'use client';
import { FileText, Download, Music, QrCode, BarChart3, Subtitles, Gamepad2, BotMessageSquare, LayoutGrid, Link2, Images } from 'lucide-react';
import HeaderMMO from '../components/ui/forum/HeaderMMO';
import NotifiMMO from '../components/ui/forum/NotifiMMO';

interface Utility {
    id: number;
    category: string;
    icon: React.ReactNode;
    title: string;
    description: string;
    link: string;
    isMaintenance?: boolean;
}

const utilitySections = [
    'Hồ sơ & phân tích - AI',
    'Tải xuống & nội dung',
    'Mua thẻ & dịch vụ',
    'Công cụ nhanh',
];

function Utilities() {
    const utilities: Utility[] = [
        {
            id: 1,
            category: 'Hồ sơ & phân tích - AI',
            icon: <FileText size={36} className="text-orange-500" />,
            title: 'ĐÁNH GIÁ CV TỪ CHUYÊN GIA và AI',
            description: 'Đánh giá và cải thiện CV của bạn với chuyên gia hàng đầu trong ngành',
            link: '/tien-ich/cv-review',
            isMaintenance: true,
        },
        {
            id: 2,
            category: 'Hồ sơ & phân tích - AI',
            icon: <BarChart3 size={36} className="text-orange-500" />,
            title: 'PHÂN TÍCH JD (JOB DESCRIPTION) - AI',
            description: 'Phân tích và đánh giá mô tả công việc để hiểu rõ yêu cầu và cơ hội',
            link: '/tien-ich/jd-analysis',
            isMaintenance: true,
        },
        {
            id: 3,
            category: 'Hồ sơ & phân tích - AI',
            icon: <Link2 size={36} className="text-orange-500" />,
            title: 'TỰ ĐỘNG RẢI LINK SHOPEE AFFILIATE - AI',
            description: 'Dán link affiliate Shopee, hệ thống sẽ tự động rải link trên nhiều nền tảng giúp tăng lượt click',
            link: '/tien-ich/auto-link',
        },
        {
            id: 4,
            category: 'Tải xuống & nội dung',
            icon: <Download size={36} className="text-orange-500" />,
            title: 'TẢI VIDEO TỪ LINK',
            description: 'Công cụ tải video nhanh chóng và dễ dàng từ các nền tảng phổ biến như Facebook, TikTok...',
            link: '/tien-ich/download-videos',
        },
        {
            id: 5,
            category: 'Tải xuống & nội dung',
            icon: <Music size={36} className="text-orange-500" />,
            title: 'TẢI AUDIO TỪ VIDEO',
            description: 'Trích xuất audio chất lượng cao từ video một cách dễ dàng và nhanh chóng',
            link: '/tien-ich/audio-extraction',

        },
        {
            id: 6,
            category: 'Tải xuống & nội dung',
            icon: <Subtitles size={36} className="text-orange-500" />,
            title: 'TẠO SCRIPT TỪ VIDEO',
            description: 'Dán link video để tự động tải audio và chuyển lời thoại thành văn bản',
            link: '/tien-ich/clipScript',
            isMaintenance: true,
        },
        {
            id: 7,
            category: 'Công cụ nhanh',
            icon: <Link2 size={36} className="text-orange-500" />,
            title: 'RÚT GỌN LINK',
            description: 'Rút gọn đường dẫn dài thành liên kết ngắn gọn, dễ chia sẻ và dễ nhớ',
            link: '/tien-ich/short-link',
        },
        {
            id: 8,
            category: 'Công cụ nhanh',
            icon: <QrCode size={36} className="text-orange-500" />,
            title: 'TẠO QR CODE',
            description: 'Tạo mã QR chuyên nghiệp cho liên kết, văn bản và thông tin liên hệ',
            link: '/tien-ich/qr-code-create',
        },
        // {
        //     id: 9,
        //     category: 'Công cụ nhanh',
        //     icon: <Images size={36} className="text-orange-500" />,
        //     title: 'TẢI ẢNH TỰ CHỌN TỪ TIKTOK',
        //     description: 'Dán link TikTok và chọn từng ảnh/video muốn tải về để lưu trữ nhanh chóng',
        //     link: '/tien-ich/tiktok-image-select',
        // },
        {
            id: 10,
            category: 'Mua thẻ & dịch vụ',
            icon: <Gamepad2 size={36} className="text-orange-500" />,
            title: 'MUA THẺ GAME VÀ DỊCH VỤ',
            description: 'Mua thẻ game và dịch vụ trực tuyến với giá cả cạnh tranh và giao hàng nhanh chóng',
            link: 'https://www.anbi.vn/product/san-pham-so/category/Th%E1%BA%BB%20Game',
        },
        {
            id: 11,
            category: 'Công cụ nhanh',
            icon: <LayoutGrid size={36} className="text-orange-500" />,
            title: 'MULTI TAB',
            description: 'Mở và quản lý nhiều tab trong cùng một giao diện để xem nội dung song song',
            link: '/tien-ich/multi-tab',
        },
    ];

    const utilitiesBySection = utilitySections.map((section) => ({
        section,
        items: utilities.filter((utility) => utility.category === section),
    }));

    let displayNumber = 0;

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

                {/* Utilities Sections */}
                <div className="space-y-12 mb-16">
                    {utilitiesBySection.map(({ section, items }) => (
                        <section key={section} className="space-y-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900 sm:text-xl">{section}</h2>
                                    <p className="text-sm text-gray-500">{items.length} tiện ích</p>
                                </div>
                                <div className="h-px flex-1 bg-linear-to-r from-orange-200 to-transparent" />
                            </div>

                            <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                                {items.map((utility) => {
                                    displayNumber += 1;

                                    return (
                                        <a
                                            key={utility.id}
                                            href={utility.link}
                                            onClick={(e) => {
                                                if (utility.isMaintenance) {
                                                    e.preventDefault();
                                                }
                                            }}
                                            aria-disabled={utility.isMaintenance ? true : undefined}
                                            className={`group relative rounded-xl border p-6 transition-all duration-300 ${utility.isMaintenance
                                                ? 'cursor-not-allowed border-gray-300 bg-gray-100 opacity-80'
                                                : 'border-orange-400 bg-white hover:border-orange-500 hover:shadow-md'
                                                }`}
                                        >
                                            <div className="absolute top-4 right-4 text-lg font-semibold text-gray-400 group-hover:text-orange-400 transition-colors duration-300">
                                                {String(displayNumber).padStart(2, '0')}
                                            </div>

                                            {utility.isMaintenance && (
                                                <div className="absolute left-4 top-4 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                                                    Đang bảo trì
                                                </div>
                                            )}

                                            <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-lg border transition-colors duration-300 ${utility.isMaintenance
                                                ? 'border-gray-300 bg-gray-200'
                                                : 'border-orange-100 bg-orange-50 group-hover:bg-orange-100'
                                                }`}>
                                                {utility.icon}
                                            </div>

                                            <div>
                                                <h3 className="mb-2 text-base font-semibold text-gray-900 transition-colors duration-300 group-hover:text-orange-600">
                                                    {utility.title}
                                                </h3>
                                                <p className="text-sm leading-relaxed text-gray-600 transition-colors duration-300 group-hover:text-gray-700">
                                                    {utility.description}
                                                </p>
                                            </div>

                                            <div className="absolute bottom-4 right-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                                                <svg
                                                    className="h-4 w-4 text-orange-500 transition-transform group-hover:translate-x-0.5"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </div>
                                        </a>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>

                {/* Divider */}
                <div className="h-px bg-linear-to-r from-transparent via-gray-200 to-transparent mb-12"></div>
            </div>
        </div>
    );
}

export default Utilities;