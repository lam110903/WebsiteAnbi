'use client';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';

interface SelectedImage {
    imageId: string;
    imageUrl: string;
    link: string;
    displayOrder: number;
}

interface ShopImage {
    _id: string;
    name: string;
    imageUrl: string;
    description?: string;
    cloudinaryPublicId: string;
    category?: string;
    displayOrder?: number;
    isActive?: boolean;
}

function Banner() {
    const [bannerItems, setBannerItems] = useState<SelectedImage[]>([]);
    const [index, setIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const BLUR_DATA_URL = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6'><rect width='100%' height='100%' fill='%23f3f4f6'/></svg>";
    const timeoutRef = useRef<number | null>(null);
    const hoverRef = useRef(false);

    // Prefetch next image: add a preload <link> and create an Image to populate the browser cache
    const preloadNextImage = useCallback((nextIndex: number) => {
        if (bannerItems.length === 0 || typeof window === 'undefined') return;
        const nextItem = bannerItems[nextIndex % bannerItems.length];
        if (!nextItem?.imageUrl) return;
        const href = nextItem.imageUrl;

        // Add a <link rel="preload" as="image"> if not already added
        try {
            const exists = document.querySelector(`link[rel="preload"][href="${href}"]`);
            if (!exists) {
                const link = document.createElement('link');
                link.rel = 'preload';
                link.as = 'image';
                link.href = href;
                link.setAttribute('data-banner-preload', 'true');
                document.head.appendChild(link);
            }
        } catch (error) {
            void error;
        }

        // Also create an Image instance to warm the cache
        try {
            const img = new globalThis.Image();
            img.src = href;
        } catch (error) {
            void error;
        }
    }, [bannerItems]);

    // Fetch selected images from API
    useEffect(() => {
        const fetchSelectedImages = async () => {
            try {
                // Fetch all shop images
                const shopResponse = await fetch('/api/shop-images');
                if (!shopResponse.ok) {
                    console.warn('Failed to fetch shop images');
                    setLoading(false);
                    return;
                }

                const shopResult = await shopResponse.json();
                const allShopImages = shopResult.data || [];

                if (!Array.isArray(allShopImages) || allShopImages.length === 0) {
                    console.warn('No shop images available');
                    setLoading(false);
                    return;
                }

                // Try to fetch selected image IDs
                let selectedData: SelectedImage[] = [];
                try {
                    const selectedResponse = await fetch('/api/selected-shop-images');
                    if (selectedResponse.ok) {
                        const selectedResult = await selectedResponse.json();
                        selectedData = selectedResult.data || [];
                    }
                } catch (error) {
                    console.warn('Failed to fetch selected images, will show all shop images', error);
                }

                // If no selected images, use all shop images sorted by displayOrder
                let itemsToDisplay: SelectedImage[] = [];
                if (selectedData.length > 0) {
                    // Create a map of imageId to image for quick lookup
                    const imageMap: Record<string, ShopImage> = {};
                    allShopImages.forEach((img: ShopImage) => {
                        imageMap[img._id] = img;
                    });

                    // Map selected images with their full data including links
                    itemsToDisplay = selectedData
                        .sort((a: SelectedImage, b: SelectedImage) => a.displayOrder - b.displayOrder)
                        .map((item: SelectedImage) => {
                            const img = imageMap[item.imageId];
                            return img ? {
                                imageId: item.imageId,
                                imageUrl: img.imageUrl,
                                link: item.link || '',
                                displayOrder: item.displayOrder
                            } : null;
                        })
                        .filter((item): item is SelectedImage => item !== null);
                } else {
                    // If no selection, use all shop images
                    itemsToDisplay = allShopImages
                        .sort((a: ShopImage, b: ShopImage) => (a.displayOrder || 0) - (b.displayOrder || 0))
                        .map((img: ShopImage) => ({
                            imageId: img._id,
                            imageUrl: img.imageUrl,
                            link: '',
                            displayOrder: img.displayOrder || 0
                        }));
                }

                if (itemsToDisplay.length > 0) {
                    setBannerItems(itemsToDisplay);
                    console.log(`Displaying ${itemsToDisplay.length} banner images`);

                    // Preload first two images immediately (use itemsToDisplay directly)
                    if (typeof window !== 'undefined') {
                        const toPreload = [0, 1];
                        toPreload.forEach((i) => {
                            const it = itemsToDisplay[i % itemsToDisplay.length];
                            if (!it || !it.imageUrl) return;
                            const href = it.imageUrl;
                            try {
                                const exists = document.querySelector(`link[rel="preload"][href="${href}"]`);
                                if (!exists) {
                                    const link = document.createElement('link');
                                    link.rel = 'preload';
                                    link.as = 'image';
                                    link.href = href;
                                    link.setAttribute('data-banner-preload', 'true');
                                    document.head.appendChild(link);
                                }
                            } catch (error) { void error; }
                            try { const img = new globalThis.Image(); img.src = href; } catch (error) { void error; }
                        });
                    }
                } else {
                    console.warn('No valid banner items found');
                }
            } catch (error) {
                console.error('Failed to fetch images:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSelectedImages();
    }, []);

    useEffect(() => {
        const clear = () => {
            if (timeoutRef.current) {
                window.clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }
        };

        const tick = () => {
            if (!hoverRef.current && bannerItems.length > 0) {
                setIndex((prevIndex) => {
                    const newIndex = (prevIndex + 1) % bannerItems.length;
                    // Preload next image when advancing
                    preloadNextImage((newIndex + 1) % bannerItems.length);
                    return newIndex;
                });
            }
            timeoutRef.current = window.setTimeout(tick, 5000);
        };

        if (bannerItems.length > 0) {
            timeoutRef.current = window.setTimeout(tick, 5000);
        }
        return () => clear();
    }, [bannerItems, preloadNextImage]);

    // When index changes, ensure next image is preloaded quickly
    useEffect(() => {
        if (bannerItems.length > 0) {
            preloadNextImage((index + 1) % bannerItems.length);
        }
    }, [index, bannerItems, preloadNextImage]);

    const prev = () => {
        const newIndex = (index - 1 + bannerItems.length) % bannerItems.length;
        setIndex(newIndex);
        preloadNextImage((newIndex + 1) % bannerItems.length);
    };

    const next = () => {
        const newIndex = (index + 1) % bannerItems.length;
        setIndex(newIndex);
        preloadNextImage((newIndex + 1) % bannerItems.length);
    };

    const handleImageClick = () => {
        const currentItem = bannerItems[index];
        if (currentItem?.link) {
            window.open(currentItem.link, '_blank');
        }
    };

    return (
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-4">
            {loading ? (
                <div className="relative rounded-md overflow-hidden bg-gray-100 h-32 md:h-48 lg:h-56 flex items-center justify-center">
                    <p className="text-gray-600">⏳ Đang tải...</p>
                </div>
            ) : bannerItems.length === 0 ? (
                <div className="relative rounded-md overflow-hidden bg-gray-100 h-32 md:h-48 lg:h-56 flex items-center justify-center">
                    <p className="text-gray-600">❌ Không có ảnh nào</p>
                </div>
            ) : (
                <div
                    className="relative rounded-md overflow-hidden bg-gray-100"
                    onMouseEnter={() => (hoverRef.current = true)}
                    onMouseLeave={() => (hoverRef.current = false)}
                >
                    {/* Track */}
                    <div
                        className="flex transition-transform duration-500 ease-in-out"
                        style={{ width: `${bannerItems.length * 100}%`, transform: `translateX(-${index * (100 / bannerItems.length)}%)` }}
                    >
                        {bannerItems.map((item, i) => (
                            <div
                                key={i}
                                className={`flex-shrink-0 relative h-32 md:h-48 lg:h-56 group ${item.link ? 'cursor-pointer' : ''}`}
                                style={{ width: `${100 / bannerItems.length}%` }}
                                onClick={index === i ? handleImageClick : undefined}
                            >
                                <Image
                                    src={item.imageUrl}
                                    alt={`banner-${i}`}
                                    fill
                                    className="object-cover"
                                    // mark only the first image as priority to avoid multiple priority marks
                                    priority={i === 0}
                                    // Only set loading when not priority (avoid priority + lazy warning)
                                    {...(i === 0 ? {} : { loading: i === index ? 'eager' : 'lazy' })}
                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 100vw"
                                    quality={60}
                                    placeholder="blur"
                                    blurDataURL={BLUR_DATA_URL}
                                    onLoadingComplete={() => {
                                        if (i === index) {
                                            preloadNextImage((i + 1) % bannerItems.length);
                                        }
                                    }}
                                    decoding="async"
                                />
                            </div>
                        ))}
                    </div>

                    {/* Left arrow */}
                    {bannerItems.length > 1 && (
                        <button
                            aria-label="Previous"
                            onClick={prev}
                            className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm hover:bg-white p-2 rounded-full shadow-md"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                    )}

                    {/* Right arrow */}
                    {bannerItems.length > 1 && (
                        <button
                            aria-label="Next"
                            onClick={next}
                            className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm hover:bg-white p-2 rounded-full shadow-md"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default Banner;