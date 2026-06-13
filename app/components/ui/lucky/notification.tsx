"use client";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

interface NotificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAction?: () => void;
}

const NotificationModal = ({ isOpen, onClose, onAction }: NotificationModalProps) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none">
                    {/* Backdrop mờ phía sau */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/70 backdrop-blur-sm pointer-events-auto"
                    />

                    {/* Nội dung Modal */}
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="relative w-full max-w-[400px] overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-[#f3d698] via-[#d7a342] to-[#b37d2e] p-[2px] shadow-[0_0_50px_rgba(0,0,0,0.5)] pointer-events-auto"
                    >
                        {/* Inner Background (Phần thân modal) */}
                        <div className="relative h-full w-full rounded-[2.4rem] bg-gradient-to-b from-[#fceabb] to-[#f8b500] px-6 py-10 shadow-inner">

                            {/* Nút Close (X) */}
                            <button
                                onClick={onClose}
                                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform hover:scale-110 active:scale-95 border-2 border-white/50"
                            >
                                <X size={20} strokeWidth={3} />
                            </button>

                            <div className="flex flex-col items-center text-center">
                                {/* Emoji / Icon chính */}
                                <div className="mb-6 drop-shadow-2xl transition-transform duration-700 hover:rotate-12">
                                    <img
                                        src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f605/512.gif"
                                        alt="😭"
                                        width="120"
                                        height="120"
                                        className="object-contain"
                                    />
                                </div>

                                {/* Tiêu đề chính */}
                                <h3 className="mb-2 text-2xl font-black uppercase italic tracking-tighter text-[#5e3108]">
                                    Bạn chưa có lượt quay
                                </h3>

                                {/* Phụ đề */}
                                <p className="mb-4 text-base font-semibold text-[#804a11]">
                                    Vui lòng nạp thêm để nhận thêm lượt!
                                </p>

                                {/* Đường kẻ ngăn cách */}
                                <div className="mb-4 h-[1.5px] w-full max-w-[200px] bg-gradient-to-r from-transparent via-[#804a11]/40 to-transparent" />

                                {/* Ghi chú điều kiện */}
                                <p className="mb-8 text-sm italic leading-tight text-[#5e3108]/80">
                                    Lưu ý: với mỗi <span className="font-bold text-red-700 underline">50,000 VNĐ</span> tiền nạp vào<br />
                                    bạn sẽ nhận thêm 1 lượt quay
                                </p>

                                {/* Nút bấm hành động (Style 3D) */}
                                <button
                                    onClick={onAction}
                                    className="group relative flex h-14 w-full max-w-[180px] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-red-500 to-red-800 p-[2px] shadow-[0_6px_0_#630d0d,0_10px_20px_rgba(0,0,0,0.3)] transition-all active:translate-y-[4px] active:shadow-[0_2px_0_#630d0d]"
                                >
                                    <div className="flex h-full w-full items-center justify-center rounded-lg bg-gradient-to-t from-red-700 to-red-500 font-black tracking-wider text-yellow-300 group-hover:from-red-600 group-hover:to-red-400">
                                        Nạp Thêm
                                    </div>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default NotificationModal;