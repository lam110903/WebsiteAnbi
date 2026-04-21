'use client';
import { Clock3, MapPin, Sparkles, Zap, Plus } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import JobSearchBar from '@/app/components/ui/forum/JobSearchBar';
import JobPostingForm, { type JobPostingFormData } from '@/app/components/ui/forum/JobPostingForm';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';

type JobType = 'all' | 'full-time' | 'part-time' | 'internship' | 'other';
type JobCategory = 'all' | 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';

interface JobItem {
    id: string;
    userId: string; // ID của người đăng
    title: string;
    company: string;
    companyLogo?: string;
    category: Exclude<JobCategory, 'all'>;
    location: string;
    salary: string;
    type: Exclude<JobType, 'all'>;
    skills: string[];
    postedAt: string;
    urgent?: boolean;
}

// Removed mock jobItems - now fetching from API

const jobCategoryLabel: Record<JobCategory, string> = {
    all: 'Tất cả ngành nghề',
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
    all: 'Tất cả hình thức',
    'full-time': 'Toàn thời gian',
    'part-time': 'Bán thời gian',
    internship: 'Thực tập',
    other: 'Khác',
};

// Helper function to transform API data
const transformJobData = (data: Record<string, unknown>): JobItem => ({
    ...data,
    id: data._id as string,
    userId: data.userId as string,
    title: data.jobTitle as string,
    company: data.companyName as string,
    category: data.jobCategory as Exclude<JobCategory, 'all'>,
    type: data.jobType as Exclude<JobType, 'all'>,
    location: data.location as string,
    salary: (data.salaryType as string) === 'range' ? `${data.salaryFrom} - ${data.salaryTo}` : 'Thỏa thuận',
    skills: (data.requirements as string[]) || [],
    postedAt: new Date(data.createdAt as string | number | Date).toLocaleDateString('vi-VN'),
    companyLogo: data.companyLogo as string | undefined,
    urgent: data.urgent as boolean | undefined,
});

