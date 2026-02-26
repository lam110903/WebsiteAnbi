"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

const CONSENT_KEY = 'anbi_cookie_consent';

export default function CookieBanner() {
    const [visible, setVisible] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem(CONSENT_KEY);
        if (!stored) {
            const timer = setTimeout(() => setVisible(true), 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleAction = (status: 'accepted' | 'custom') => {
        localStorage.setItem(CONSENT_KEY, status);
        document.cookie = `${CONSENT_KEY}=${status}; path=/; max-age=${31536000}; SameSite=Lax`;
        setVisible(false);
    };

    if (!visible) return null;

    return (
        // Thu hẹp chiều rộng xuống 380px để cực kỳ gọn ở góc trái
        <div className="fixed bottom-4 left-4 z-[9999] w-[calc(100%-2rem)] md:w-[420px] animate-in fade-in slide-in-from-left-5 duration-500">
            <div className="bg-white border border-gray-100 rounded-[20px] shadow-[0_8px_30px_rgba(0,0,0,0.08)] p-4 md:p-5 relative">

                {!showDetails ? (
                    /* --- MÀN HÌNH 1: THÔNG BÁO CHUNG --- */
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 justify-center">
                            <span className="text-lg">🍪</span>
                            <h3 className="text-[15px] font-bold text-gray-800">Cookie & trải nghiệm Anbi</h3>
                        </div>
                        <p className="text-[13px] leading-[1.5] text-gray-600">
                            Cookies được sử dụng nhằm ghi nhận các thiết lập cần thiết để website hoạt động ổn định và hỗ trợ trải nghiệm mua sắm. Việc sử dụng cookies không làm gián đoạn trải nghiệm và giúp quá trình mua hàng diễn ra thuận tiện hơn.
                        </p>
                        <p className="text-[13px] text-gray-500">
                            Tìm hiểu thêm tại <Link href="/terms" className="text-red-600 underline font-medium">Chính sách thu thập và xử lý dữ liệu cá nhân</Link>.
                        </p>
                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={() => setShowDetails(true)}
                                className="flex-1 px-2 py-2 text-[13px] font-medium text-gray-500 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all"
                            >
                                Danh sách loại cookie
                            </button>
                            <button
                                onClick={() => handleAction('accepted')}
                                className="flex-1 px-2 py-2 text-[13px] font-bold text-white bg-[#d70018] hover:bg-red-700 rounded-lg transition-all"
                            >
                                Chấp nhận
                            </button>
                        </div>
                    </div>
                ) : (
                    /* --- MÀN HÌNH 2: CHI TIẾT (GIỮ NGUYÊN NỘI DUNG) --- */
                    <div className="animate-in fade-in duration-300">
                        <button
                            onClick={() => setShowDetails(false)}
                            className="absolute top-4 left-4 w-6 h-6 flex items-center justify-center rounded-full bg-gray-50 text-gray-500 hover:bg-gray-100"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>

                        <h3 className="text-[16px] font-bold text-gray-800 text-center mb-3">Danh sách loại cookie</h3>

                        <div className="space-y-2 text-[12.5px] text-gray-500 leading-snug mb-4">
                            <p>Chúng tôi sử dụng danh sách các loại cookie dưới đây để duy trì hoạt động website và nâng cao trải nghiệm mua sắm.</p>
                            <p>Việc thay đổi một số lựa chọn dưới đây có thể ảnh hưởng đến trải nghiệm và sử dụng một số tính năng của Anbi.</p>
                        </div>

                        <div className="space-y-3 mb-5">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-[13px] font-medium text-gray-700 leading-tight">Nâng cao chất lượng dịch vụ và cá nhân hóa trải nghiệm</span>
                                <ToggleSwitch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-[13px] font-medium text-gray-700 leading-tight">Thông báo sản phẩm, dịch vụ và quyền lợi khuyến mại</span>
                                <ToggleSwitch defaultChecked />
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={() => handleAction('custom')}
                                className="flex-1 px-2 py-2 text-[13px] font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                            >
                                Xác nhận
                            </button>
                            <button
                                onClick={() => handleAction('accepted')}
                                className="flex-1 px-2 py-2 text-[13px] font-bold text-white bg-[#d70018] hover:bg-red-700 rounded-lg"
                            >
                                Chấp nhận tất cả
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function ToggleSwitch({ defaultChecked = false }) {
    return (
        <label className="relative inline-flex items-center cursor-pointer scale-75 origin-right">
            <input type="checkbox" defaultChecked={defaultChecked} className="sr-only peer" />
            <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
        </label>
    );
}