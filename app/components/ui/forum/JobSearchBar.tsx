'use client';
import { Search } from 'lucide-react';

type JobCategory = 'all' | 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';
type JobType = 'all' | 'full-time' | 'part-time' | 'internship' | 'other';

interface JobSearchBarProps {
    keyword: string;
    onKeywordChange: (keyword: string) => void;
    activeCategory: JobCategory;
    onCategoryChange: (category: JobCategory) => void;
    activeLocation: string;
    onLocationChange: (location: string) => void;
    activeType: JobType;
    onTypeChange: (type: JobType) => void;
    locationOptions: string[];
    jobCategoryLabel: Record<JobCategory, string>;
    jobTypeLabel: Record<JobType, string>;
}

export default function JobSearchBar({
    keyword,
    onKeywordChange,
    activeCategory,
    onCategoryChange,
    activeLocation,
    onLocationChange,
    activeType,
    onTypeChange,
    locationOptions,
    jobCategoryLabel,
    jobTypeLabel,
}: JobSearchBarProps) {
    return (
        <div className="mx-auto mt-6 w-full max-w-5xl rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <label className="mb-3 block text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tìm theo vị trí, công ty, kỹ năng
            </label>
            <div className="mx-auto flex w-full max-w-4xl items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
                <Search size={16} className="text-slate-400" />
                <input
                    value={keyword}
                    onChange={(event) => onKeywordChange(event.target.value)}
                    placeholder="VD: Next.js, SEO, Meta Ads..."
                    className="w-full border-none bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
            </div>

            <div className="mx-auto mt-3 grid w-full max-w-4xl grid-cols-3 gap-2">
                <select
                    value={activeType}
                    onChange={(event) => onTypeChange(event.target.value as JobType)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-orange-300"
                >
                    {(Object.keys(jobTypeLabel) as JobType[]).map((type) => (
                        <option key={type} value={type}>
                            {jobTypeLabel[type]}
                        </option>
                    ))}
                </select>

                <select
                    value={activeCategory}
                    onChange={(event) => onCategoryChange(event.target.value as JobCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-orange-300"
                >
                    {(Object.keys(jobCategoryLabel) as JobCategory[]).map((category) => (
                        <option key={category} value={category}>
                            {jobCategoryLabel[category]}
                        </option>
                    ))}
                </select>

                <select
                    value={activeLocation}
                    onChange={(event) => onLocationChange(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-orange-300"
                >
                    {locationOptions.map((location) => (
                        <option key={location} value={location}>
                            {location === 'all' ? 'Tất cả địa điểm' : location}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}
