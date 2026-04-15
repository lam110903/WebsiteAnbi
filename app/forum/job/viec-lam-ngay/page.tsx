'use client';
import { Clock3, MapPin, Zap, Plus } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import CreateJobModal from '@/app/components/ui/forum/CreateJobModal';
import type { CreateJobFormData } from '@/app/components/ui/forum/CreateJobModal';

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

const MOCK_JOBS: JobItem[] = [
    {
        id: 'mock-1',
        userId: 'user-001',
        title: 'Senior React Developer',
        company: 'Tech Solutions Vietnam',
        companyLogo: 'https://via.placeholder.com/64?text=Tech+Solutions',
        category: 'IT/Phần mềm',
        location: 'TP.HCM',
        salary: '25-35 triệu',
        type: 'Toàn thời gian',
        skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
        postedAt: '1 ngày trước',
        urgent: true,
    },
    {
        id: 'mock-2',
        userId: 'user-002',
        title: 'UI/UX Designer',
        company: 'Creative Agency Plus',
        companyLogo: 'https://via.placeholder.com/64?text=Creative+Agency',
        category: 'Thiết kế',
        location: 'Hà Nội',
        salary: '15-20 triệu',
        type: 'Toàn thời gian',
        skills: ['Figma', 'Adobe XD', 'Prototyping', 'User Research'],
        postedAt: '2 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-3',
        userId: 'user-003',
        title: 'Digital Marketing Manager',
        company: 'E-commerce Hub',
        companyLogo: 'https://via.placeholder.com/64?text=E-commerce+Hub',
        category: 'Marketing',
        location: 'TP.HCM',
        salary: '18-28 triệu',
        type: 'Toàn thời gian',
        skills: ['SEO', 'Facebook Ads', 'Google Analytics', 'Content Strategy'],
        postedAt: '3 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-4',
        userId: 'user-004',
        title: 'Full Stack Developer',
        company: 'StartUp Tech Innovations',
        companyLogo: 'https://via.placeholder.com/64?text=StartUp+Tech',
        category: 'IT/Phần mềm',
        location: 'Đà Nẵng',
        salary: '20-30 triệu',
        type: 'Toàn thời gian',
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'AWS'],
        postedAt: '5 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-5',
        userId: 'user-005',
        title: 'Sales Executive',
        company: 'B2B Trading Solutions',
        companyLogo: 'https://via.placeholder.com/64?text=B2B+Trading',
        category: 'Bán hàng',
        location: 'TP.HCM',
        salary: '12-18 triệu + Commission',
        type: 'Toàn thời gian',
        skills: ['Sales', 'Negotiation', 'CRM', 'Client Management'],
        postedAt: '4 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-6',
        userId: 'user-006',
        title: 'DevOps Engineer',
        company: 'Cloud Infrastructure Corp',
        companyLogo: 'https://via.placeholder.com/64?text=Cloud+Infra',
        category: 'IT/Phần mềm',
        location: 'Hà Nội',
        salary: '28-40 triệu',
        type: 'Toàn thời gian',
        skills: ['Docker', 'Kubernetes', 'CI/CD', 'AWS', 'Linux'],
        postedAt: '6 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-7',
        userId: 'user-007',
        title: 'Content Writer - English',
        company: 'Global Content Agency',
        companyLogo: 'https://via.placeholder.com/64?text=Global+Content',
        category: 'Marketing',
        location: 'Remote',
        salary: '10-15 triệu',
        type: 'Bán thời gian',
        skills: ['Writing', 'SEO', 'English', 'Content Marketing'],
        postedAt: '8 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-8',
        userId: 'user-008',
        title: 'Mobile App Developer (iOS)',
        company: 'Mobile First Studio',
        companyLogo: 'https://via.placeholder.com/64?text=Mobile+First',
        category: 'IT/Phần mềm',
        location: 'TP.HCM',
        salary: '22-32 triệu',
        type: 'Toàn thời gian',
        skills: ['Swift', 'iOS', 'Objective-C', 'Firebase'],
        postedAt: '1 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-9',
        userId: 'user-009',
        title: 'Business Analyst',
        company: 'Enterprise Solutions Ltd',
        companyLogo: 'https://via.placeholder.com/64?text=Enterprise+Sol',
        category: 'Kỹ thuật',
        location: 'Hà Nội',
        salary: '16-24 triệu',
        type: 'Toàn thời gian',
        skills: ['Data Analysis', 'SQL', 'Business Intelligence', 'Excel'],
        postedAt: '12 giờ trước',
        urgent: true,
    },
    {
        id: 'mock-10',
        userId: 'user-010',
        title: 'Graphic Designer',
        company: 'Design Studio Premium',
        companyLogo: 'https://via.placeholder.com/64?text=Design+Studio',
        category: 'Thiết kế',
        location: 'TP.HCM',
        salary: '12-18 triệu',
        type: 'Toàn thời gian',
        skills: ['Photoshop', 'Illustrator', 'CorelDraw', 'Print Design'],
        postedAt: '14 giờ trước',
        urgent: true,
    },
];

