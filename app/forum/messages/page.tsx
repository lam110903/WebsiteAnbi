'use client';
import React from "react";
import HeaderMMO from "../../components/ui/forum/HeaderMMO";
import NotifiMMO from "../../components/ui/forum/NotifiMMO";

function MessagesPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-white to-orange-50/40">
            <NotifiMMO />
            <HeaderMMO />
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row rounded-2xl shadow-lg border border-slate-100 overflow-hidden mt-0 md:mt-2 bg-white">
                {/* Sidebar chat */}
                <aside className="w-full md:w-80 bg-gradient-to-b from-orange-100 to-white border-b md:border-b-0 md:border-r border-slate-200 p-4 md:p-6 flex flex-col min-h-[220px] md:min-h-[600px] sticky top-[64px] z-20">
                    <h2 className="text-lg md:text-xl font-bold text-orange-600 mb-3 md:mb-4">Đoạn chat</h2>
                    <input
                        type="text"
                        placeholder="Tìm kiếm trên Message"
                        className="w-full px-3 md:px-4 py-2 rounded-lg border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white mb-4 md:mb-6 text-sm md:text-base"
                    />
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                        <div className="bg-orange-50 rounded-full p-3 md:p-4 mb-2">
                            <svg width="32" height="32" className="md:w-9 md:h-9" fill="none" viewBox="0 0 24 24"><path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.77 9.77 0 0 1-4-.8l-4.286 1.072A1 1 0 0 1 2.08 18.2l1.072-4.286A8.96 8.96 0 0 1 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </div>
                        <div className="text-sm md:text-base font-medium mb-1">Không có đoạn chat nào.</div>
                        <div className="text-xs md:text-sm text-slate-400">Bắt đầu trò chuyện với các thành viên khác!</div>
                    </div>
                </aside>
                {/* Main content */}
                <main className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-white to-orange-50/60 py-8 md:py-16 px-2 md:px-0">
                    <div className="flex flex-col items-center">
                        <div className="bg-orange-100 rounded-2xl p-4 md:p-6 mb-4 md:mb-6 flex flex-col items-center">
                            <svg width="48" height="48" className="md:w-16 md:h-16" fill="none" viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="#fb923c" /><path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.77 9.77 0 0 1-4-.8l-4.286 1.072A1 1 0 0 1 2.08 18.2l1.072-4.286A8.96 8.96 0 0 1 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-orange-700 mb-2 text-center">Anbi Messenger</h1>
                        <p className="text-slate-600 mb-4 md:mb-6 text-center max-w-xs md:max-w-md text-sm md:text-base">Kết nối với cộng đồng, chia sẻ khoảnh khắc và trò chuyện.</p>
                        <button className="bg-orange-500 hover:bg-orange-600 text-white px-4 md:px-6 py-2 rounded-lg font-semibold shadow transition text-base md:text-lg">Tìm kiếm bạn mới</button>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default MessagesPage;