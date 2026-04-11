'use client';
import { Clock3, MapPin, Zap } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';

interface JobItem {
    id: string;
    userId: string;
    title: string;
    company: string;
    companyLogo?: string;
    category: string;
    location: string;
    salary: string;
    type: string;
    skills: string[];
    postedAt: string;
    urgent?: boolean;
}

const transformJobData = (data: Record<string, unknown>): JobItem => ({
    ...data,
    id: data._id as string,
    userId: data.userId as string,
    title: data.jobTitle as string,
    company: data.companyName as string,
    category: data.jobCategory as string,
    type: data.jobType as string,
    location: data.location as string,
    salary: (data.salaryType as string) === 'range' ? `${data.salaryFrom} - ${data.salaryTo}` : 'Thỏa thuận',
    skills: (data.requirements as string[]) || [],
    postedAt: new Date(data.createdAt as string | number | Date).toLocaleDateString('vi-VN'),
    companyLogo: data.companyLogo as string | undefined,
    urgent: data.urgent as boolean | undefined,
});

export default function JobsUrgentPage() {
    const router = useRouter();
    const [jobs, setJobs] = useState<JobItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [displayLimit, setDisplayLimit] = useState(15);

    useEffect(() => {
        const controller = new AbortController();

        const fetchJobs = async () => {
            try {
                setIsLoading(true);
                const response = await fetch('/api/jobs?limit=500&urgent=true', {
                    signal: controller.signal,
                });
                const result = await response.json();

                if (result.success && Array.isArray(result.data)) {
                    const transformedJobs = result.data
                        .map(transformJobData)
                        .filter((job: JobItem) => job.urgent)
                        .slice(0, 50);

                    setJobs(transformedJobs);
                }
            } catch (error) {
                if (error instanceof Error && error.name !== 'AbortError') {
                    console.error('Error fetching urgent jobs:', error);
                }
            } finally {
                setIsLoading(false);
            }
        };

        fetchJobs();
        return () => controller.abort();
    }, []);

    const visibleJobs = useMemo(() => jobs.slice(0, displayLimit), [jobs, displayLimit]);

    const handleLoadMore = () => {
        setDisplayLimit((prev) => prev + 15);
    };

    const handleJobClick = (jobId: string) => {
        router.push(`/forum/job/${jobId}`);
    };

    return (
        <>
            <HeaderMMO />
            <NotifiMMO />
            <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
                <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-6 flex items-center gap-3">
                        <div className="flex items-center justify-center rounded-lg bg-red-500 p-3">
                            <Zap size={24} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">Việc làm ngay</h1>
                            <p className="text-sm text-slate-600">Những công việc cần tuyển dụng ngay lập tức</p>
                        </div>
                    </div>

                    {/* Jobs Grid */}
                    {isLoading ? (
                        <div className="space-y-4">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="h-32 animate-pulse rounded-lg bg-slate-200" />
                            ))}
                        </div>
                    ) : visibleJobs.length > 0 ? (
                        <>
                            <div className="space-y-4">
                                {visibleJobs.map((job) => (
                                    <div
                                        key={job.id}
                                        onClick={() => handleJobClick(job.id)}
                                        className="group relative cursor-pointer rounded-lg border border-red-200 bg-white p-4 transition hover:border-red-400 hover:shadow-lg sm:p-6"
                                    >
                                        {/* Urgent Badge */}
                                        <div className="absolute -right-2 -top-2 flex items-center gap-1 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                                            <Zap size={12} />
                                            CẦN NGAY
                                        </div>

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
                                                        {job.category}
                                                    </span>
                                                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                                                        {job.type}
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
                                ))}
                            </div>

                            {displayLimit < jobs.length && (
                                <div className="mt-6 text-center">
                                    <button
                                        onClick={handleLoadMore}
                                        className="rounded-lg bg-red-500 px-6 py-2 font-semibold text-white transition hover:bg-red-600"
                                    >
                                        Xem thêm
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="rounded-lg bg-white p-12 text-center">
                            <p className="text-slate-600">Hiện chưa có công việc cần tuyển ngay nào</p>
                            <Link
                                href="/forum/job"
                                className="mt-4 inline-block text-red-600 hover:text-red-700 font-semibold"
                            >
                                Quay lại danh sách công việc
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
