'use client';
import { Briefcase, Building2, Clock3, MapPin, Sparkles, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import JobSearchBar from '@/app/components/ui/forum/JobSearchBar';

type JobType = 'all' | 'full-time' | 'part-time' | 'internship' | 'other';
type JobCategory = 'all' | 'seo' | 'ads' | 'development' | 'support';

interface JobItem {
    id: string;
    title: string;
    company: string;
    category: Exclude<JobCategory, 'all'>;
    location: string;
    salary: string;
    type: Exclude<JobType, 'all'>;
    skills: string[];
    postedAt: string;
    urgent?: boolean;
}

const jobItems: JobItem[] = [
    {
        id: 'job-1',
        title: 'SEO Content Specialist',
        company: 'AnBi Digital Growth',
        category: 'seo',
        location: 'TP.HCM',
        salary: '12 - 18 triệu',
        type: 'full-time',
        skills: ['SEO', 'Onpage', 'Ahrefs'],
        postedAt: '2 giờ trước',
        urgent: true,
    },
    {
        id: 'job-3',
        title: 'Performance Ads Freelancer',
        company: 'Growth Orbit',
        category: 'ads',
        location: 'Hà Nội',
        salary: '500k - 1.5tr/ngày',
        type: 'other',
        skills: ['Meta Ads', 'Google Ads', 'Tracking'],
        postedAt: '1 ngày trước',
    },
    {
        id: 'job-5',
        title: 'UX/UI Designer',
        company: 'Creative Studio',
        category: 'development',
        location: 'Đà Nẵng',
        salary: '15 - 22 triệu',
        type: 'full-time',
        skills: ['Figma', 'UI Design', 'Prototyping'],
        postedAt: '3 giờ trước',
    },
    {
        id: 'job-6',
        title: 'Content Writer',
        company: 'Digital Agency',
        category: 'seo',
        location: 'Cần Thơ',
        salary: '8 - 12 triệu',
        type: 'part-time',
        skills: ['Content', 'Copywriting', 'SEO'],
        postedAt: '6 giờ trước',
    },
    {
        id: 'job-7',
        title: 'Digital Marketing Specialist',
        company: 'Tech Startup',
        category: 'ads',
        location: 'Bình Dương',
        salary: '14 - 20 triệu',
        type: 'full-time',
        skills: ['Facebook Ads', 'Analytics', 'Strategy'],
        postedAt: '8 giờ trước',
    },
    {
        id: 'job-8',
        title: 'Backend Developer',
        company: 'Software Company',
        category: 'development',
        location: 'Đồng Nai',
        salary: '20 - 30 triệu',
        type: 'full-time',
        skills: ['Node.js', 'MongoDB', 'API'],
        postedAt: '10 giờ trước',
    },
    {
        id: 'job-9',
        title: 'Customer Support Agent',
        company: 'E-commerce Platform',
        category: 'support',
        location: 'Lâm Đồng',
        salary: '7 - 10 triệu',
        type: 'full-time',
        skills: ['Communication', 'Problem Solving'],
        postedAt: '12 giờ trước',
    },
    {
        id: 'job-10',
        title: 'Social Media Manager',
        company: 'Marketing Agency',
        category: 'ads',
        location: 'Quảng Nam',
        salary: '10 - 15 triệu',
        type: 'part-time',
        skills: ['Social Media', 'Content Creation', 'Community'],
        postedAt: '1 ngày trước',
    },
    {
        id: 'job-11',
        title: 'Full Stack Developer',
        company: 'Tech Hub',
        category: 'development',
        location: 'Hải Phòng',
        salary: '17 - 25 triệu',
        type: 'full-time',
        skills: ['React', 'Node.js', 'Database'],
        postedAt: '2 ngày trước',
    },
    {
        id: 'job-12',
        title: 'Business Analyst',
        company: 'Finance Corp',
        category: 'support',
        location: 'Quảng Ninh',
        salary: '13 - 19 triệu',
        type: 'full-time',
        skills: ['Analysis', 'SQL', 'Reporting'],
        postedAt: '3 ngày trước',
    },
    {
        id: 'job-13',
        title: 'Graphic Designer',
        company: 'Design Agency',
        category: 'development',
        location: 'Vĩnh Phúc',
        salary: '9 - 14 triệu',
        type: 'part-time',
        skills: ['Adobe', 'Design', 'Branding'],
        postedAt: '4 ngày trước',
    },
    {
        id: 'job-14',
        title: 'SEO Specialist',
        company: 'Digital Marketing',
        category: 'seo',
        location: 'Hà Tĩnh',
        salary: '11 - 16 triệu',
        type: 'full-time',
        skills: ['SEO', 'Keyword Research', 'Link Building'],
        postedAt: '5 ngày trước',
    },
    {
        id: 'job-15',
        title: 'Product Manager',
        company: 'Startup Hub',
        category: 'ads',
        location: 'Nghệ An',
        salary: '16 - 24 triệu',
        type: 'full-time',
        skills: ['Product Strategy', 'Analytics', 'Leadership'],
        postedAt: '6 ngày trước',
    },
    {
        id: 'job-16',
        title: 'Data Analyst',
        company: 'Big Data Center',
        category: 'development',
        location: 'Thanh Hóa',
        salary: '15 - 22 triệu',
        type: 'full-time',
        skills: ['Python', 'SQL', 'Data Science'],
        postedAt: '7 ngày trước',
    },
    {
        id: 'job-17',
        title: 'Mobile Developer',
        company: 'App Studio',
        category: 'development',
        location: 'Phú Thọ',
        salary: '16 - 26 triệu',
        type: 'full-time',
        skills: ['Flutter', 'React Native', 'iOS'],
        postedAt: '8 ngày trước',
    },
    {
        id: 'job-18',
        title: 'QA Engineer',
        company: 'Quality Assurance',
        category: 'support',
        location: 'Hòa Bình',
        salary: '10 - 15 triệu',
        type: 'full-time',
        skills: ['Testing', 'Automation', 'Bug Tracking'],
        postedAt: '9 ngày trước',
    },
    {
        id: 'job-19',
        title: 'System Administrator',
        company: 'IT Solutions',
        category: 'support',
        location: 'Ninh Bình',
        salary: '12 - 18 triệu',
        type: 'full-time',
        skills: ['Linux', 'Network', 'Security'],
        postedAt: '10 ngày trước',
    },
    {
        id: 'job-20',
        title: 'Content Manager',
        company: 'Media Company',
        category: 'seo',
        location: 'Hải Dương',
        salary: '9 - 13 triệu',
        type: 'part-time',
        skills: ['Content Writing', 'Editorial', 'SEO'],
        postedAt: '11 ngày trước',
    },
];

const jobCategoryLabel: Record<JobCategory, string> = {
    all: 'Tất cả ngành nghề',
    seo: 'SEO',
    ads: 'Quảng cáo',
    development: 'Lập trình',
    support: 'CSKH / Vận hành',
};

const jobTypeLabel: Record<JobType, string> = {
    all: 'Tất cả hình thức',
    'full-time': 'Toàn thời gian',
    'part-time': 'Bán thời gian',
    internship: 'Thực tập',
    other: 'Khác',
};

function ForumJobPage() {
    const [searchKeyword, setSearchKeyword] = useState('');
    const [keyword, setKeyword] = useState('');
    const [activeType, setActiveType] = useState<JobType>('all');
    const [activeCategory, setActiveCategory] = useState<JobCategory>('all');
    const [activeLocation, setActiveLocation] = useState<string>('all');

    const locationOptions = useMemo(() => {
        const uniqueLocations = Array.from(new Set(jobItems.map((job) => job.location)));
        return ['all', ...uniqueLocations];
    }, []);

    const filteredJobs = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase();

        return jobItems.filter((job) => {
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
    }, [activeCategory, activeLocation, activeType, keyword]);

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
                            filteredJobsCount={filteredJobs.length}
                        />
                    </div>
                </section>

                <section className="mt-6 flex flex-col-reverse gap-6 lg:grid lg:grid-cols-[1.5fr_0.5fr]">
                    <div className="space-y-4">
                        {filteredJobs.map((job) => (
                            <article
                                key={job.id}
                                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="mb-1 flex flex-wrap items-center gap-2">
                                            <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                                            {job.urgent && (
                                                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600">
                                                    Tuyển gấp
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm font-medium text-slate-600">{job.company}</p>
                                    </div>
                                    <button className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-600 sm:text-sm">
                                        Ứng tuyển ngay
                                    </button>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                                    <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                                        {jobCategoryLabel[job.category]}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {job.location}</span>

                                    <span className="inline-flex items-center gap-1.5"><Clock3 size={14} /> {job.postedAt}</span>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-2">
                                    {job.skills.map((skill) => (
                                        <span
                                            key={`${job.id}-${skill}`}
                                            className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700"
                                        >
                                            {skill}
                                        </span>
                                    ))}
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                    <p className="text-sm font-semibold text-slate-800">Mức lương: <span className="text-orange-600">{job.salary}</span></p>
                                    <button className="text-sm font-semibold text-slate-600 transition hover:text-orange-600">Xem chi tiết</button>
                                </div>
                            </article>
                        ))}

                        {filteredJobs.length === 0 && (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                                Không có tin phù hợp với từ khóa hoặc bộ lọc hiện tại.
                            </div>
                        )}
                    </div>

                    <aside className="space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <h3 className="mb-3 text-base font-bold text-slate-900">Dành cho nhà tuyển dụng</h3>
                            <p className="text-sm leading-relaxed text-slate-600">
                                Đăng tin tuyển dụng chất lượng để tiếp cận đúng ứng viên trong cộng đồng MMO và Digital.
                            </p>
                            <button className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800">
                                Đăng tin tuyển dụng
                            </button>
                        </div>
                    </aside>
                </section>
            </main>
        </div>
    );
}
export default ForumJobPage;