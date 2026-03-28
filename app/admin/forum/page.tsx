'use client';
import React from 'react';
import AdminJobPostings from '@/app/components/manage/AdminJobPostings';

export default function AdminForumPage() {
    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Quản lý Bài Đăng Tuyển Dụng</h1>
                    <p className="text-slate-600 mt-2">Xem, quản lý và xóa tất cả bài đăng tuyển dụng trên hệ thống</p>
                </div>

                <AdminJobPostings />
            </div>
        </div>
    );
}