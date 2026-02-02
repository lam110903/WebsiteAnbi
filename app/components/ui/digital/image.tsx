'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
// Import Swiper React components
import { Swiper, SwiperSlide } from 'swiper/react';
// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
// Import required modules
import { Pagination, Autoplay } from 'swiper/modules';

interface ImageData {
    url: string;
    link?: string;
}

interface FallbackImage {
    src: string;
    alt: string;
}

interface ImageCarouselProps {
    productId?: string;
    storageKey?: string;
}

function ImageCarousel({ productId, storageKey = 'images-temp' }: ImageCarouselProps) {
    const [images, setImages] = useState<ImageData[]>([]);
    const [loading, setLoading] = useState(true);

    // Load images from localStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                const key = productId ? `images-${productId}` : storageKey;
                const savedImages = localStorage.getItem(key);
                if (savedImages) {
                    const parsed = JSON.parse(savedImages);
                    setImages(parsed.filter((img: ImageData) => img.url));
                }
            } catch (error) {
                console.error('Failed to load images:', error);
            } finally {
                setLoading(false);
            }
        }
    }, [productId, storageKey]);

    // Fallback images nếu không có ảnh đã upload
    const fallbackImages: FallbackImage[] = [
        { src: '/images/slider-1.jpg', alt: 'Hình ảnh 1' },
        { src: '/images/slider-2.jpg', alt: 'Hình ảnh 2' },
        { src: '/images/slider-3.jpg', alt: 'Hình ảnh 3' },
    ];

    const displayImages = images.length > 0 ? images : fallbackImages;
    const isUsingFallback = images.length === 0;

    const getImageSrc = (image: ImageData | FallbackImage): string => {
        return 'url' in image ? image.url : image.src;
    };

    const getImageAlt = (image: ImageData | FallbackImage, index: number): string => {
        return 'alt' in image ? image.alt : `Ảnh ${index + 1}`;
    };

    return (
        <div className="w-full">
            {loading ? (
                <div className="w-full h-48 md:h-64 lg:h-72 bg-gray-200 animate-pulse flex items-center justify-center">
                    <p className="text-gray-500">Đang tải ảnh...</p>
                </div>
            ) : (
                <Swiper
                    modules={[Pagination, Autoplay]}
                    spaceBetween={0}
                    slidesPerView={1}
                    pagination={{ clickable: true }}
                    autoplay={{
                        delay: 5000,
                        disableOnInteraction: false,
                    }}
                    grabCursor={true}
                    className="w-full h-48 md:h-64 lg:h-72 bg-gray-200"
                >
                    {displayImages.map((image, index) => (
                        <SwiperSlide key={index}>
                            <div className="relative w-full h-full">
                                {!isUsingFallback && 'link' in image && image.link ? (
                                    <a
                                        href={image.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block relative w-full h-full cursor-pointer"
                                    >
                                        <Image
                                            src={getImageSrc(image)}
                                            alt={getImageAlt(image, index)}
                                            fill
                                            className="object-cover"
                                            priority={index === 0}
                                        />
                                    </a>
                                ) : (
                                    <Image
                                        src={getImageSrc(image)}
                                        alt={getImageAlt(image, index)}
                                        fill
                                        className="object-cover"
                                        priority={index === 0}
                                    />
                                )}
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>
            )}

            {/* Tùy chỉnh CSS cho các chấm tròn */}
            <style jsx global>{`
                .swiper-pagination-bullet {
                    background: #9ca3af; /* gray-400 */
                    opacity: 1;
                }
                .swiper-pagination-bullet-active {
                    background: #ffffff !important;
                    width: 2rem; /* w-8 */
                    border-radius: 999px;
                    transition: all 0.3s ease;
                }
            `}</style>


        </div>
    );
}

export default ImageCarousel;