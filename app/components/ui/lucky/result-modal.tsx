"use client";
import React, { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trophy, Gift, Sparkles } from "lucide-react";
import Image from "next/image";

interface ResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    placement?: 'screen' | 'wheel';
    prize: {
        name: string;
        image: string;
        description?: string;
        code?: string;
        bonusBalance?: number;
        price: number;
        rank: 'none' | 'first' | 'second' | 'third';
    } | null;
}

const ResultModal = ({ isOpen, onClose, prize, placement = 'screen' }: ResultModalProps) => {
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (isOpen) {
            if (!audioRef.current) audioRef.current = new Audio('/sounds/WinPrize.mp3');
            const a = audioRef.current;
            a.volume = 0.9;
            a.currentTime = 0;
            a.play().catch((e) => {
                // autoplay may be blocked; ignore errors
                console.debug('Play sound failed', e);
            });
        } else {
            if (audioRef.current) {
                try {
                    audioRef.current.pause();
                    audioRef.current.currentTime = 0;
                } catch {
                    // ignore
                }
            }
        }

        return () => {
            if (audioRef.current) {
                try {
                    audioRef.current.pause();
                    audioRef.current.currentTime = 0;
                } catch {
                    // ignore
                }
            }
        };
    }, [isOpen]);

    if (!prize) return null;

    const getRankInfo = (rank: string) => {
        switch (rank) {
            case 'first':
                return {
                    label: '🏆 GIẢI ĐẶC BIỆT',
                    color: 'from-yellow-400 via-yellow-500 to-orange-500',
                    textColor: 'text-yellow-900',
                    bgGradient: 'from-yellow-100 to-orange-100'
                };
            case 'second':
                return {
                    label: '🥇 GIẢI NHẤT',
                    color: 'from-orange-400 via-orange-500 to-red-500',
                    textColor: 'text-orange-900',
                    bgGradient: 'from-orange-100 to-red-100'
                };
            case 'third':
                return {
                    label: '🥈 GIẢI NHÌ',
                    color: 'from-gray-300 via-gray-400 to-gray-500',
                    textColor: 'text-gray-900',
                    bgGradient: 'from-gray-100 to-gray-200'
                };
            default:
                return {
                    label: '🎁 GIẢI THƯỞNG',
                    color: 'from-blue-400 via-blue-500 to-purple-500',
                    textColor: 'text-blue-900',
                    bgGradient: 'from-blue-100 to-purple-100'
                };
        }
    };

    const rankInfo = getRankInfo(prize.rank);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className={`${placement === 'wheel' ? 'absolute inset-0' : 'fixed inset-0'} z-[200] flex items-center justify-center p-4`}>
                    {/* Backdrop với hiệu ứng */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-transparent"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ scale: 0.5, opacity: 0, rotateY: 90 }}
                        animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                        exit={{ scale: 0.5, opacity: 0, rotateY: -90 }}
                        transition={{ type: "spring", duration: 0.6 }}
                        className="relative w-full max-w-sm"
                    >
                        {/* Sparkles Animation */}
                        <div className="absolute -inset-2 animate-pulse">
                            {[...Array(6)].map((_, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
                                    transition={{
                                        duration: 2,
                                        repeat: Infinity,
                                        delay: i * 0.3,
                                    }}
                                    className="absolute"
                                    style={{
                                        left: `${Math.random() * 100}%`,
                                        top: `${Math.random() * 100}%`,
                                    }}
                                >
                                    <Sparkles className="text-yellow-400" size={16} />
                                </motion.div>
                            ))}
                        </div>

                        {/* Main Card */}
                        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${rankInfo.bgGradient} p-1 shadow-2xl`}>
                            <div className="relative rounded-2xl bg-white p-4">
                                {/* Close Button */}
                                <button
                                    onClick={onClose}
                                    className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-gray-900/80 text-white shadow-lg transition-all hover:scale-110 hover:bg-gray-900 active:scale-95"
                                >
                                    <X size={16} strokeWidth={3} />
                                </button>

                                {/* Rank Badge */}
                                <motion.div
                                    initial={{ y: -50, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.2 }}
                                    className={`mb-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r ${rankInfo.color} px-3 py-1.5 shadow-lg`}
                                >
                                    <Trophy className="text-white" size={16} />
                                    <span className="text-xs font-black uppercase tracking-wider text-white">
                                        {rankInfo.label}
                                    </span>
                                </motion.div>

                                {/* Congratulations */}
                                <motion.h2
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.3, type: "spring" }}
                                    className={`mb-3 text-center text-2xl font-black uppercase ${rankInfo.textColor}`}
                                >
                                    Chúc Mừng!
                                </motion.h2>

                                {/* Prize Image */}
                                <motion.div
                                    initial={{ scale: 0, rotate: -180 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    transition={{ delay: 0.4, type: "spring" }}
                                    className="relative mx-auto mb-3 flex h-32 w-32 items-center justify-center rounded-xl bg-gradient-to-br from-white to-gray-50 p-3 shadow-lg"
                                >
                                    {prize.image ? (
                                        <Image
                                            src={prize.image}
                                            alt={prize.name}
                                            fill
                                            className="object-contain p-2"
                                        />
                                    ) : (
                                        <Gift className="text-gray-300" size={60} />
                                    )}
                                </motion.div>

                                {/* Prize Name */}
                                <motion.h3
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.5 }}
                                    className="mb-2 text-center text-base font-black text-gray-900"
                                >
                                    {prize.name}
                                </motion.h3>

                                {/* Prize Description */}
                                {prize.description && (
                                    <motion.p
                                        initial={{ y: 20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ delay: 0.6 }}
                                        className="mb-3 text-center text-xs text-gray-600 line-clamp-2"
                                    >
                                        {prize.description}
                                    </motion.p>
                                )}

                                {/* Divider */}
                                <div className="my-3 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />

                                {/* Prize Details */}
                                <motion.div
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.7 }}
                                    className="space-y-2"
                                >
                                    {/* Prize Value */}
                                    <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 p-2.5">
                                        <span className="text-xs font-semibold text-gray-700">Giá trị:</span>
                                        <span className="text-sm font-black text-green-600">
                                            {prize.price > 0
                                                ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(prize.price)
                                                : 'Giải thưởng'}
                                        </span>
                                    </div>

                                    {/* Bonus Balance */}
                                    {prize.bonusBalance && prize.bonusBalance > 0 && (
                                        <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-orange-50 to-yellow-50 p-2.5">
                                            <span className="text-xs font-semibold text-gray-700">Tiền thưởng:</span>
                                            <span className="text-sm font-black text-orange-600">
                                                +{prize.bonusBalance.toLocaleString()} đ
                                            </span>
                                        </div>
                                    )}

                                    {/* Voucher Code */}
                                    {prize.code && (
                                        <div className="rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 p-2.5">
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <span className="text-xs font-semibold text-gray-700">Mã giải thưởng:</span>
                                                <button
                                                    onClick={() => {
                                                        navigator.clipboard.writeText(prize.code || '');
                                                        alert('Đã sao chép mã!');
                                                    }}
                                                    className="rounded-md bg-purple-500 px-2 py-1 text-[10px] font-bold text-white transition-all hover:bg-purple-600 active:scale-95"
                                                >
                                                    Sao chép
                                                </button>
                                            </div>
                                            <div className="rounded-md border-2 border-dashed border-purple-300 bg-white p-2 text-center">
                                                <code className="text-sm font-black text-purple-600">{prize.code}</code>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>

                                {/* Action Button */}
                                <motion.button
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    transition={{ delay: 0.8 }}
                                    onClick={onClose}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className={`mt-4 w-full rounded-lg bg-gradient-to-r ${rankInfo.color} py-2.5 text-sm font-black uppercase tracking-wider text-white shadow-lg transition-all hover:shadow-xl`}
                                >
                                    Đóng
                                </motion.button>

                                {/* Footer Note */}
                                <p className="mt-2 text-center text-[10px] italic text-gray-500">
                                    {prize.code
                                        ? "Vui lòng lưu mã giải thưởng để sử dụng!"
                                        : prize.bonusBalance
                                            ? "Tiền thưởng đã được cộng vào tài khoản!"
                                            : "Chúc mừng bạn đã trúng giải!"}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ResultModal;
