'use client';
import { Clock3, MapPin, Sparkles } from 'lucide-react';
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
        <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fff7ed_0%,#ffffff_40%,#f8fafc_100%)]">
            <NotifiMMO />
            <HeaderMMO searchKeyword={searchKeyword} onSearchChange={setSearchKeyword} />

            <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                <section className="relative overflow-hidden rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8">
                    <div className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-orange-100/70 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-amber-100/60 blur-2xl" />

                    <div className="relative">
                        <div className="max-w-3xl">
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                                <Sparkles size={14} />
                                Kết nối việc làm MMO, Digital, Tech
                            </div>
                            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">
                                Tìm việc nhanh, tuyển dụng đúng người
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                                Không gian tuyển dụng dành cho cộng đồng diễn đàn: từ SEO, Ads, Content đến Dev, Design và vận hành.
                                Lọc theo nhu cầu, ứng tuyển gọn, và theo dõi cơ hội mới mỗi ngày.
                            </p>
                        </div>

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
                </section>

                <section className="mt-6 flex flex-col-reverse gap-6 lg:grid lg:grid-cols-[1.5fr_0.5fr]">
                    <div className="space-y-4">
                        {!isLoading && displayedJobs.map((job) => {
                            const isNewPost = !!job.userId;
                            const isOwner = isNewPost && user?.uid === job.userId;
                            return (
                                <article
                                    key={job.id}
                                    onClick={() => router.push(`/forum/job/${job.id}`)}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md cursor-pointer"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex gap-4 flex-1">
                                            {job.companyLogo && (
                                                <div className="shrink-0">
                                                    <Image
                                                        src={job.companyLogo}
                                                        alt={`${job.company} logo`}
                                                        width={64}
                                                        height={64}
                                                        quality={75}
                                                        loading="lazy"
                                                        className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                                                    />
                                                </div>
                                            )}
                                            <div>
                                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                                                    {job.urgent && (
                                                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600">
                                                            Tuyển gấp
                                                        </span>
                                                    )}
                                                    {appliedJobIds.has(job.id) && (
                                                        <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-bold text-green-600">
                                                            ✓ Đã ứng tuyển
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm font-medium text-slate-600">{job.company}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                                        <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                                            {jobCategoryLabel[job.category]}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {job.location}</span>

                                        <span className="inline-flex items-center gap-1.5"><Clock3 size={14} /> {job.postedAt}</span>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                        <p className="text-sm font-semibold text-slate-800">Mức lương: <span className="text-orange-600">{job.salary}</span></p>
                                        <span className="text-sm font-semibold text-slate-600 transition group-hover:text-orange-600">Xem chi tiết →</span>
                                    </div>
                                </article>
                            );
                        })}

                        {!isLoading && displayedJobs.length > 0 && displayedJobs.length < filteredJobs.length && (
                            <button
                                onClick={() => setDisplayLimit(prev => prev + 20)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Tải thêm ({filteredJobs.length - displayLimit} tin còn lại)
                            </button>
                        )}

                        {isLoading && (
                            <div className="space-y-4">
                                {Array(5).fill(0).map((_, i) => (
                                    <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
                                        <div className="flex gap-4">
                                            <div className="h-16 w-16 rounded-lg bg-slate-200" />
                                            <div className="flex-1 space-y-2">
                                                <div className="h-4 bg-slate-200 rounded w-48" />
                                                <div className="h-3 bg-slate-200 rounded w-32" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!isLoading && filteredJobs.length === 0 && (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                                Không có tin phù hợp với từ khóa hoặc bộ lọc hiện tại.
                            </div>
                        )}
                    </div>

                    <aside className="space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <h3 className="mb-3 text-base font-bold text-slate-900">Bạn là nhà tuyển dụng</h3>
                            <p className="text-sm leading-relaxed text-slate-600">
                                Đăng tin tuyển dụng chất lượng để tiếp cận đúng ứng viên trong cộng đồng MMO và Digital.
                            </p>
                            <button
                                onClick={() => setIsJobFormOpen(true)}
                                className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                            >
                                Đăng tin tuyển dụng
                            </button>
                        </div>
                    </aside>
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