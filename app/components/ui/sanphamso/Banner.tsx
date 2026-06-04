'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';

type BannerItem = {
    _id: string;
    imageUrl: string;
    title?: string;
    link?: string;
};

export default function BannerSps() {
    const [banners, setBanners] = useState<BannerItem[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        let mounted = true;
        async function fetchBanners() {
            try {
                const res = await fetch('/api/banner-mmo');
                const json = await res.json();
                if (mounted && json?.success && Array.isArray(json.data)) {
                    const items: BannerItem[] = (json.data as unknown[]).map((b) => {
                        const obj = b as Record<string, unknown>;
                        return {
                            _id: String(obj._id),
                            imageUrl: String(obj.imageUrl || ''),
                            title: typeof obj.title === 'string' ? obj.title : undefined,
                            link: typeof obj.link === 'string' ? obj.link : undefined,
                        } as BannerItem;
                    });
                    setBanners(items.filter(i => i.imageUrl));
                }
            } catch (err) {
                console.error('Lỗi khi lấy banners:', err);
            }
        }

        fetchBanners();
        return () => {
            mounted = false;
        };
    }, []);

    const images = banners.map(b => b.imageUrl);

    useEffect(() => {
        if (images.length === 0) return;
        const interval = setInterval(() => {
            setCurrentIndex(prev => (prev + 1) % images.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [images.length]);

    // Reset index if banners count changes
    useEffect(() => {
        if (images.length === 0) {
            setCurrentIndex(0);
        } else if (currentIndex >= images.length) {
            setCurrentIndex(0);
        }
    }, [images.length, currentIndex]);

    // Only render when we have banners
    if (banners.length === 0) return null;

    const currentBanner = banners[currentIndex] || banners[0];

    return (
        <div className="relative w-full h-88 md:h-96 bg-gray-200 rounded-lg overflow-hidden mb-8 py-2 md:py-0">
            {currentBanner.link ? (
                <a href={currentBanner.link} target="_blank" rel="noopener noreferrer" className="block relative w-full h-full">
                    <Image
                        src={currentBanner.imageUrl}
                        alt={currentBanner.title || `Banner ${currentIndex + 1}`}
                        fill
                        sizes="100vw"
                        className="object-contain md:object-cover transition-opacity duration-500"
                        priority={currentIndex === 0}
                    />
                </a>
            ) : (
                <div className="relative w-full h-full">
                    <Image
                        src={currentBanner.imageUrl}
                        alt={currentBanner.title || `Banner ${currentIndex + 1}`}
                        fill
                        sizes="100vw"
                        className="object-contain md:object-cover transition-opacity duration-500"
                        priority={currentIndex === 0}
                    />
                </div>
            )}

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {banners.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all ${index === currentIndex ? 'bg-white w-6' : 'bg-white bg-opacity-60'}`}
                    />
                ))}
            </div>
        </div>
    );
}