'use client';
import React from 'react';
import { Facebook, Bot, Megaphone } from 'lucide-react';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
function FacebookPage() {
    return (
        <>
            <NotifiMMO />
            <HeaderMMO />
            <main className="min-h-screen bg-gray-50">
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="mb-8 text-center">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">Dịch vụ Facebook</p>
                        <h1 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">Giải pháp quản lý Facebook theo nhu cầu</h1>
                        <p className="mx-auto mt-4 max-w-xl text-sm text-gray-600">Chọn 1 trong 3 cách triển khai phù hợp với bạn.</p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <section className="flex min-h-55 flex-col rounded-2xl border border-orange-400 bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-orange-500">
                                    <Facebook size={30} strokeWidth={2.4} />
                                </div>
                                <span className="text-xl font-medium text-gray-400">01</span>
                            </div>
                            <div className="mt-8">
                                <h2 className="text-lg font-bold uppercase text-gray-900">Tự động đăng bài</h2>
                                <p className="mt-3 text-sm leading-6 text-gray-600">Đăng theo lịch đã cài sẵn.</p>
                            </div>
                        </section>

                        <section className="flex min-h-55 flex-col rounded-2xl border border-orange-400 bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-orange-500">
                                    <Bot size={28} strokeWidth={2.4} />
                                </div>
                                <span className="text-xl font-medium text-gray-400">02</span>
                            </div>
                            <div className="mt-8">
                                <h2 className="text-lg font-bold uppercase text-gray-900">AI làm toàn bộ</h2>
                                <p className="mt-3 text-sm leading-6 text-gray-600">AI hỗ trợ từ nội dung đến đăng bài.</p>
                            </div>
                        </section>

                        <section className="flex min-h-55 flex-col rounded-2xl border border-orange-400 bg-white p-6 shadow-sm md:col-span-2 lg:col-span-1">
                            <div className="flex items-start justify-between">
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 text-orange-500">
                                    <Megaphone size={28} strokeWidth={2.4} />
                                </div>
                                <span className="text-xl font-medium text-gray-400">03</span>
                            </div>
                            <div className="mt-8">
                                <h2 className="text-lg font-bold uppercase text-gray-900">Chăm sóc fanpage</h2>
                                <p className="mt-3 text-sm leading-6 text-gray-600">Inbox, bình luận, phản hồi nhanh.</p>
                            </div>
                        </section>
                    </div>
                </div>
            </main>

        </>
    );
}
export default FacebookPage;