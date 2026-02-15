'use client';
import React, { useState, useEffect } from 'react';

function BannerSps() {
    const images = [
        '/images/5 START.png',
        '/images/bank.png',
        '/images/bục 2.png',
        '/images/san-pham-so-banner.jpg',
    ];

    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % images.length);
        }, 5000); // Chuyển ảnh mỗi 5 giây

        return () => clearInterval(interval);
    }, [images.length]);

    return (
        <div className="relative w-full h-64 bg-gray-200 rounded-lg overflow-hidden mb-8">
            {/* Ảnh hiện tại */}
            <img
                src={images[currentIndex]}
                alt={`Sản phẩm số ${currentIndex + 1}`}
                className="w-full h-full object-cover transition-opacity duration-500"
            />
            {/* Indicators */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {images.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all ${index === currentIndex ? 'bg-white w-6' : 'bg-white bg-opacity-60'
                            }`}
                    />
                ))}
            </div>
        </div>
    );
}

export default BannerSps;