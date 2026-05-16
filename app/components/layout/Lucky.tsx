"use client";

import React, { useState, useEffect } from 'react';

const LuckyWheelButton = () => {
    const [showText, setShowText] = useState(false);

    useEffect(() => {
        const showTimer = setInterval(() => {
            setShowText(true);
            setTimeout(() => setShowText(false), 5000);
        }, 15000);

        const initialTimer = setTimeout(() => {
            setShowText(true);
            setTimeout(() => setShowText(false), 5000);
        }, 10000);

        return () => {
            clearInterval(showTimer);
            clearTimeout(initialTimer);
        };
    }, []);

    return (
        <div
            className="fixed z-50 flex items-center flex-row-reverse group"
            style={{
                right: '1rem',
                bottom: '8rem', // ~128px, thấp hơn so với trước
                maxWidth: 'calc(100vw - 1rem)',
            }}
        >
            {/* 1. Vòng quay: Bỏ shadow-2xl để tránh quầng trắng, dùng filter drop-shadow thay thế */}
            <a
                href="/lucky"
                aria-label="Mở vòng quay may mắn"
                className="relative w-24 h-24 md:w-20 md:h-20 rounded-full transition-all duration-500 flex items-center justify-center animate-spin-slow group-hover:animate-none z-10 overflow-hidden bg-transparent"
                style={{ filter: 'drop-shadow(0 10px 15px rgba(0, 0, 0, 0.2))' }}
            >
                <img
                    src="/images/lucky-wheel-icon.png"
                    alt="Lucky Wheel"
                    className="w-full h-full object-contain block transform group-hover:scale-110 transition-transform"
                />
            </a>

            {/* 2. Dòng chữ Ưu đãi: Điều chỉnh khoảng cách để không hở khe trắng */}
            <div className={`
                hidden md:flex mr-[-10px] pr-10 pl-6 py-2 bg-red-600 text-white rounded-l-full font-bold text-sm shadow-lg 
                transition-all duration-700 ease-in-out whitespace-nowrap z-0
                ${showText ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'} 
                group-hover:translate-x-0 group-hover:opacity-100
            `}>
                🔥 Vòng Quay Công Nghệ !
            </div>

            <style jsx>{`
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin-slow {
                    animation: spin-slow 8s linear infinite;
                }
            `}</style>
        </div>
    );
};

export default LuckyWheelButton;