export default function JobsUrgentPage() {
    const router = useRouter();
    const [jobs, setJobs] = useState<JobItem[]>(MOCK_JOBS);
    const [isLoading] = useState(false);
    const [displayLimit, setDisplayLimit] = useState(10);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const fetchJobs = async () => {
            try {
                const response = await fetch('/api/jobs?limit=500&urgent=true', {
                    signal: controller.signal,
                });
                const result = await response.json();

                if (result.success && Array.isArray(result.data)) {
                    const transformedJobs = result.data
                        .map(transformJobData)
                        .filter((job: JobItem) => job.urgent)
                        .slice(0, 60);

                    if (transformedJobs.length > 0) {
                        setJobs(transformedJobs);
                    }
                }
            } catch (error) {
                if (error instanceof Error && error.name !== 'AbortError') {
                    console.error('Error fetching urgent jobs:', error);
                }
            }
        };

        fetchJobs();
        return () => controller.abort();
    }, []);

    const visibleJobs = useMemo(() => jobs.slice(0, displayLimit), [jobs, displayLimit]);

    const handleLoadMore = () => {
        setDisplayLimit((prev) => prev + 10);
    };

    const handleJobClick = (jobId: string) => {
        router.push(`/forum/job/${jobId}`);
    };

    const handleCreateJob = () => {
        setIsCreateModalOpen(true);
    };

    const handleCreateJobSubmit = async (formData: CreateJobFormData) => {
        try {
            // TODO: Send form data to API to create job
            console.log('Create job with data:', formData);
            // You can add API call here
            // const response = await fetch('/api/jobs/create', {
            //   method: 'POST',
            //   headers: { 'Content-Type': 'application/json' },
            //   body: JSON.stringify(formData),
            // });
        } catch (error) {
            console.error('Error creating job:', error);
            throw error;
        }
    };

    return (
        <>
            <HeaderMMO />
            <NotifiMMO />
            <div className="min-h-screen bg-linear-to-b from-red-50 to-white">
                <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center rounded-lg bg-red-500 p-3">
                                <Zap size={24} className="text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900">Việc làm ngay</h1>
                                <p className="text-sm text-slate-600">Việc làm ngay, tuyển trong ngày làm trong ngày !</p>
                            </div>
                        </div>
                        <button
                            onClick={handleCreateJob}
                            className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 font-semibold text-white transition hover:bg-red-600 hover:shadow-lg"
                            title="Tạo công việc mới"
                        >
                            <Plus size={20} />
                            <span className="hidden sm:inline">Bạn cần thuê người</span>
                        </button>
                    </div>

                    {/* Jobs Grid */}
                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="h-48 animate-pulse rounded-lg bg-slate-200" />
                            ))}
                        </div>
                    ) : visibleJobs.length > 0 ? (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* Create Job Modal */}
            <CreateJobModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSubmit={handleCreateJobSubmit}
            />
        </>
    );
}
