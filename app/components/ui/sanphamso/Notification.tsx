'use client';
import React, { useEffect, useState } from 'react';
import { Phone, Mail, Megaphone } from 'lucide-react';

interface Notify { _id: string; text: string; }

function Notification() {
    const [notifies, setNotifies] = useState<Notify[]>([]);

    useEffect(() => {
        const fetchNotifies = async () => {
            try {
                const res = await fetch('/api/admin/notify-mmo');
                if (res.ok) {
                    const data = await res.json();
                    setNotifies(Array.isArray(data.data) ? data.data : []);
                }
            } catch { }
        };
        fetchNotifies();
    }, []);

    return (
        <>
            <style>{`
                @keyframes scroll {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-marquee {
                    display: flex;
                    width: max-content;
                    animation: scroll 9s linear infinite;
                }
                .animate-marquee:hover {
                    animation-play-state: paused;
                }
            `}</style>

            <div className="relative w-full bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white shadow-md border-b border-red-500/20 overflow-hidden">
                <div className="flex items-center h-12">
                    {/* Label cố định bên trái */}
                    <div className="z-10 bg-red-700 px-4 md:px-6 h-full flex items-center shadow-[10px_0_15px_rgba(0,0,0,0.2)] border-r border-red-500/30">
                        <span className="flex items-center gap-2 font-bold text-xs md:text-sm uppercase tracking-wider whitespace-nowrap">
                            <Megaphone size={16} className="animate-bounce" />
                            Tin mới
                        </span>
                    </div>

                    {/* Vùng chữ chạy */}
                    <div className="flex-1 overflow-hidden h-full flex items-center bg-black/5">
                        <div className="animate-marquee flex items-center gap-12 whitespace-nowrap">
                            {/* Lặp lại thông báo để tạo hiệu ứng vô tận */}
                            {[1, 2].map((i) => (
                                <div key={i} className="flex items-center gap-12">
                                    {notifies.length > 0 ? (
                                        notifies.map((notify) => (
                                            <span key={notify._id} className="text-sm md:text-base font-medium flex items-center gap-2">
                                                <Megaphone size={14} className="text-yellow-300" />
                                                {notify.text}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-sm md:text-base font-medium italic opacity-70">Chưa có thông báo nào.</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Notification;