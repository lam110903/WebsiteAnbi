'use client';
import { Clock3, MapPin, ArrowLeft, AlertCircle, Edit2, Trash2, DollarSign, Clock, Eye, Mail } from 'lucide-react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import JobApplicationForm from '@/app/components/ui/forum/JobApplicationForm';
import JobEditModal, { type JobEditFormData } from '@/app/components/ui/forum/JobEditModal';

type JobCategory = 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';
type JobType = 'full-time' | 'part-time' | 'internship' | 'other';

interface JobDetail {
    _id: string;
    userId: string; // ID của người đăng
    companyName: string;
    companyLogo?: string;
    jobTitle: string;
    description: string;
    jobType: JobType;
    jobCategory: JobCategory;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    hiringQuantity: number;
    qualification: string;
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number;
    expiryDate: string;
    agreeTerms: boolean;
    urgent?: boolean;
    views?: number;
    applications?: number;
    createdAt: string;
    updatedAt: string;
}



const jobCategoryLabel: Record<JobCategory, string> = {
    seo: 'SEO',
    ads: 'Quảng cáo',
    development: 'Lập trình',
    design: 'Thiết kế',
    marketing: 'Marketing',
    sales: 'Bán hàng',
    accounting: 'Kế toán',
    hr: 'Nhân sự',
    support: 'CSKH / Vận hành',
    content: 'Content / Copywriting',
    video: 'Video / Multimedia',
    ecommerce: 'E-commerce',
    business: 'Kinh doanh / Quản lý',
    other: 'Khác',
};

const jobTypeLabel: Record<JobType, string> = {
    'full-time': 'Toàn thời gian',
    'part-time': 'Bán thời gian',
    internship: 'Thực tập',
    other: 'Khác',
};

