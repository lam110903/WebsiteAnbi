"use client";
import React from 'react';
import { useCountUp } from './hooks/useCountUp';
import { ArrowUpRight, BriefcaseBusiness, CheckCircle2, Sparkles, Users } from 'lucide-react';

interface StatItem {
    id: number;
    value: string;
    label: string;
    eyebrow: string;
    icon: React.ReactNode;
    colorClass: string;
    iconBgClass: string;
}

const statsData: StatItem[] = [
    {
        id: 1,
        value: "4000 +",
        label: "Dự án Đã Hoàn Thành",
        eyebrow: "Quy trình đã chứng minh",
        icon: <CheckCircle2 className="h-5 w-5" />,
        colorClass: "text-orange-600",
        iconBgClass: "bg-orange-100",
    },
    {
        id: 2,
        value: "3,800 +",
        label: "Khách Hàng Hài Lòng",
        eyebrow: "Niềm tin được xây dựng",
        icon: <Users className="h-5 w-5" />,
        colorClass: "text-sky-600",
        iconBgClass: "bg-sky-100",
    },
    {
        id: 3,
        value: "8 +",
        label: "Năm Kinh Nghiệm",
        eyebrow: "Bền bỉ mỗi ngày",
        icon: <Sparkles className="h-5 w-5" />,
        colorClass: "text-emerald-600",
        iconBgClass: "bg-emerald-100",
    },
    {
        id: 4,
        value: "1000+",
        label: "Sản Phẩm Được Bán",
        eyebrow: "Được khách hàng lựa chọn",
        icon: <BriefcaseBusiness className="h-5 w-5" />,
        colorClass: "text-violet-600",
        iconBgClass: "bg-violet-100",
    },
];

const StatItemDisplay = ({ stat }: { stat: StatItem }) => {
    const { count, containerRef } = useCountUp(stat.value, 2500);

    return (
        <div
            ref={containerRef}
            className="group relative overflow-hidden rounded-3xl border border-white/80 bg-white/85 p-6 shadow-[0_12px_35px_rgba(89,55,25,0.08)] backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:bg-white hover:shadow-[0_22px_45px_rgba(89,55,25,0.14)] md:p-7"
        >
            <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-orange-100/60 blur-2xl transition-transform duration-700 group-hover:scale-150" />
            <div className="relative flex items-start justify-between gap-4">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${stat.iconBgClass} ${stat.colorClass} transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110`}>
                    {stat.icon}
                </div>
                <ArrowUpRight className="h-5 w-5 text-slate-300 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-orange-500" aria-hidden="true" />
            </div>

            <p className="relative mt-8 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{stat.eyebrow}</p>
            <p className={`relative mt-2 text-4xl font-black tracking-[-0.04em] md:text-5xl ${stat.colorClass}`}>{count}</p>
            <p className="relative mt-2 text-sm font-semibold text-slate-700 md:text-base">{stat.label}</p>
            <div className="relative mt-6 h-1 w-12 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full w-8 rounded-full ${stat.colorClass.replace('text-', 'bg-')} transition-all duration-500 group-hover:w-full`} />
            </div>
        </div>
    );
};

export default function StatsCounter() {
    return (
        <section className="relative overflow-hidden bg-[#fffaf5] py-20 text-slate-900 md:py-28">
            <div className="pointer-events-none absolute -left-32 top-8 h-72 w-72 rounded-full bg-orange-200/40 blur-[100px]" />
            <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-sky-100/60 blur-[110px]" />
            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mx-auto mb-12 max-w-3xl text-center md:mb-16">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-orange-600 shadow-sm">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Con số tạo nên khác biệt
                    </div>
                    <h2 className="text-3xl font-black tracking-[-0.04em] text-slate-950 md:text-5xl">
                        Thành tựu <span className="text-orange-500">nổi bật</span>
                    </h2>
                    <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
                        Hơn 8 năm hoạt động, chúng tôi đã xây dựng lòng tin và đạt được những cột mốc ấn tượng.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                    {statsData.map((stat) => (
                        <StatItemDisplay key={stat.id} stat={stat} />
                    ))}
                </div>
            </div>
        </section>
    );
}