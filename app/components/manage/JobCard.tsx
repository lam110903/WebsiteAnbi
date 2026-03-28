'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, Copy, Edit2, Trash2, FileText } from 'lucide-react';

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

interface JobCardProps {
    job: JobPosting;
    getStatusBadge: (status: string) => React.ReactNode;
    onViewApplications: (jobId: string) => void;
    onCopyLink: (jobId: string) => void;
    onEdit: (job: JobPosting) => void;
    onDelete: (jobId: string) => void;
}

export default function JobCard({
    job,
    getStatusBadge,
    onViewApplications,
    onCopyLink,
    onEdit,
    onDelete
}: JobCardProps) {
    return (
        <div className="rounded-lg border border-slate-200 bg-white p-4 transition hover:border-orange-300 hover:shadow-md">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3 sm:gap-4 flex-1 min-w-0">
                    {/* Company Logo */}
                    <div className="shrink-0">
                        {job.logo ? (
                            <Image
                                src={job.logo}
                                alt={job.company}
                                width={80}
                                height={80}
                                className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover border border-slate-200"
                            />
                        ) : (
                            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-linear-to-br from-orange-100 to-orange-200 flex items-center justify-center border border-slate-200">
                                <span className="text-sm font-bold text-orange-600">{job.company.charAt(0).toUpperCase()}</span>
                            </div>
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-3 mb-2 flex-wrap">
                            <h3 className="text-base font-semibold text-slate-900 line-clamp-2">{job.title}</h3>
                            {getStatusBadge(job.status)}
                        </div>
                        <p className="text-sm text-slate-600 mb-3">{job.company}</p>

                        <div className="grid grid-cols-2 gap-3 mb-3 sm:grid-cols-4 sm:gap-4">
                            <div>
                                <p className="text-xs text-slate-500">Vị trí</p>
                                <p className="text-sm font-medium text-slate-900">{job.location}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Lương</p>
                                <p className="text-sm font-medium text-orange-600">{job.salary}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Lượt xem</p>
                                <p className="text-sm font-medium text-slate-900">👁️ {job.views}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Ứng tuyển</p>
                                <p className="text-sm font-medium text-slate-900">📨 {job.applications}</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                            <span>📅 Đăng: {new Date(job.createdAt).toLocaleDateString('vi-VN')}</span>
                            {job.expiryDate && (
                                <span>⏰ Hết hạn: {new Date(job.expiryDate).toLocaleDateString('vi-VN')}</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        title="Xem bài đăng"
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <Link href={`/forum/job/${job.id}`} className="flex items-center justify-center">
                            <Eye size={18} />
                        </Link>
                    </button>

                    <button
                        onClick={() => onViewApplications(job.id)}
                        title={`Xem ${job.applications} ứng tuyển`}
                        className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <FileText size={18} />
                        {job.applications > 0 && (
                            <span className="absolute top-0 right-0 inline-flex items-center justify-center h-5 w-5 text-xs font-bold text-white bg-orange-500 rounded-full">
                                {job.applications > 99 ? '99+' : job.applications}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => onCopyLink(job.id)}
                        title="Sao chép liên kết"
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <Copy size={18} />
                    </button>

                    <button
                        onClick={() => onEdit(job)}
                        title="Sửa bài đăng"
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <Edit2 size={18} />
                    </button>

                    <button
                        onClick={() => onDelete(job.id)}
                        title="Xóa bài đăng"
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}
