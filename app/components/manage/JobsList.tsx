'use client';
import { Plus } from 'lucide-react';
import JobCard from './JobCard';

interface JobPosting {
    id: string;
    title: string;
    company: string;
    logo?: string;
    location: string;
    salary: string;
    category: string;
    type: string;
    createdAt: string;
    expiryDate?: string;
    status: 'active' | 'expired' | 'draft';
    views: number;
    applications: number;
}

interface JobsListProps {
    jobs: JobPosting[];
    userId: string;
    getStatusBadge: (status: string) => React.ReactNode;
    onViewApplications: (jobId: string) => void;
    onCopyLink: (jobId: string) => void;
    onEdit: (job: JobPosting) => void;
    onDelete: (jobId: string) => void;
    onCreateNew?: () => void;
}

export default function JobsList({
    jobs,
    userId,
    getStatusBadge,
    onViewApplications,
    onCopyLink,
    onEdit,
    onDelete,
    onCreateNew
}: JobsListProps) {
    if (jobs.length === 0) {
        return (
            <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                <div className="mb-4 flex justify-center">
                    <div className="rounded-full bg-orange-100 p-4">
                        <svg className="h-8 w-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15a23.931 23.931 0 01-9-1.745M12 21h9m-9 0a9 9 0 01-9-9m9 0a9 9 0 019-9m0 0h-9" />
                        </svg>
                    </div>
                </div>
                <p className="mb-1 text-lg font-semibold text-slate-900">Chưa có bài đăng nào</p>
                <p className="mb-6 text-slate-600">Bắt đầu đăng bài tuyển dụng để tìm ứng viên phù hợp</p>
                <button
                    onClick={onCreateNew}
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                    <Plus size={16} />
                    Đăng tin tuyển dụng
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {jobs.map((job, index) => (
                <JobCard
                    key={job.id ? `${userId}-${job.id}` : `${userId}-temp-${index}`}
                    job={job}
                    getStatusBadge={getStatusBadge}
                    onViewApplications={onViewApplications}
                    onCopyLink={onCopyLink}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}
