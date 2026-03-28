'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { AlertCircle, Users, Link as LinkIcon, Trash2 } from 'lucide-react';

interface JobPosting {
    _id: string;
    userId: string;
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

interface APIJob {
    _id: string;
    userId: string;
    jobTitle: string;
    companyName: string;
    companyLogo?: string;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    jobCategory: string;
    jobType: string;
    createdAt: string;
    expiryDate: string;
    description: string;
    views?: number;
    applications?: number;
}

interface ApplicationDetail {
    _id: string;
    jobId: string;
    userId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
    createdAt: string;
    coverLetter: string;
    cv?: string;
    cvFile?: string | null;
    cvFileName?: string | null;
}

export default function AdminJobPostings() {
    const [jobs, setJobs] = useState<JobPosting[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [jobToDelete, setJobToDelete] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showApplicationsModal, setShowApplicationsModal] = useState(false);
    const [applications, setApplications] = useState<ApplicationDetail[]>([]);
    const [loadingApplications, setLoadingApplications] = useState(false);
    const [selectedJobTitle, setSelectedJobTitle] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'expired' | 'draft'>('all');
    const [sortBy, setSortBy] = useState<'newest' | 'views' | 'applications'>('newest');

    // Fetch all jobs (admin view)
    const fetchJobPostings = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch all jobs without userId filter (admin view)
            const response = await fetch(`/api/jobs?isAdmin=true&limit=500&t=${Date.now()}`, { cache: 'no-store' });
            if (!response.ok) {
                throw new Error('Không thể tải danh sách bài đăng');
            }

            const data = await response.json();
            const jobsData: APIJob[] = data.data || [];

            const jobs: JobPosting[] = jobsData.map((job: APIJob) => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const expiryDate = new Date(job.expiryDate);
                expiryDate.setHours(0, 0, 0, 0);

                const isExpired = expiryDate < today;

                return {
                    _id: job._id,
                    userId: job.userId,
                    title: job.jobTitle,
                    company: job.companyName,
                    logo: job.companyLogo || '',
                    location: job.location,
                    salary: job.salaryType === 'agreement'
                        ? 'Thỏa thuận'
                        : `${job.salaryFrom} - ${job.salaryTo}`,
                    category: job.jobCategory,
                    type: job.jobType,
                    createdAt: job.createdAt,
                    expiryDate: job.expiryDate,
                    status: isExpired ? 'expired' : 'active',
                    views: job.views || 0,
                    applications: job.applications || 0,
                };
            });

