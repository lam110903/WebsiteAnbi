'use client';
import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

const images = ['/unnamed.png', '/logo.png'];

function Banner() {
    const [index, setIndex] = useState(0);
    const timeoutRef = useRef<number | null>(null);
    const hoverRef = useRef(false);

    useEffect(() => {
        const clear = () => {
            if (timeoutRef.current) {
                window.clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }
        };

        const tick = () => {
            if (!hoverRef.current) {
                setIndex((i) => (i + 1) % images.length);
            }
            timeoutRef.current = window.setTimeout(tick, 5000);
        };

        timeoutRef.current = window.setTimeout(tick, 5000);
        return () => clear();
    }, []);

    const prev = () => setIndex((i) => (i - 1 + images.length) % images.length);
    const next = () => setIndex((i) => (i + 1) % images.length);

    return (
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-4">
            <div
                className="relative rounded-md overflow-hidden bg-gray-100"
                onMouseEnter={() => (hoverRef.current = true)}
                onMouseLeave={() => (hoverRef.current = false)}
            >
                {/* Track */}
                <div
                    className="flex transition-transform duration-500 ease-in-out"
                    style={{ width: `${images.length * 100}%`, transform: `translateX(-${index * (100 / images.length)}%)` }}
                >
                    {images.map((src, i) => (
                        <div
                            key={i}
                            className="flex-shrink-0 relative h-24 md:h-32 lg:h-40"
                            style={{ width: `${100 / images.length}%` }}
                        >
                            <Image src={src} alt={`banner-${i}`} fill className="object-cover" />
                        </div>
                    ))}
                </div>

                {/* Left arrow */}
                <button
                    aria-label="Previous"
                    onClick={prev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm hover:bg-white p-2 rounded-full shadow-md"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>

                {/* Right arrow */}
                <button
                    aria-label="Next"
                    onClick={next}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm hover:bg-white p-2 rounded-full shadow-md"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

export default Banner;