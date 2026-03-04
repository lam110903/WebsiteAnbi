"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

export interface BannerItem {
    url: string;
    alt?: string;
    link?: string;
}

export const orangeWords = ["Công Việc", "Học Tập", "Hệ Thống", "Mở Rộng", "Phát Triển"];

export default function Banner() {
    const [banners, setBanners] = useState<BannerItem[]>([]);
    const [index, setIndex] = useState(0);
    const BLUR_DATA_URL = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6'><rect width='100%' height='100%' fill='%23f3f4f6'/></svg>";


    useEffect(() => {
        // Lấy danh sách banner từ API
        const fetchBanners = async () => {
            try {
                const res = await fetch('/api/banners');
                const data = await res.json();
                if (data.banners) setBanners(data.banners);
            } catch (err) {
                console.error('Lỗi lấy banner:', err);
            }
        };
        fetchBanners();
    }, []);

    useEffect(() => {
        if (banners.length === 0) return;
        const timer = setInterval(() => {
            setIndex(i => (i + 1) % banners.length);
        }, 2000);
        return () => clearInterval(timer);
    }, [banners]);

    // Preload the first banner image and warm the browser cache for smoother swap
    useEffect(() => {
        if (typeof window === 'undefined' || banners.length === 0) return;
        const first = banners[0];
        if (first && first.url) {
            const img = new window.Image();
            img.src = first.url;
        }
        // also start preloading others lightly (non-blocking)
        banners.slice(1, 4).forEach(b => {
            if (b && b.url) {
                const i = new window.Image();
                i.src = b.url;
            }
        });
    }, [banners]);
    // Animated orange text index
    const [orangeIndex, setOrangeIndex] = useState(0);
    useEffect(() => {
        const timer = setTimeout(() => {
            setOrangeIndex(i => (i + 1) % orangeWords.length);
        }, 1200);
        return () => clearTimeout(timer);
    }, [orangeIndex]);

    return (
        <div className="relative w-full h-80 md:h-[530px] overflow-hidden flex items-center justify-center -mt-6">
            {banners.map((banner, i) => (
                <div
                    key={banner.url + i}
                    onClick={() => banner.link && (window.location.href = banner.link)}
                    className={`absolute top-0 left-0 w-full h-full transition-opacity duration-700 ${i === index ? 'opacity-100 z-10' : 'opacity-0 z-0'} ${banner.link ? 'cursor-pointer' : ''}`}
                >
                    <Image
                        src={banner.url}
                        alt={banner.alt || `Banner ${i + 1}`}
                        fill
                        className="object-contain"
                        sizes="100vw"
                        priority={i === index}
                        loading={i === index ? 'eager' : 'lazy'}
                        placeholder="blur"
                        blurDataURL={BLUR_DATA_URL}
                    />
                </div>
            ))}
            {/* Headline and buttons */}
            <div className="relative z-20 w-full flex flex-col items-center justify-center">
                <div className="mt-8 mb-6 flex flex-col items-center">
                </div>
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                {banners.map((_, i) => (
                    <span key={i} className={`w-3 h-3 rounded-full ${i === index ? 'bg-yellow-500' : 'bg-white'} border border-yellow-500 transition-all`}></span>
                ))}
            </div>
            <style jsx>{`
                @keyframes fadeIn {
                    0% { opacity: 0; transform: translateY(10px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.7s;
                }
                @keyframes blink {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0; }
                }
                .animate-blink {
                    animation: blink 1s step-end infinite;
                }
            `}</style>
        </div>
    );
}


