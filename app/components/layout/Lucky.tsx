"use client";

import React, { useState, useEffect } from 'react';

const LuckyWheelButton = () => {
    const [showText, setShowText] = useState(false);

    useEffect(() => {
        // Chu kỳ: Hiện sau 10s, hiển thị trong 5s, rồi ẩn đi và lặp lại
        const showTimer = setInterval(() => {
            setShowText(true);

            // Sau 5s sẽ ẩn đi
            setTimeout(() => {
                setShowText(false);
            }, 5000);
        }, 15000); // Lặp lại mỗi 15s (10s ẩn + 5s hiện)

        // Hiển thị lần đầu sau 10s
        const initialTimer = setTimeout(() => {
            setShowText(true);
            setTimeout(() => {
                setShowText(false);
            }, 5000);
        }, 10000);

        return () => {
            clearInterval(showTimer);
            clearTimeout(initialTimer);
        };
    }, []);

    return (
        <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex items-center flex-row-reverse group">
            {/* 1. Vòng quay / Logo: Luôn luôn hiện */}
            <a
                href="/lucky"
                className="relative w-20 h-20 text-white rounded-full shadow-2xl hover:shadow-3xl transition-all duration-500 flex items-center justify-center animate-spin-slow group-hover:animate-none z-10 overflow-hidden"
            >
                <img
                    src="/images/lucky-wheel-icon.png"
                    alt="Lucky Wheel"
                    className="w-full h-full object-cover object-center rounded-full transform group-hover:scale-110 transition-transform filter brightness-110"
                />
            </a>

            {/* 2. Dòng chữ Ưu đãi: Hiện sau 10s HOẶC khi di chuột vào (Hover) */}
            <div className={`
        mr-3 bg-red-600 text-white px-4 py-2 rounded-l-full rounded-r-sm font-bold text-sm shadow-lg 
        transition-all duration-700 ease-in-out whitespace-nowrap
        ${showText ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'} 
        group-hover:translate-x-0 group-hover:opacity-100
      `}>
                🔥 Vòng Quay May Mắn!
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