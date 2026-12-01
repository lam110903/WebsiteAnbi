"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export interface BannerItem {
    url: string;
    urlMobile?: string;
    urlTablet?: string;
    alt?: string;
    link?: string;
    order?: number;
}

const FALLBACK_BANNERS: BannerItem[] = [
    {
        url: "/logo2.webp",
        alt: "Banner chính AnBi",
        link: "/services/design-web",
    },
];

function sortBanners(items: BannerItem[]) {
    return [...items].sort((left, right) => {
        const leftOrder = typeof left.order === 'number' ? left.order : Number.MAX_SAFE_INTEGER;
        const rightOrder = typeof right.order === 'number' ? right.order : Number.MAX_SAFE_INTEGER;
        return leftOrder - rightOrder;
    });
}

export default function Banner() {
    const [banners, setBanners] = useState<BannerItem[]>(FALLBACK_BANNERS);
    const [index, setIndex] = useState(0);
    const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
    const BLUR_DATA_URL = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6'><rect width='100%' height='100%' fill='%23f3f4f6'/></svg>";


    useEffect(() => {
        const controller = new AbortController();
        // Lấy danh sách banner từ API, fallback về ảnh local nếu có lỗi
        const fetchBanners = async () => {
            try {
                const res = await fetch('/api/banners', { signal: controller.signal });
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data.banners) && data.banners.length > 0) {
                    setBanners(sortBanners(data.banners));
                }
            } catch {
                // Keep fallback banners on network failure
            }
        };
        fetchBanners();
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (banners.length === 0) return;
        const timer = setInterval(() => {
            setIndex(i => (i + 1) % banners.length);
        }, 3000);
        return () => clearInterval(timer);
    }, [banners]);

    useEffect(() => {
        if (index >= banners.length) {
            setIndex(0);
        }
    }, [index, banners.length]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const updateViewport = () => {
            if (window.innerWidth < 768) {
                setViewport('mobile');
                return;
            }
            if (window.innerWidth < 1280) {
                setViewport('tablet');
                return;
            }
            setViewport('desktop');
        };

        updateViewport();
        window.addEventListener('resize', updateViewport);
        return () => window.removeEventListener('resize', updateViewport);
    }, []);

    // Preload the first banner image and warm the browser cache for smoother swap
    useEffect(() => {
        if (typeof window === 'undefined' || banners.length === 0) return;
        const first = banners[0];
        if (first && first.url) {
            const img = new window.Image();
            img.src = first.url;
        }
        // Also warm the next image for smoother transitions.
        banners.slice(1, 2).forEach(b => {
            if (b && b.url) {
                const i = new window.Image();
                i.src = b.url;
            }
        });
    }, [banners]);

    const currentBanner = banners[index] ?? banners[0] ?? FALLBACK_BANNERS[0];
    const currentSrc = viewport === 'mobile'
        ? (currentBanner.urlMobile || currentBanner.url)
        : viewport === 'tablet'
            ? (currentBanner.urlTablet || currentBanner.url)
            : currentBanner.url;

    const imageNode = (
        <Image
            src={currentSrc}
            alt={currentBanner.alt || "Banner AnBi"}
            fill
            className="object-contain"
            sizes="100vw"
            priority
            loading="eager"
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
        />
    );

    return (
        <div className="relative w-full h-80 md:h-132.5 overflow-hidden flex items-center justify-center -mt-6">
            <div className="absolute top-0 left-0 w-full h-full z-10">
                {currentBanner.link ? (
                    <Link href={currentBanner.link} className="block w-full h-full" aria-label={currentBanner.alt || "Banner"}>
                        {imageNode}
                    </Link>
                ) : (
                    imageNode
                )}
            </div>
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
        </div>
    );
}


