'use client';
import React from 'react';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import Link from 'next/link';
import { XCircle, ArrowLeft, RefreshCw, MessageSquare } from 'lucide-react';

export default function CartFailPage() {
    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-rose-50 via-gray-50 to-slate-100">
            <Header />

            <main className="flex-grow flex items-center justify-center px-4">
                <div className="relative max-w-md w-full bg-white/80 backdrop-blur-xl rounded-[28px] 
                                shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] 
                                p-8 md:p-12 text-center">

                    {/* Glow background */}
                    <div className="absolute -top-20 -left-20 w-60 h-60 bg-red-200 rounded-full blur-3xl opacity-30"></div>

                    {/* Icon */}
                    <div className="relative mx-auto w-24 h-24 mb-6">
                        <div className="absolute inset-0 rounded-full bg-red-100 ring-8 ring-red-50"></div>
                        <div className="relative flex items-center justify-center w-full h-full">
                            <XCircle size={72} className="text-red-500" strokeWidth={1.4} />
                        </div>
                    </div>

                    {/* Title */}
                    <h1 className="text-3xl font-extrabold text-gray-900 mb-3">
                        Thanh toán không thành công
                    </h1>

                    {/* Description */}
                    <p className="text-gray-500 mb-8 leading-relaxed text-sm md:text-base">
                        Giao dịch của bạn đã bị hủy.
                        Đừng lo, <span className="font-semibold text-gray-700">bạn chưa bị trừ tiền</span>.
                    </p>

                    {/* Buttons */}
                    <div className="space-y-4">
                        <Link
                            href="/cart/pay"
                            className="w-full flex items-center justify-center gap-2 
                                       bg-gradient-to-r from-gray-900 to-black
                                       hover:brightness-110
                                       text-white font-bold py-4 rounded-2xl
                                       shadow-lg transition active:scale-95"
                        >
                            <RefreshCw size={20} />
                            Thanh toán lại
                        </Link>

                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
