'use client';
import { FileText, Download, Music, QrCode, BarChart3, Subtitles, Gamepad2, BotMessageSquare, LayoutGrid, Link2, ArrowUpRight, Wrench } from 'lucide-react';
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
            icon: <FileText size={28} className="text-orange-500" />,
            title: 'ĐÁNH GIÁ CV TỪ CHUYÊN GIA và AI',
            description: 'Đánh giá và cải thiện CV của bạn với chuyên gia hàng đầu trong ngành',
            link: '/tien-ich/cv-review',
            isMaintenance: true,
        },
        {
            id: 2,
            category: 'Hồ sơ & phân tích - AI',
            icon: <BarChart3 size={28} className="text-orange-500" />,
            title: 'PHÂN TÍCH JD (JOB DESCRIPTION) - AI',
            description: 'Phân tích và đánh giá mô tả công việc để hiểu rõ yêu cầu và cơ hội',
            link: '/tien-ich/jd-analysis',
            isMaintenance: true,
        },
        {
            id: 3,
            category: 'Hồ sơ & phân tích - AI',
            icon: <Link2 size={28} className="text-orange-500" />,
            title: 'TỰ ĐỘNG RẢI LINK SHOPEE AFFILIATE - AI',
            description: 'Dán link affiliate Shopee, hệ thống sẽ tự động rải link trên nhiều nền tảng giúp tăng lượt click',
            link: '/tien-ich/auto-link',
        },
        {
            id: 4,
            category: 'Tải xuống & nội dung',
            icon: <Download size={28} className="text-orange-500" />,
            title: 'TẢI VIDEO TỪ LINK',
            description: 'Công cụ tải video nhanh chóng và dễ dàng từ các nền tảng phổ biến như Facebook, TikTok...',
            link: '/tien-ich/download-videos',
        },
        {
            id: 5,
            category: 'Tải xuống & nội dung',
            icon: <Music size={28} className="text-orange-500" />,
            title: 'TẢI AUDIO TỪ VIDEO',
            description: 'Trích xuất audio chất lượng cao từ video một cách dễ dàng và nhanh chóng',
            link: '/tien-ich/audio-extraction',

        },
        {
            id: 6,
            category: 'Tải xuống & nội dung',
            icon: <Subtitles size={28} className="text-orange-500" />,
            title: 'TẠO SCRIPT TỪ VIDEO',
            description: 'Dán link video để tự động tải audio và chuyển lời thoại thành văn bản',
            link: '/tien-ich/clipScript',
            isMaintenance: true,
        },
        {
            id: 7,
            category: 'Công cụ nhanh',
            icon: <Link2 size={28} className="text-orange-500" />,
            title: 'RÚT GỌN LINK',
            description: 'Rút gọn đường dẫn dài thành liên kết ngắn gọn, dễ chia sẻ và dễ nhớ',
            link: '/tien-ich/short-link',
        },
        {
            id: 8,
            category: 'Công cụ nhanh',
            icon: <QrCode size={28} className="text-orange-500" />,
            title: 'TẠO QR CODE',
            description: 'Tạo mã QR chuyên nghiệp cho liên kết, văn bản và thông tin liên hệ',
            link: '/tien-ich/qr-code-create',
        },
        // {
        //     id: 9,
        //     category: 'Công cụ nhanh',
        //     icon: <Images size={28} className="text-orange-500" />,
        //     title: 'TẢI ẢNH TỰ CHỌN TỪ TIKTOK',
        //     description: 'Dán link TikTok và chọn từng ảnh/video muốn tải về để lưu trữ nhanh chóng',
        //     link: '/tien-ich/tiktok-image-select',
        // },
        {
            id: 10,
            category: 'Mua thẻ & dịch vụ',
            icon: <Gamepad2 size={28} className="text-orange-500" />,
            title: 'MUA THẺ GAME VÀ DỊCH VỤ',
            description: 'Mua thẻ game và dịch vụ trực tuyến với giá cả cạnh tranh và giao hàng nhanh chóng',
            link: 'https://www.anbi.vn/product/san-pham-so/category/Th%E1%BA%BB%20Game',
        },
        {
            id: 11,
            category: 'Công cụ nhanh',
            icon: <LayoutGrid size={28} className="text-orange-500" />,
            title: 'MULTI TAB',
            description: 'Mở và quản lý nhiều tab trong cùng một giao diện để xem nội dung song song',
            link: '/tien-ich/multi-tab',
        },
        {
            id: 12,
            category: 'Công cụ nhanh',
            icon: <BotMessageSquare size={28} className="text-orange-500" />,
            title: 'LẤY BÌNH LUẬN VIDEO',
            description: 'Xem thông tin video và lấy bình luận, phản hồi từ YouTube hoặc TikTok',
            link: '/tien-ich/comment',
        },
    ];

    const utilitiesBySection = utilitySections
        .map((section) => ({
            section,
            items: utilities.filter((utility) => utility.category === section),
        }))
        .filter(({ items }) => items.length > 0);

    return (
        <div className="min-h-screen bg-gray-50/60">
            <NotifiMMO />
            <HeaderMMO />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                {/* Header Section */}
                <div className="mb-12 sm:mb-16">
                    <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-600 mb-5">
                        <Wrench size={14} />
                        Bộ công cụ hỗ trợ
                    </div>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
                        Tiện ích nổi bật
                    </h1>
                    <p className="text-gray-500 text-base leading-relaxed max-w-2xl">
                        Khám phá các công cụ và dịch vụ hữu ích để nâng cao trải nghiệm của bạn trên nền tảng
                    </p>
                </div>

                {/* Utilities Sections */}
                <div className="space-y-14">
                    {utilitiesBySection.map(({ section, items }) => (
                        <section key={section}>
                            <div className="flex items-center gap-3 mb-5">
                                <span className="h-6 w-1.5 rounded-full bg-linear-to-b from-orange-500 to-orange-300" />
                                <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{section}</h2>
                                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500">
                                    {items.length}
                                </span>
                                <div className="h-px flex-1 bg-gray-200" />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {items.map((utility) => (
                                    <a
                                        key={utility.id}
                                        href={utility.link}
                                        onClick={(e) => {
                                            if (utility.isMaintenance) {
                                                e.preventDefault();
                                            }
                                        }}
                                        aria-disabled={utility.isMaintenance ? true : undefined}
                                        className={`group relative flex flex-col rounded-2xl border p-5 transition-all duration-300 ${utility.isMaintenance
                                            ? 'cursor-not-allowed border-gray-200 bg-gray-100/70'
                                            : 'border-gray-200 bg-white hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/10'
                                            }`}
                                    >
                                        {utility.isMaintenance && (
                                            <div className="absolute right-4 top-4 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                                                Bảo trì
                                            </div>
                                        )}

                                        <div
                                            className={`mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${utility.isMaintenance
                                                ? 'bg-gray-200'
                                                : 'bg-orange-50 group-hover:bg-orange-500 [&_svg]:transition-colors [&_svg]:duration-300 group-hover:[&_svg]:text-white'
                                                }`}
                                        >
                                            {utility.icon}
                                        </div>

                                        <h3 className="mb-1.5 text-sm font-bold leading-snug text-gray-900 transition-colors duration-300 group-hover:text-orange-600 pr-2">
                                            {utility.title}
                                        </h3>
                                        <p className="text-xs leading-relaxed text-gray-500 grow">
                                            {utility.description}
                                        </p>

                                        {!utility.isMaintenance && (
                                            <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-orange-500 opacity-0 -translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
                                                Sử dụng ngay
                                                <ArrowUpRight size={14} />
                                            </div>
                                        )}
                                    </a>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Utilities;