function ForumJobPage() {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [jobs, setJobs] = useState<JobItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [keyword, setKeyword] = useState('');
    const [activeType, setActiveType] = useState<JobType>('all');
    const [activeCategory, setActiveCategory] = useState<JobCategory>('all');
    const [activeLocation, setActiveLocation] = useState<string>('all');
    const [isJobFormOpen, setIsJobFormOpen] = useState(false);
    const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
    const [displayLimit, setDisplayLimit] = useState(20); // Pagination

    // Fetch jobs once with lazy loading
    useEffect(() => {
        const controller = new AbortController();

        const fetchJobs = async () => {
            try {
                setIsLoading(true);
                const response = await fetch('/api/jobs?limit=500', {
                    signal: controller.signal,
                });
                const result = await response.json();

                if (result.success && Array.isArray(result.data)) {
                    const transformedJobs = result.data.map(transformJobData);
                    setJobs(transformedJobs);

                    // Fetch applications after setting jobs
                    if (user?.uid) {
                        fetchUserApplications(transformedJobs, user.uid);
                    }
                }
            } catch (error) {
                if (error instanceof Error && error.name !== 'AbortError') {
                    console.error('Error fetching jobs:', error);
                }
            } finally {
                setIsLoading(false);
            }
        };

        fetchJobs();
        return () => controller.abort();
    }, [user?.uid]);

    // Fetch user applications more efficiently
    const fetchUserApplications = useCallback(async (jobList: JobItem[], userId: string) => {
        if (!jobList.length) return;

        try {
            const jobIds = jobList.map(j => j.id);
            // Batch check applications instead of individual requests
            const response = await fetch('/api/applications/check-batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jobIds, userId }),
            }).catch(() => null);

            if (response?.ok) {
                const result = await response.json();
                if (result.success && Array.isArray(result.appliedIds)) {
                    setAppliedJobIds(new Set(result.appliedIds));
                }
            }
        } catch (error) {
            console.error('Error fetching applications:', error);
        }
    }, []);

    const locationOptions = useMemo(() => {
        const uniqueLocations = Array.from(new Set(jobs.map((job) => job.location)));
        return ['all', ...uniqueLocations];
    }, [jobs]);

    const handleJobPostingSubmit = async (formData: JobPostingFormData) => {
        try {
            if (!user?.uid) {
                alert('Vui lòng đăng nhập để đăng tin');
                return;
            }

            const formDataToSend = new FormData();
            formDataToSend.append('userId', user.uid);
            formDataToSend.append('companyName', formData.companyName);
            formDataToSend.append('jobTitle', formData.jobTitle);
            formDataToSend.append('description', formData.description);
            formDataToSend.append('jobType', formData.jobType);
            formDataToSend.append('jobCategory', formData.jobCategory);
            formDataToSend.append('location', formData.location);
            formDataToSend.append('salaryFrom', formData.salaryFrom);
            formDataToSend.append('salaryTo', formData.salaryTo);
            formDataToSend.append('salaryType', formData.salaryType);
            formDataToSend.append('hiringQuantity', formData.hiringQuantity.toString());
            formDataToSend.append('qualification', formData.qualification);
            formDataToSend.append('benefits', formData.benefits);
            formDataToSend.append('workingTime', formData.workingTime);
            formDataToSend.append('displayDuration', formData.displayDuration.toString());
            formDataToSend.append('expiryDate', formData.expiryDate);
            formDataToSend.append('agreeTerms', formData.agreeTerms.toString());
            formDataToSend.append('requirements', JSON.stringify(formData.requirements));

            if (formData.companyLogo) {
                formDataToSend.append('companyLogo', formData.companyLogo);
            }

            const response = await fetch('/api/jobs', {
                method: 'POST',
                body: formDataToSend,
            });

            const result = await response.json();

            if (result.success) {
                alert('Tin tuyển dụng được đăng thành công!');
                // Refresh jobs list
                const jobsResponse = await fetch('/api/jobs?limit=500');
                const jobsResult = await jobsResponse.json();
                if (jobsResult.success && Array.isArray(jobsResult.data)) {
                    const transformedJobs = jobsResult.data.map(transformJobData);
                    setJobs(transformedJobs);
                    setDisplayLimit(20); // Reset pagination
                }
            } else {
                alert(`Lỗi: ${result.error}`);
            }
        } catch (error) {
            console.error('Error posting job:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        }
    };

    const filteredJobs = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase();

        return jobs.filter((job) => {
            const typeMatch = activeType === 'all' || job.type === activeType;
            const categoryMatch = activeCategory === 'all' || job.category === activeCategory;
            const locationMatch = activeLocation === 'all' || job.location === activeLocation;
            const keywordMatch =
                normalizedKeyword.length === 0 ||
                job.title.toLowerCase().includes(normalizedKeyword) ||
                job.company.toLowerCase().includes(normalizedKeyword) ||
                job.skills.some((skill) => skill.toLowerCase().includes(normalizedKeyword));

            return typeMatch && categoryMatch && locationMatch && keywordMatch;
        });
    }, [activeCategory, activeLocation, activeType, keyword, jobs]);

    // Only render displayLimit items
    const displayedJobs = useMemo(() => filteredJobs.slice(0, displayLimit), [filteredJobs, displayLimit]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
            <NotifiMMO />
            <HeaderMMO searchKeyword={searchKeyword} onSearchChange={setSearchKeyword} />

            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center rounded-lg bg-orange-500 p-3">
                            <Zap size={24} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Tìm việc nhanh</h1>
                            <p className="text-sm text-slate-600">Tìm việc nhanh, tuyển dụng đúng người !</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsJobFormOpen(true)}
                        className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white transition hover:bg-orange-600 hover:shadow-lg"
                        title="Đăng tin tuyển dụng"
                    >
                        <Plus size={20} />
                        <span className="hidden sm:inline">Bạn là nhà tuyển dụng</span>
                    </button>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <JobSearchBar
                        keyword={keyword}
                        onKeywordChange={setKeyword}
                        activeCategory={activeCategory}
                        onCategoryChange={setActiveCategory}
                        activeLocation={activeLocation}
                        onLocationChange={setActiveLocation}
                        activeType={activeType}
                        onTypeChange={setActiveType}
                        locationOptions={locationOptions}
                        jobCategoryLabel={jobCategoryLabel}
                        jobTypeLabel={jobTypeLabel}
                    />
                </div>

                {/* Jobs Grid */}
                <section>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {!isLoading && displayedJobs.map((job) => {
                            const isNewPost = !!job.userId;
                            const isOwner = isNewPost && user?.uid === job.userId;
                            return (
                                <div
                                    key={job.id}
                                    onClick={() => router.push(`/forum/job/${job.id}`)}
                                    className="group relative cursor-pointer rounded-lg border border-orange-200 bg-white p-4 transition hover:border-orange-400 hover:shadow-lg sm:p-6"
                                >
                                    {/* Urgent Badge
                                    <div className="absolute -right-2 -top-2 flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                                        <Zap size={12} />
                                        CẦN NGAY
                                    </div> */}

                                    <div className="flex gap-4">
                                        {job.companyLogo && (
                                            <div className="relative h-16 w-16 shrink-0">
                                                <Image
                                                    src={job.companyLogo}
                                                    alt={job.company}
                                                    fill
                                                    className="rounded-lg object-cover"
                                                />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-slate-900 group-hover:text-red-600 truncate">
                                                        {job.title}
                                                    </h3>
                                                    <p className="text-sm text-slate-600">{job.company}</p>
                                                </div>
                                            </div>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                                                    {jobCategoryLabel[job.category]}
                                                </span>
                                                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                                                    {jobTypeLabel[job.type as JobType]}
                                                </span>
                                            </div>
                                            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                                                <div className="flex items-center gap-1">
                                                    <MapPin size={14} />
                                                    {job.location}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Clock3 size={14} />
                                                    {job.postedAt}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="font-semibold text-red-600">{job.salary}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {!isLoading && displayedJobs.length > 0 && displayedJobs.length < filteredJobs.length && (
                            <div className="col-span-1 md:col-span-2 mt-4 text-center">
                                <button
                                    onClick={() => setDisplayLimit(prev => prev + 20)}
                                    className="rounded-lg bg-red-500 px-6 py-2 font-semibold text-white transition hover:bg-red-600"
                                >
                                    Xem thêm
                                </button>
                            </div>
                        )}

                        {isLoading && (
                            <>
                                {Array(6).fill(0).map((_, i) => (
                                    <div key={i} className="h-48 animate-pulse rounded-lg bg-slate-200" />
                                ))}
                            </>
                        )}

                        {!isLoading && filteredJobs.length === 0 && (
                            <div className="col-span-1 md:col-span-2 rounded-lg bg-white p-12 text-center">
                                <p className="text-slate-600">Không có tin phù hợp với từ khóa hoặc bộ lọc hiện tại.</p>
                            </div>
                        )}
                    </div>
                </section>

                <JobPostingForm
                    isOpen={isJobFormOpen}
                    onClose={() => setIsJobFormOpen(false)}
                    onSubmit={handleJobPostingSubmit}
                />
            </main>
        </div>
    );
}
export default ForumJobPage;