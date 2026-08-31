'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface RulesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const RulesModal = ({ isOpen, onClose }: RulesModalProps) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return createPortal(
        isOpen && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />

                <div className="relative bg-white rounded-2xl md:rounded-[24px] shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
                    <div className="p-6 md:p-8 lg:p-10">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-6 md:mb-10 pb-3 md:pb-4 border-b border-slate-50">
                            <div>
                                <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight uppercase">Thể lệ quay thưởng</h2>
                                <div className="h-1 w-8 bg-orange-500 mt-1 rounded-full" />
                            </div>
                            <button onClick={onClose} className="text-slate-300 hover:text-slate-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-6 md:space-y-10 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">

                            {/* Mục 01 */}
                            <div className="space-y-3 md:space-y-4">
                                <div className="flex items-center gap-2 md:gap-3">
                                    <span className="shrink-0 flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">01</span>
                                    <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Điều kiện tham gia</h3>
                                </div>
                                <ul className="ml-7 md:ml-9 space-y-2 md:space-y-3 text-sm md:text-[15px] text-slate-600">
                                    <li className="flex gap-2 underline-offset-4 decoration-orange-100">
                                        <span className="text-orange-500 font-bold">—</span>
                                        <span>Phải đăng nhập tài khoản chính thức.</span>
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="text-orange-500 font-bold">—</span>
                                        <span>Phí mỗi lượt quay: <strong className="text-slate-900">50,000 đ</strong>.</span>
                                    </li>
                                </ul>
                            </div>

                            {/* Mục 02 */}
                            <div className="space-y-3 md:space-y-4">
                                <div className="flex items-center gap-2 md:gap-3">
                                    <span className="shrink-0 flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">02</span>
                                    <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Cam kết minh bạch</h3>
                                </div>
                                <ul className="ml-7 md:ml-9 space-y-2 md:space-y-3 text-sm md:text-[15px] text-slate-600">
                                    <li className="flex gap-2">
                                        <span className="text-orange-500 font-bold">—</span>
                                        <span>Tỷ lệ phần trăm giải thưởng chia đều <strong className="text-slate-900">10% cho mỗi ô</strong>.</span>
                                    </li>
                                </ul>
                            </div>

                            {/* Mục 03 */}
                            <div className="space-y-3 md:space-y-4">
                                <div className="flex items-center gap-2 md:gap-3">
                                    <span className="shrink-0 flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">03</span>
                                    <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Thời gian trao thưởng</h3>
                                </div>
                                <ul className="ml-7 md:ml-9 space-y-3 md:space-y-4 text-sm md:text-[15px] text-slate-600 font-medium">
                                    <li className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-slate-900 text-sm font-bold">Voucher, Xu, Tiền thưởng:</span>
                                        <span className="text-slate-500 text-sm font-normal">- Tiền mặt: Nhận ngay sau khi trúng từ 5-7 phút</span>
                                        <span className="text-slate-500 text-sm font-normal">- Xu: Nhận ngay sau khi trúng</span>
                                        <span className="text-slate-500 text-sm font-normal">- Khi quay vào 1 Voucher trên 1 lần sẽ đc + 20 xu quay</span>
                                        <span className="text-slate-500 text-sm font-normal">- Voucher dùng 1 lần vào 1 sản phẩm nhất định</span>
                                        <span className="text-slate-500 text-sm font-normal">- Mã Voucher sẽ được cấp khi quay vào (vui lòng sao chép mã Voucher để sử dụng)</span>
                                    </li>
                                    <li className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                        <span className="text-slate-900 text-sm font-bold">Giải thưởng hiện vật:</span>
                                        <span className="text-slate-500 text-sm font-normal">- Gửi trong vòng 3 ngày làm việc, kể từ khi trúng giải.</span>
                                        <span className="text-slate-500 text-sm font-normal">- Vui lòng chủ động liên hệ với bộ phận CSKH để được kiểm tra và nhận giải.</span>
                                    </li>
                                    <li className="flex gap-2 text-sm italic text-slate-400 pl-1">
                                        <span>* Voucher có hạn dùng 12 tiếng kể từ lúc trúng.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* Footer Button */}
                        <div className="mt-6 md:mt-10 pt-4 md:pt-6">
                            <button
                                onClick={onClose}
                                className="w-full bg-slate-900 text-white py-3 md:py-4 rounded-lg md:rounded-xl font-black text-xs md:text-sm tracking-widest hover:bg-orange-600 transition-all shadow-xl active:scale-95 uppercase"
                            >
                                Tôi đã hiểu
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        ),
        document.body
    );
};

export default RulesModal;
