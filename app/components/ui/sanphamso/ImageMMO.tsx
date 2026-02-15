'use client';
import React from 'react';

function ImageMMO() {
    const images = [
        {
            src: '/images/5 START.png',
            alt: 'Tài khoản mạng xã hội',
            title: 'Tài khoản & Dịch vụ'
        },
        {
            src: '/images/bank.png',
            alt: 'Group Facebook',
            title: 'Tài khoản Email & Cloud'
        },
        {
            src: '/images/bục 2.png',
            alt: 'Email & IMAP',
            title: 'Email & Hệ thống'
        },
        {
            src: '/images/san-pham-so-banner.jpg',
            alt: 'Thiết kế website',
            title: 'Dịch vụ thiết kế'
        }
    ];

    return (
        <div className="w-full mb-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {images.map((image, index) => (
                    <div
                        key={index}
                        className="relative rounded-lg overflow-hidden bg-gray-200 shadow-md hover:shadow-lg transition-shadow duration-300 group"
                    >
                        <img
                            src={image.src}
                            alt={image.alt}
                            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300 flex items-center justify-center">
                            <span className="text-white font-semibold text-sm text-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-4">
                                {image.title}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
export default ImageMMO;