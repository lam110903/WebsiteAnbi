"use client";
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';

interface Logo {
    _id: string;
    url: string;
    alt?: string;
    link?: string;
    order?: number;
}

export default function LogoTicker() {
    const [logos, setLogos] = useState<Logo[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogos = async () => {
            try {
                const res = await fetch('/api/logos');
                const data = await res.json();
                if (data.logos) setLogos(data.logos);
            } catch (err) {
                console.error('Lỗi lấy danh sách logo:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchLogos();
    }, []);

    if (!loading && logos.length === 0) return null;

    // Nhân bản mảng logo để tạo dòng chảy liên tục không tì vết
    const tickerLogos = [...logos, ...logos, ...logos];

    return (
        <section className="py-16 bg-[#f8fafc] overflow-hidden">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                {/* --- HEADER --- */}
                <div className="mb-10 text-center md:text-left">
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="inline-flex items-center gap-2 mb-4"
                    >
                        <span className="h-[2px] w-6 bg-orange-500"></span>
                        <span className="text-orange-600 font-bold text-xs uppercase tracking-[0.2em]">Our Network</span>
                    </motion.div>
                    <motion.h3
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-2xl md:text-3xl font-black text-slate-900"
                    >
                        Đồng hành cùng <span className="text-orange-600">Sự thành công</span>
                    </motion.h3>
                </div>

                {/* --- TICKER CONTAINER --- */}
                <div className="relative">
                    {/* Hiệu ứng Fade mờ hai đầu cực mạnh để logo hiện ra tự nhiên */}
                    <div className="absolute inset-y-0 left-0 w-24 md:w-40 z-20 bg-gradient-to-r from-[#f8fafc] to-transparent pointer-events-none" />
                    <div className="absolute inset-y-0 right-0 w-24 md:w-40 z-20 bg-gradient-to-l from-[#f8fafc] to-transparent pointer-events-none" />

                    <div className="relative py-8 overflow-hidden">
                        {loading ? (
                            <div className="flex justify-center h-16">
                                <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
                            </div>
                        ) : (
                            <motion.div
                                className="flex items-center w-max"
                                animate={{ x: ["0%", "-33.33%"] }}
                                transition={{
                                    ease: "linear",
                                    duration: 14, // TỐC ĐỘ RẤT NHANH (giảm từ 20 xuống 12)
                                    repeat: Infinity
                                }}
                                // Khi rê chuột vào sẽ chạy chậm lại đáng kể để người dùng nhìn rõ
                                whileHover={{ transition: { duration: 30 } }}
                            >
                                {tickerLogos.map((logo, idx) => (
                                    <div
                                        key={`${logo._id}-${idx}`}
                                        className="mx-8 md:mx-14 flex-shrink-0"
                                    >
                                        <div className="relative group transition-transform duration-300 hover:scale-110 active:scale-95">
                                            {logo.link ? (
                                                <a href={logo.link} target="_blank" rel="noopener noreferrer">
                                                    <LogoImage logo={logo} />
                                                </a>
                                            ) : (
                                                <LogoImage logo={logo} />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

const LogoImage = ({ logo }: { logo: Logo }) => (
    <Image
        src={logo.url}
        alt={logo.alt || 'Logo đối tác'}
        width={170}
        height={60}
        className="object-contain h-10 md:h-12 w-auto brightness-100 contrast-100 transition-all"
        unoptimized
    />
);