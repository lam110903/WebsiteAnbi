"use client";
import React, { useEffect, useRef, useState } from "react";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";

type AutoLinkRecord = {
    _id: string;
    affiliateLink: string;
    planType: string;
    platforms: string[];
    amount: number;
    status: string;
    adminProgress?: string;
    createdAt: string;
};

type AutoLinkDetails = {
    clicks?: number;
    orders?: number;
    successfulOrders?: number;
    cancelledOrders?: number;
    videos?: number;
    images?: number;
    estimatedCommission?: number;
};

type StatusTone = {
    dot: string;
    pill: string;
    bar: string;
};

function getStatusTone(status?: string): StatusTone {
    const s = (status || "").toLowerCase();
    if (s.includes("hoàn") || s.includes("completed") || s.includes("xong")) {
        return { dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200", bar: "bg-emerald-500" };
    }
    if (s.includes("thất") || s.includes("failed") || s.includes("lỗi")) {
        return { dot: "bg-rose-500", pill: "bg-rose-50 text-rose-700 ring-1 ring-rose-200", bar: "bg-rose-500" };
    }
    return { dot: "bg-amber-500", pill: "bg-amber-50 text-amber-700 ring-1 ring-amber-200", bar: "bg-amber-500" };
}

const PLAN_DEFAULTS: Record<string, string[]> = {
    starter: ["Facebook", "TikTok"],
    pro: ["Facebook", "TikTok", "Instagram", "Shopee"],
    max: ["Facebook", "TikTok", "Instagram", "Shopee", "YouTube", "Zalo"],
};

const PLAN_LABELS: Record<string, string> = {
    starter: "Starter",
    pro: "Pro",
    max: "Max",
};

function History() {
    const { user } = useFirebaseAuth();
    const [loading, setLoading] = useState(false);
    const [records, setRecords] = useState<AutoLinkRecord[]>([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const pageSize = 5;
    const prevDataRef = useRef<string | null>(null);
    const isInitialLoad = useRef(true);
    const [selected, setSelected] = useState<AutoLinkRecord | null>(null);
    const [details, setDetails] = useState<AutoLinkDetails | null>(null);

    useEffect(() => {
        let mounted = true;
        const fetchHistory = async () => {
            if (!user) return;
            if (document.visibilityState !== 'visible') return;
            // only show loading on the initial load
            if (isInitialLoad.current) setLoading(true);
            try {
                const idToken = await user.getIdToken();
                const res = await fetch(`/api/auto-link/history?page=${page}&pageSize=${pageSize}`, {
                    headers: { Authorization: `Bearer ${idToken}` },
                });
                if (!res.ok) throw new Error("Failed");
                const json = await res.json();
                // ensure default status
                const data = (json.data || []).map((item: AutoLinkRecord) => ({ ...item, status: item.status || "Đang tiến hành" }));
                const serialized = JSON.stringify(data);
                // avoid re-render if data unchanged
                if (mounted && prevDataRef.current !== serialized) {
                    setRecords(data);
                    prevDataRef.current = serialized;
                }
                if (mounted) setTotal(json.meta?.total || 0);
            } catch (err) {
                console.error(err);
            } finally {
                if (mounted && isInitialLoad.current) setLoading(false);
                isInitialLoad.current = false;
            }
        };

        fetchHistory();

        const interval = setInterval(fetchHistory, 60_000);

        const onUpdate = () => {
            if (document.visibilityState === 'visible') fetchHistory();
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') fetchHistory();
        };
        window.addEventListener("autoLinkUpdated", onUpdate);
        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            mounted = false;
            clearInterval(interval);
            window.removeEventListener("autoLinkUpdated", onUpdate);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [user, page]);

    const openDetails = (rec: AutoLinkRecord) => {
        // read saved affiliateMetrics if present, otherwise fall back to zeros
        const m = (rec as unknown as { affiliateMetrics?: Record<string, unknown> }).affiliateMetrics || {};
        setSelected(rec);
        setDetails({
            clicks: Number((m?.clicks as number) ?? 0),
            orders: Number((m?.orders as number) ?? 0),
            successfulOrders: Number((m?.successfulOrders as number) ?? 0),
            cancelledOrders: Number((m?.cancelledOrders as number) ?? 0),
            videos: Number((m?.videos as number) ?? 0),
            images: Number((m?.images as number) ?? 0),
            estimatedCommission: Number((m?.estimatedCommission as number) ?? 0),
        });
    };

    const closeDetails = () => {
        setSelected(null);
        setDetails(null);
    };

    const formattedSelectedCreated = (() => {
        if (!selected || !selected.createdAt) return null;
        const d = new Date(selected.createdAt);
        if (isNaN(d.getTime())) return null;
        return d.toLocaleDateString("vi-VN");
    })();

    const formatNumber = (n?: number) => {
        const v = n ?? 0;
        if (v >= 1000) {
            return new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(v);
        }
        return new Intl.NumberFormat("vi-VN").format(v);
    };

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return (
        <div className="min-h-full bg-stone-50 p-4 sm:p-6">
            <div className="mx-auto max-w-4xl">
                {/* Header */}
                <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-200">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">Lịch sử Auto Link</h2>
                        <p className="text-sm text-stone-500">
                            {total > 0 ? `${total} chiến dịch đã tạo` : "Theo dõi tiến trình và doanh thu affiliate của bạn"}
                        </p>
                    </div>
                </div>

                {/* Loading skeleton */}
                {loading && (
                    <div className="space-y-4">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="animate-pulse rounded-2xl border border-stone-200 bg-white p-4">
                                <div className="mb-3 h-4 w-2/3 rounded bg-stone-200" />
                                <div className="mb-4 h-3 w-1/3 rounded bg-stone-100" />
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="h-12 rounded-lg bg-stone-100" />
                                    <div className="h-12 rounded-lg bg-stone-100" />
                                    <div className="h-12 rounded-lg bg-stone-100" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Empty state */}
                {!loading && records.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-6 4h6m2 5H7a2 2 0 01-2-2V4a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V20a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <p className="font-medium text-stone-700">Chưa có lịch sử nào</p>
                        <p className="mt-1 text-sm text-stone-400">Các chiến dịch Auto Link của bạn sẽ xuất hiện tại đây.</p>
                    </div>
                )}

                {/* Records */}
                <div className="space-y-4">
                    {records.map((r) => {
                        const tone = getStatusTone(r.status);
                        const platforms = r.platforms && r.platforms.length ? r.platforms : PLAN_DEFAULTS[(r.planType || "").toLowerCase()] || [];
                        const planLabel = PLAN_LABELS[(r.planType || "").toLowerCase()] || r.planType;

                        return (
                            <div
                                key={r._id}
                                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                            >
                                <span className={`absolute inset-y-0 left-0 w-1 ${tone.bar}`} aria-hidden="true" />

                                <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm text-stone-700">
                                                {typeof r.affiliateLink === "string" && r.affiliateLink.startsWith("http") ? (
                                                    <a className="font-medium text-blue-600 hover:underline" href={r.affiliateLink} target="_blank" rel="noreferrer">
                                                        {r.affiliateLink}
                                                    </a>
                                                ) : (
                                                    <span>{r.affiliateLink}</span>
                                                )}
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
                                                <span>{new Date(r.createdAt).toLocaleString("vi-VN")}</span>
                                                <span className="text-stone-200">•</span>
                                                <span className="font-semibold text-orange-600">{r.amount?.toLocaleString?.("vi-VN") ?? r.amount} đ</span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">{planLabel}</span>
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tone.pill}`}>
                                                <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                                                {r.status || "Đang tiến hành"}
                                            </span>
                                            <button
                                                onClick={() => openDetails(r)}
                                                title="Xem chi tiết"
                                                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-orange-50 hover:text-orange-600"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                                        {platforms.length ? (
                                            platforms.map((p) => (
                                                <span key={p} className="rounded-md bg-stone-50 px-2 py-1 text-[11px] font-medium text-stone-500 ring-1 ring-stone-200">
                                                    {p}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-stone-400">Chưa có nền tảng</span>
                                        )}
                                    </div>

                                    {/* Progress timeline */}
                                    {r.adminProgress && (
                                        <div className="mt-4 border-t border-stone-100 pt-3">
                                            {(() => {
                                                const p = r.adminProgress;
                                                try {
                                                    const parsed = JSON.parse(p);
                                                    if (Array.isArray(parsed) && parsed.length) {
                                                        return (
                                                            <ol className="space-y-2.5">
                                                                {parsed.map((step: unknown, i: number) => {
                                                                    const item = step as Record<string, unknown> | null;
                                                                    const title = item && typeof item.title === "string" ? item.title : `Bước ${i + 1}`;
                                                                    const link = item && typeof item.link === "string" ? item.link : "";
                                                                    return (
                                                                        <li key={i} className="flex items-start gap-2.5">
                                                                            <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[10px] font-bold text-orange-600">
                                                                                {i + 1}
                                                                            </span>
                                                                            <div className="text-xs leading-relaxed">
                                                                                <span className="font-medium text-stone-700">{title}</span>
                                                                                {link ? (
                                                                                    <a className="ml-1.5 text-blue-600 hover:underline" href={link} target="_blank" rel="noreferrer">
                                                                                        Xem liên kết
                                                                                    </a>
                                                                                ) : null}
                                                                            </div>
                                                                        </li>
                                                                    );
                                                                })}
                                                            </ol>
                                                        );
                                                    }
                                                } catch {
                                                    // not JSON
                                                }
                                                if (p.startsWith("http")) {
                                                    return (
                                                        <a className="text-xs text-blue-600 hover:underline" href={p} target="_blank" rel="noreferrer">
                                                            {p}
                                                        </a>
                                                    );
                                                }
                                                return <p className="text-xs text-stone-600">{p}</p>;
                                            })()}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Pagination */}
                {total > pageSize && (
                    <div className="mt-6 flex items-center justify-center gap-1">
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page === 1}
                            aria-label="Trang trước"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-orange-50 hover:text-orange-600 disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <span className="px-3 text-sm font-medium text-stone-600">
                            Trang {page} / {totalPages}
                        </span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            aria-label="Trang sau"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-orange-50 hover:text-orange-600 disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                )}

                {/* Details modal */}
                {selected && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={closeDetails} />
                        <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
                            <div className="bg-gradient-to-br from-orange-500 to-amber-500 px-6 py-5 text-white">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-medium text-orange-100">Hoa hồng ước tính</p>
                                        <p className="mt-1 text-3xl font-bold">{formatNumber(details?.estimatedCommission)} đ</p>
                                    </div>
                                    <button onClick={closeDetails} className="rounded-full p-1.5 text-orange-100 transition-colors hover:bg-white/20 hover:text-white">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                                <p className="mt-3 text-xs text-orange-100">Ngày tạo: {formattedSelectedCreated ?? "-"}</p>
                            </div>

                            <div className="p-6">
                                <p className="mb-3 text-xs font-medium text-stone-400">Kết quả đơn Affiliate</p>
                                <div className="grid grid-cols-3 gap-2.5">
                                    {[
                                        { label: "Lượt Click", value: details?.clicks },
                                        { label: "Đơn hàng", value: details?.orders },
                                        { label: "Bán thành công", value: details?.successfulOrders },
                                        { label: "Đơn bị hủy", value: details?.cancelledOrders },
                                        { label: "Video bán hàng", value: details?.videos },
                                        { label: "Ảnh quảng cáo", value: details?.images },
                                    ].map((stat) => (
                                        <div key={stat.label} className="rounded-xl bg-stone-50 p-3 text-center ring-1 ring-stone-100">
                                            <div className="text-lg font-bold text-stone-800">{formatNumber(stat.value)}</div>
                                            <div className="mt-0.5 text-[11px] leading-tight text-stone-400">{stat.label}</div>
                                        </div>
                                    ))}
                                </div>

                                {selected?.affiliateLink && (
                                    <div className="mt-4 truncate rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-400">
                                        Nguồn:{" "}
                                        <a href={selected.affiliateLink} target="_blank" rel="noreferrer" className="font-medium text-stone-600 underline decoration-stone-300 hover:text-orange-600">
                                            {selected.affiliateLink}
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default History;