            setJobs(jobs);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchJobPostings();
    }, [fetchJobPostings]);

    const handleDelete = useCallback(
        async (jobId: string) => {
            try {
                const response = await fetch(`/api/jobs/${jobId}?userId=admin`, { method: 'DELETE' });
                if (!response.ok) {
                    throw new Error('Không thể xóa bài đăng');
                }

                setJobs((prev) => prev.filter((job) => job._id !== jobId));
                setError(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Lỗi khi xóa bài đăng');
            }
        },
        []
    );

    const handleDeleteJob = (jobId: string | null) => {
        if (jobId) {
            handleDelete(jobId);
        }
        setShowDeleteModal(false);
        setJobToDelete(null);
    };

    const fetchApplications = useCallback(async (jobId: string, jobTitle: string) => {
        try {
            setLoadingApplications(true);
            const response = await fetch(`/api/applications?jobId=${jobId}&isAdmin=true`);
            if (!response.ok) {
                throw new Error('Không thể tải danh sách ứng tuyển');
            }

            const data = await response.json();
            setApplications(data.data || []);
            setSelectedJobTitle(jobTitle);
            setShowApplicationsModal(true);
        } catch (err) {
            console.error('Error fetching applications:', err);
            setApplications([]);
            setShowApplicationsModal(true);
        } finally {
            setLoadingApplications(false);
        }
    }, []);

    const handleViewApplications = (jobId: string, jobTitle: string) => {
        fetchApplications(jobId, jobTitle);
    };

    const handleCopyLink = (jobId: string) => {
        const link = `${window.location.origin}/forum/job/${jobId}`;
        navigator.clipboard.writeText(link);
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { label: string; bg: string; text: string }> = {
            active: { label: 'Đang hoạt động', bg: 'bg-green-100', text: 'text-green-700' },
            expired: { label: 'Hết hạn', bg: 'bg-gray-100', text: 'text-gray-700' },
            draft: { label: 'Nháp', bg: 'bg-yellow-100', text: 'text-yellow-700' },
        };

        const s = statusMap[status] || statusMap.active;
        return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}>{s.label}</span>;
    };

    const getApplicationStatusBadge = (status: string) => {
        const statusMap: Record<string, { bg: string; text: string }> = {
            pending: { bg: 'bg-yellow-100', text: 'text-yellow-700' },
            reviewed: { bg: 'bg-blue-100', text: 'text-blue-700' },
            accepted: { bg: 'bg-green-100', text: 'text-green-700' },
            rejected: { bg: 'bg-red-100', text: 'text-red-700' },
        };

        const s = statusMap[status] || statusMap.pending;
        return <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${s.bg} ${s.text}`}>{status}</span>;
    };

    const filteredJobs = jobs
        .filter((job) => job._id && (filterStatus === 'all' || job.status === filterStatus))
        .sort((a, b) => {
            if (sortBy === 'newest') {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            } else if (sortBy === 'views') {
                return b.views - a.views;
            } else if (sortBy === 'applications') {
                return b.applications - a.applications;
            }
            return 0;
        });

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-orange-500"></div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {error && (
                <div className="flex gap-3 rounded-lg bg-red-50 p-4 text-red-700">
                    <AlertCircle size={20} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {/* Filters */}
            <div className="flex gap-4 flex-wrap">
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'expired' | 'draft')}
                    className="px-4 py-2 rounded-lg border border-slate-300 focus:border-orange-500 outline-none"
                >
                    <option value="all">Tất cả</option>
                    <option value="active">Đang hoạt động</option>
                    <option value="expired">Hết hạn</option>
                    <option value="draft">Nháp</option>
                </select>

                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'views' | 'applications')}
                    className="px-4 py-2 rounded-lg border border-slate-300 focus:border-orange-500 outline-none"
                >
                    <option value="newest">Mới nhất</option>
                    <option value="views">Lượt xem</option>
                    <option value="applications">Ứng tuyển</option>
                </select>
            </div>

            {/* Jobs Table */}
            {filteredJobs.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center text-slate-600">
                    Không có bài đăng tuyển dụng
                </div>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">Công ty</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">Vị trí</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">Địa điểm</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-slate-900">Trạng thái</th>
                                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-900">Lượt xem</th>
                                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-900">Ứng tuyển</th>
                                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-900">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {filteredJobs.map((job) => (
                                <tr key={job._id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 text-sm">
                                        <div className="flex items-center gap-2">
                                            {job.logo && (
                                                <Image
                                                    src={job.logo}
                                                    alt={job.company}
                                                    width={32}
                                                    height={32}
                                                    className="rounded object-cover"
                                                />
                                            )}
                                            <span className="font-medium text-slate-900">{job.company}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-slate-700">{job.title}</td>
                                    <td className="px-4 py-3 text-sm text-slate-700">{job.location}</td>
                                    <td className="px-4 py-3 text-sm">{getStatusBadge(job.status)}</td>
                                    <td className="px-4 py-3 text-center text-sm text-slate-700">👁️ {job.views}</td>
                                    <td className="px-4 py-3 text-center text-sm text-slate-700">📝 {job.applications}</td>
                                    <td className="px-4 py-3 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <button
                                                onClick={() => handleViewApplications(job._id, job.title)}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                title="Xem ứng tuyển"
                                            >
                                                <Users size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleCopyLink(job._id)}
                                                className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                                                title="Sao chép link"
                                            >
                                                <LinkIcon size={18} />
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setJobToDelete(job._id);
                                                    setShowDeleteModal(true);
                                                }}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                                title="Xóa"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Xóa bài đăng</h3>
                        <p className="text-slate-600 mb-4">Bạn có chắc chắn muốn xóa bài đăng này?</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setJobToDelete(null);
                                }}
                                className="flex-1 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={() => handleDeleteJob(jobToDelete)}
                                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
                            >
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Applications Modal */}
            {showApplicationsModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-lg bg-white shadow-lg">
                        <div className="sticky top-0 border-b border-slate-200 bg-white p-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Ứng tuyển cho: {selectedJobTitle}</h3>
                                <p className="text-sm text-slate-600 mt-1">Tổng: {applications.length} ứng viên</p>
                            </div>
                            <button
                                onClick={() => setShowApplicationsModal(false)}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6">
                            {loadingApplications ? (
                                <div className="flex justify-center py-8">
                                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-orange-500"></div>
                                </div>
                            ) : applications.length === 0 ? (
                                <p className="text-center text-slate-600">Không có ứng tuyển nào</p>
                            ) : (
                                <div className="space-y-3">
                                    {applications.map((app) => (
                                        <div key={app._id} className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition">
                                            <div className="flex items-start justify-between gap-4">
                                                <div>
                                                    <h4 className="font-semibold text-slate-900">{app.fullName}</h4>
                                                    <p className="text-sm text-slate-600">{app.email}</p>
                                                    <p className="text-sm text-slate-600">{app.phoneNumber}</p>
                                                    {app.coverLetter && (
                                                        <p className="text-sm text-slate-700 mt-2 line-clamp-2">{app.coverLetter}</p>
                                                    )}
                                                    {app.cv && ( // legacy fallback
                                                        <a
                                                            href={app.cv}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-block mt-2 text-blue-600 underline text-sm"
                                                        >
                                                            Xem CV
                                                        </a>
                                                    )}
                                                    {app.cvFile && app.cvFileName && (
                                                        <a
                                                            href={`data:application/pdf;base64,${app.cvFile}`}
                                                            download={app.cvFileName}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-block mt-2 text-blue-600 underline text-sm"
                                                        >
                                                            Xem CV ({app.cvFileName})
                                                        </a>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    {getApplicationStatusBadge(app.status)}
                                                    <p className="text-xs text-slate-500 mt-2">
                                                        {new Date(app.createdAt).toLocaleDateString('vi-VN')}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
