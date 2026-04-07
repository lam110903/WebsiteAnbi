'use client';
import { Megaphone } from 'lucide-react';

function NotifiMMO() {
    const notices = [
        'Bảo vệ người dùng 100%.',
        'Kiểm duyệt mua và bán sản phẩm: Các sản phẩm trong hệ thống đã được Anbi kiểm duyệt an toàn !',
        'Cảnh báo lừa đảo: Tuyệt đối không giao dịch ngoài hệ thống Trung Gian!',
        'CHÀO MỪNG BẠN ĐẾN VỚI DIỄN ĐÀN MMO.',
    ];

    return (
        <div className="relative w-full overflow-hidden border-y border-orange-200 bg-linear-to-r from-orange-50 via-white to-orange-100 text-slate-800 shadow-[0_8px_28px_rgba(251,146,60,0.2)]">
            <div className="mx-auto flex h-12 w-full max-w-350 items-center gap-2 px-2 sm:gap-3 sm:px-3">
                <div className="z-10 flex h-9 items-center rounded-r-xl border-r border-orange-300/70 bg-linear-to-r from-orange-600 to-amber-500 px-3 shadow-[8px_0_18px_rgba(234,88,12,0.24)] md:px-4">
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.08em] text-white md:text-xs">
                        <Megaphone size={14} className="animate-pulse" />
                        Tin mới
                    </span>
                </div>

                <div className="group relative min-w-0 flex-1 overflow-hidden">
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-orange-50 via-orange-50/70 to-transparent sm:w-10"></div>
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-orange-100 via-orange-100/70 to-transparent sm:w-10"></div>

                    <div className="notifi-marquee flex w-max min-w-full items-center gap-8 whitespace-nowrap text-xs font-semibold text-slate-700 sm:text-sm">
                        {[...notices, ...notices].map((item, index) => (
                            <span key={`${item}-${index}`} className="inline-flex items-center gap-2">
                                <span className="text-[10px] text-orange-500">●</span>
                                <span>{item}</span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            <style jsx>{`
                .notifi-marquee {
                    animation: forum-marquee 30s linear infinite;
                    will-change: transform;
                }

                .group:hover .notifi-marquee {
                    animation-play-state: paused;
                }

                @keyframes forum-marquee {
                    0% {
                        transform: translateX(0);
                    }
                    100% {
                        transform: translateX(-50%);
                    }
                }

                @media (max-width: 640px) {
                    .notifi-marquee {
                        animation-duration: 24s;
                    }
                }
            `}</style>
        </div>
    );
}

export default NotifiMMO;