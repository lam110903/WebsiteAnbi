'use client';
import React, { useEffect, useState } from 'react';

export default function ZaloWidget() {
    const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0123456789');

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                const zalo = data?.zaloLink || data?.socials?.zalo || data?.zalo || data?.zaloNumber;
                if (zalo) {
                    const href = /^https?:\/\//.test(zalo) ? zalo : `https://zalo.me/${String(zalo).replace(/[^0-9+]/g, '')}`;
                    setZaloHref(href);
                }
            } catch (err) {
                console.error('Load site settings for Zalo failed', err);
            }
        })();
        return () => { mounted = false; };
    }, []);

    return (
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end gap-4">
            {/* Tooltip (Ẩn trên mobile, hiện khi hover trên desktop) */}
            <span className="hidden md:block bg-white text-blue-600 text-sm font-semibold px-3 py-1 rounded-lg shadow-md border border-blue-100 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-x-2">
                Chat với chúng tôi
            </span>

            <a
                href={zaloHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở chat Zalo"
                className="group relative flex items-center justify-center w-14 h-14 md:w-16 md:h-16 bg-[#0068ff] rounded-full shadow-[0_8px_30px_rgb(0,104,255,0.4)] transition-all duration-300 hover:scale-110 active:scale-95"
            >
                {/* Hiệu ứng vòng tròn lan tỏa (Ping Animation) */}
                <span className="absolute animate-ping inline-flex h-full w-full rounded-full bg-[#0068ff] opacity-75"></span>

                {/* Vòng bo viền trắng nhẹ */}
                <span className="absolute inset-0 rounded-full border-2 border-white/20 scale-100 group-hover:scale-110 transition-transform duration-500"></span>

                {/* Logo Zalo */}
                <img
                    src="/zalo.png"
                    alt="Zalo Contact"
                    className="relative w-8 h-8 md:w-10 md:h-10 z-10 object-contain"
                />

                {/* Chấm đỏ thông báo nhỏ (tạo cảm giác có tin nhắn mới, tăng tỷ lệ click) */}
                <span className="absolute top-0 right-0 flex h-4 w-4 z-20">
                    <span className="animate-bounce absolute inline-flex h-full w-full rounded-full bg-red-500"></span>
                </span>
            </a>

            {/* CSS bổ sung để nút trông "mượt" hơn */}
            <style jsx>{`
                @keyframes pulse-border {
                    0% { transform: scale(1); opacity: 1; }
                    100% { transform: scale(1.5); opacity: 0; }
                }
            `}</style>
        </div>
    );
}