'use client';
import React, { useEffect, useState } from 'react';

export default function ZaloPage() {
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
                    // If it's just a number, build a zalo.me link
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
        <div className="flex flex-col items-center justify-center min-h-screen py-2 bg-gray-100">
            <h1 className="text-4xl font-bold mb-4">Trang của bạn</h1>
            <p className="text-lg text-gray-600">Nội dung chính của website nằm ở đây.</p>

            {/* Zalo Float Button */}
            <div className="fixed bottom-6 right-6 z-50">
                <a
                    href={zaloHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative flex items-center justify-center w-14 h-14 bg-[#0068ff] rounded-full shadow-lg hover:scale-110 transition-transform duration-300 group"
                >
                    {/* Hiệu ứng sóng lan tỏa (tùy chọn) */}
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#0068ff] opacity-75 animate-ping"></span>

                    {/* Icon Zalo */}
                    <img
                        src="/zalo%20(1).png" // Đảm bảo bạn có icon Zalo trong thư mục public (space encoded)
                        alt="Zalo Contact"
                        className="relative w-8 h-8 z-10"
                    />

                    {/* Tooltip khi di chuột vào */}
                    <span className="absolute right-full mr-3 px-3 py-1 bg-white text-blue-600 text-sm font-semibold rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
                        Chat với chúng tôi
                    </span>
                </a>
            </div>
        </div>
    );
}