export default function JobDetailPage() {
    const params = useParams();
    const jobId = String(params?.id ?? '');
    const { user } = useFirebaseAuth(); // Get current user

    const [job, setJob] = useState<JobDetail | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [relatedJobs, setRelatedJobs] = useState<JobDetail[]>([]);
    const [isApplicationFormOpen, setIsApplicationFormOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [hasApplied, setHasApplied] = useState(false);

    useEffect(() => {
        const fetchJobDetail = async () => {
            try {
                setIsLoading(true);

                // Sync applications count before fetching job details
                try {
                    await fetch(`/api/jobs/sync-applications?jobId=${jobId}`, { method: 'POST' });
                } catch (syncError) {
                    console.error('Error syncing applications:', syncError);
                    // Don't fail if sync fails
                }

                const response = await fetch(`/api/jobs/${jobId}?t=${Date.now()}`, { cache: 'no-store' });
                const result = await response.json();

                if (result.success) {
                    const jobData = result.data;

                    setJob(jobData);

                    // Track view
                    try {
                        const viewResponse = await fetch(`/api/jobs/${jobId}`, {
                            method: 'PATCH',
                        });
                        const viewResult = await viewResponse.json();
                        if (viewResult.success && viewResult.data) {
                            // Update job with incremented views
                            setJob(viewResult.data);
                        }
                    } catch (viewError) {
                        console.error('Error tracking view:', viewError);
                        // Don't throw - this is non-critical
                    }

                    // Check if user has applied
                    if (user?.uid) {
                        const checkResponse = await fetch(`/api/applications/check-application?jobId=${jobId}&userId=${user.uid}`);
                        const checkResult = await checkResponse.json();
                        if (checkResult.success) {
                            setHasApplied(checkResult.hasApplied);
                        }
                    }

                    // Fetch related jobs
                    const relatedResponse = await fetch(`/api/jobs?category=${jobData.jobCategory}&limit=6`);
                    const relatedResult = await relatedResponse.json();
                    if (relatedResult.success) {
                        // Filter out current job and limit to 5 related jobs
                        const filtered = relatedResult.data.filter((j: JobDetail) => j._id !== jobId).slice(0, 5);
                        setRelatedJobs(filtered);
                    }
                } else {
                    setError(result.error || 'Không tìm thấy công việc');
                }
            } catch (err) {
                console.error('Error fetching job detail:', err);
                setError('Có lỗi xảy ra khi tải thông tin công việc');
            } finally {
                setIsLoading(false);
            }
        };

        if (jobId) {
            fetchJobDetail();

            // Set up auto-refresh interval to check for updates every 5 seconds
            const refreshInterval = setInterval(() => {
                fetch(`/api/jobs/${jobId}?t=${Date.now()}`, { cache: 'no-store' })
                    .then(res => res.json())
                    .then(result => {
                        if (result.success && result.data) {
                            setJob(result.data);
                        }
                    })
                    .catch(err => console.error('Auto-refresh error:', err));
            }, 5000);

            // Cleanup interval on unmount
            return () => clearInterval(refreshInterval);
        }
    }, [jobId, user?.uid]);



    const handleDeleteJob = async () => {
        if (!user?.uid) {
            alert('Vui lòng đăng nhập');
            return;
        }

        if (!confirm('Bạn chắc chắn muốn xóa tin tuyển dụng này?')) {
            return;
        }

        try {
            const response = await fetch(`/api/jobs/${jobId}?userId=${user.uid}`, {
                method: 'DELETE',
            });
            const result = await response.json();

            if (result.success) {
                alert('Tin tuyển dụng được xóa thành công');
                window.location.href = '/forum/job';
            } else {
                alert(`Lỗi: ${result.error}`);
            }
        } catch (err) {
            console.error('Error deleting job:', err);
            alert('Có lỗi xảy ra khi xóa tin');
        }
    };

    const handleApplicationSubmit = async (data: { fullName: string; email: string; phoneNumber: string; cv: File | null; coverLetter: string }) => {
        if (!user?.uid) {
            alert('Vui lòng đăng nhập');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('jobId', jobId);
            formData.append('userId', user.uid);
            formData.append('fullName', data.fullName);
            formData.append('email', data.email);
            formData.append('phoneNumber', data.phoneNumber);
            formData.append('coverLetter', data.coverLetter);
            if (data.cv) {
                formData.append('cv', data.cv);
            }

            const response = await fetch('/api/applications', {
                method: 'POST',
                body: formData,
            });
            const result = await response.json();

            if (result.success) {
                alert('Ứng tuyển thành công!');
                setIsApplicationFormOpen(false);
                setHasApplied(true);

                // Aggressive refresh after application
                try {
                    // First sync
                    await fetch(`/api/jobs/sync-applications?jobId=${jobId}`, { method: 'POST' });

                    // Wait a bit
                    await new Promise(resolve => setTimeout(resolve, 500));

                    // Fetch fresh data (force no cache)
                    const refreshResponse = await fetch(`/api/jobs/${jobId}?t=${Date.now()}&force=true`, {
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache, no-store, must-revalidate',
                            'Pragma': 'no-cache',
                            'Expires': '0'
                        }
                    });
                    const refreshResult = await refreshResponse.json();
                    if (refreshResult.success && refreshResult.data) {
                        setJob(refreshResult.data);
                        console.log('Job refreshed after application:', refreshResult.data.applications);
                    }
                } catch (refreshError) {
                    console.error('Error refreshing job data:', refreshError);
                }
            } else {
                throw new Error(result.error || 'Có lỗi xảy ra');
            }
        } catch (err) {
            console.error('Error submitting application:', err);
            throw err;
        }
    };

    const handleEditSubmit = async (updatedData: JobEditFormData) => {
        if (!user?.uid) {
            alert('Vui lòng đăng nhập');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('userId', user.uid);
            formData.append('companyName', updatedData.companyName);
            formData.append('jobTitle', updatedData.jobTitle);
            formData.append('description', updatedData.description);
            formData.append('jobType', updatedData.jobType);
            formData.append('jobCategory', updatedData.jobCategory);
            formData.append('location', updatedData.location);
            formData.append('salaryFrom', updatedData.salaryFrom);
            formData.append('salaryTo', updatedData.salaryTo);
            formData.append('salaryType', updatedData.salaryType);
            formData.append('hiringQuantity', String(updatedData.hiringQuantity));
            formData.append('qualification', updatedData.qualification);
            formData.append('requirements', JSON.stringify(updatedData.requirements));
            formData.append('benefits', updatedData.benefits);
            formData.append('workingTime', updatedData.workingTime);
            formData.append('displayDuration', String(updatedData.displayDuration));
            formData.append('agreeTerms', String(updatedData.agreeTerms));

            if (updatedData.companyLogo instanceof File) {
                formData.append('companyLogo', updatedData.companyLogo);
            }

            const response = await fetch(`/api/jobs/${jobId}`, {
                method: 'PUT',
                body: formData,
            });
            const result = await response.json();

            if (result.success) {
                alert('Cập nhật công việc thành công!');
                setIsEditModalOpen(false);
                // Refresh job data
                const refreshResponse = await fetch(`/api/jobs/${jobId}`);
                const refreshResult = await refreshResponse.json();
                if (refreshResult.success) {
                    setJob(refreshResult.data);
                }
            } else {
                throw new Error(result.error || 'Có lỗi xảy ra');
            }
        } catch (err) {
            console.error('Error updating job:', err);
            throw err;
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fff7ed_0%,#ffffff_40%,#f8fafc_100%)]">
                <NotifiMMO />
                <HeaderMMO searchKeyword="" onSearchChange={() => { }} />
                <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                        Đang tải thông tin công việc...
                    </div>
                </main>
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fff7ed_0%,#ffffff_40%,#f8fafc_100%)]">
                <NotifiMMO />
                <HeaderMMO searchKeyword="" onSearchChange={() => { }} />
                <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
                    <Link
                        href="/forum/job"
                        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
                    >
                        <ArrowLeft size={16} />
                        Quay lại danh sách
                    </Link>
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle size={20} className="mt-1 text-red-600 shrink-0" />
                            <div>
                                <h3 className="font-semibold text-red-900">Oops!</h3>
                                <p className="mt-1 text-sm text-red-800">{error || 'Không tìm thấy công việc này'}</p>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    const salaryDisplay = job.salaryType === 'range' ? `${job.salaryFrom} - ${job.salaryTo}` : 'Thỏa thuận';
    const postedDate = new Date(job.createdAt).toLocaleDateString('vi-VN');

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fff7ed_0%,#ffffff_40%,#f8fafc_100%)]">
            <NotifiMMO />
            <HeaderMMO searchKeyword="" onSearchChange={() => { }} />

            <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                <Link
                    href="/forum/job"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
                >
                    <ArrowLeft size={16} />
                    Quay lại danh sách
                </Link>

                <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1fr_320px]">
                    {/* Main Job Detail - Left Column */}
                    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                        {/* Header */}
                        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex gap-4">
                                {job.companyLogo && (
                                    <div className="shrink-0">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={job.companyLogo}
                                            alt={`${job.companyName} logo`}
                                            className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                                        />
                                    </div>
                                )}
                                <div>
                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                                        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{job.jobTitle}</h1>
                                        {job.urgent && (
                                            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                                                Tuyển gấp
                                            </span>
                                        )}
                                        {hasApplied && (
                                            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-600 flex items-center gap-1">
                                                ✓ Đã ứng tuyển
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-lg font-medium text-slate-600">{job.companyName}</p>
                                </div>
                            </div>
                        </div>

                        {/* Meta Information */}
                        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Ngành nghề</p>
                                <p className="mt-1 font-semibold text-slate-900">{jobCategoryLabel[job.jobCategory]}</p>
                            </div>
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Hình thức</p>
                                <p className="mt-1 font-semibold text-slate-900">{jobTypeLabel[job.jobType]}</p>
                            </div>
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Địa điểm</p>
                                <p className="mt-1 font-semibold text-slate-900 flex items-center gap-1">
                                    <MapPin size={14} />
                                    {job.location}
                                </p>
                            </div>
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Mức lương</p>
                                <p className="mt-1 font-semibold text-orange-600">{salaryDisplay}</p>
                            </div>
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Số lượng tuyển</p>
                                <p className="mt-1 font-semibold text-slate-900">{job.hiringQuantity} người</p>
                            </div>
                            <div className="rounded-lg bg-orange-50 p-3">
                                <p className="text-xs font-medium text-slate-600">Bằng cấp</p>
                                <p className="mt-1 font-semibold text-slate-900">{job.qualification}</p>
                            </div>
                        </div>

                        {/* Additional Info */}
                        <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6 text-sm text-slate-600">
                            <span className="flex items-center gap-1">
                                <Clock3 size={14} /> Hết hạn vào: {postedDate}
                            </span>
                            <span>Thời gian làm việc: <span className="font-semibold text-slate-900">{job.workingTime}</span></span>
                            {job.views !== undefined && (
                                <span className="flex items-center gap-1">
                                    <Eye size={14} /> Lượt xem: <span className="font-semibold text-slate-900">{job.views}</span>
                                </span>
                            )}
                            {job.applications !== undefined && (
                                <span className="flex items-center gap-1">
                                    <Mail size={14} /> Ứng tuyển: <span className="font-semibold text-slate-900">{job.applications}</span>
                                </span>
                            )}
                        </div>

                        {/* Description */}
                        <div className="mb-6">
                            <h2 className="mb-3 text-lg font-bold text-slate-900">Mô tả công việc</h2>
                            <div className="prose prose-sm max-w-none rounded-lg bg-slate-50 p-4 text-slate-700">
                                <p className="whitespace-pre-wrap">{job.description}</p>
                            </div>
                        </div>

                        {/* Requirements */}
                        {job.requirements && job.requirements.length > 0 && (
                            <div className="mb-6">
                                <h2 className="mb-3 text-lg font-bold text-slate-900">Yêu cầu công việc</h2>
                                <ul className="space-y-2">
                                    {job.requirements.map((requirement, index) => (
                                        <li key={index} className="flex gap-3 text-slate-700">
                                            <span className="mt-1.5 inline-block h-1.5 w-1.5 rounded-full bg-orange-500 shrink-0" />
                                            {requirement}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Benefits */}
                        {job.benefits && (
                            <div className="mb-6">
                                <h2 className="mb-3 text-lg font-bold text-slate-900">Quyền lợi</h2>
                                <div className="rounded-lg bg-slate-50 p-4 text-slate-700">
                                    <p className="whitespace-pre-wrap">{job.benefits}</p>
                                </div>
                            </div>
                        )}

                        {/* CTA Button */}
                        <div className="border-t border-slate-100 pt-6 flex gap-3">
                            {user?.uid === job.userId ? (
                                <>
                                    <button
                                        onClick={() => setIsEditModalOpen(true)}
                                        className="flex-1 rounded-lg bg-blue-500 px-4 py-2 font-semibold text-white transition hover:bg-blue-600 flex items-center justify-center gap-2">
                                        <Edit2 size={16} />
                                        Chỉnh sửa
                                    </button>
                                    <button
                                        onClick={handleDeleteJob}
                                        className="flex-1 rounded-lg bg-red-500 px-4 py-2 font-semibold text-white transition hover:bg-red-600 flex items-center justify-center gap-2"
                                    >
                                        <Trash2 size={16} />
                                        Xóa
                                    </button>
                                </>
                            ) : (
                                hasApplied ? (
                                    <button
                                        disabled
                                        className="flex-1 rounded-lg bg-green-500 px-4 py-2 font-semibold text-white transition flex items-center justify-center gap-2 cursor-not-allowed"
                                    >
                                        ✓ Đã ứng tuyển thành công
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setIsApplicationFormOpen(true)}
                                        disabled={!user}
                                        className={`flex-1 rounded-lg px-4 py-2 font-semibold text-white transition flex items-center justify-center gap-2 ${user ? 'bg-orange-500 hover:bg-orange-600 cursor-pointer' : 'bg-gray-400 cursor-not-allowed'
                                            }`}
                                    >
                                        {user ? 'Ứng tuyển ngay' : 'Đăng nhập để ứng tuyển'}
                                    </button>
                                )
                            )}
                        </div>

                        {/* Report Section */}
                        <div className="mt-8 border-t border-slate-100 pt-6">
                            <div className="rounded-lg bg-amber-50 p-4 border border-amber-200">
                                <p className="text-sm text-slate-700">
                                    <span className="font-semibold text-amber-900">Báo cáo tin tuyển dụng:</span> Nếu bạn thấy rằng tin tuyển dụng này không đúng hoặc có dấu hiệu lừa đảo, hãy{' '}
                                    <button className="font-semibold text-amber-700 hover:text-amber-800 underline">
                                        phản ánh với chúng tôi
                                    </button>
                                    .
                                </p>
                            </div>
                        </div>
                    </article>

                    {/* Related Jobs Section - Right Sidebar */}
                    {relatedJobs.length > 0 && (
                        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                            <h2 className="mb-4 text-lg font-bold text-slate-900">Các việc làm liên quan</h2>
                            <div className="space-y-3">
                                {relatedJobs.map((relatedJob) => {
                                    const relatedSalary = relatedJob.salaryType === 'range' ? `${relatedJob.salaryFrom} - ${relatedJob.salaryTo}` : 'Thỏa thuận';
                                    const expiryDays = Math.ceil((new Date(relatedJob.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                                    return (
                                        <Link
                                            key={relatedJob._id}
                                            href={`/forum/job/${relatedJob._id}`}
                                            className="group block rounded-lg border border-slate-200 bg-white p-3 transition hover:border-orange-300 hover:shadow-md relative"
                                        >
                                            {/* Title */}
                                            <h3 className="text-base font-bold text-slate-900 group-hover:text-orange-600 line-clamp-2 mb-2">
                                                {relatedJob.jobTitle}
                                            </h3>

                                            {/* Company Logo */}
                                            {relatedJob.companyLogo && (
                                                <div className="mb-3">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={relatedJob.companyLogo}
                                                        alt={`${relatedJob.companyName} logo`}
                                                        className="h-14 w-14 rounded-full border border-slate-200 object-cover"
                                                    />
                                                </div>
                                            )}

                                            {/* Company Name */}
                                            <p className="text-sm text-slate-600 font-medium line-clamp-1 mb-1">{relatedJob.companyName}</p>

                                            {/* Salary with Icon */}
                                            <div className="flex items-center gap-2 mb-1 text-sm">
                                                <DollarSign size={14} className="text-orange-600 shrink-0" />
                                                <span className="text-orange-600 font-semibold">{relatedSalary}</span>
                                            </div>

                                            {/* Location with Icon */}
                                            <div className="flex items-center gap-2 mb-2 text-sm text-slate-600">
                                                <MapPin size={14} className="shrink-0" />
                                                <span>{relatedJob.location}</span>
                                            </div>

                                            {/* Expiry Days with Icon */}
                                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                                <Clock size={14} className="shrink-0" />
                                                <span>Còn {expiryDays} ngày</span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        </aside>
                    )}
                </div>
            </main>

            {/* Application Form Modal */}
            {job && (
                <JobApplicationForm
                    jobTitle={job.jobTitle}
                    companyName={job.companyName}
                    isOpen={isApplicationFormOpen}
                    onClose={() => setIsApplicationFormOpen(false)}
                    onSubmit={handleApplicationSubmit}
                />
            )}

            {/* Edit Job Modal */}
            {job && (
                <JobEditModal
                    job={job}
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    onSubmit={handleEditSubmit}
                />
            )}

        </div>
    );
}
