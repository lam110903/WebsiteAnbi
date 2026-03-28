'use client';
import { Plus } from 'lucide-react';

interface JobsListHeaderProps {
    totalJobs: number;
    onCreateNew?: () => void;
}

export default function JobsListHeader({ totalJobs, onCreateNew }: JobsListHeaderProps) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="text-xl font-bold text-slate-900">
                    Bài đăng tuyển dụng({totalJobs})
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                    Quản lý và theo dõi tất cả bài đăng tuyển dụng của bạn
                </p>
            </div>
            <button
                onClick={onCreateNew}
                className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
                <Plus size={18} />
                Đăng tin mới
            </button>
        </div>
    );
}
