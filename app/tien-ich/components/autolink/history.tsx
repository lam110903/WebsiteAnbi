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

function getStatusClasses(status?: string) {
    const s = (status || '').toLowerCase();
    if (s.includes('hoàn') || s.includes('completed') || s.includes('xong')) return 'bg-emerald-100 text-emerald-700';
    if (s.includes('thất') || s.includes('failed') || s.includes('lỗi')) return 'bg-red-100 text-red-700';
    return 'bg-orange-50 text-orange-700';
}

// progress percent calculation not used currently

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
            // only show loading on the initial load
            if (isInitialLoad.current) setLoading(true);
            try {
                const idToken = await user.getIdToken();
                const res = await fetch(`/api/auto-link/history?page=${page}&pageSize=${pageSize}`, {
                    headers: { Authorization: `Bearer ${idToken}` },
                });
                if (!res.ok) throw new Error('Failed');
                const json = await res.json();
                // ensure default status
                const data = (json.data || []).map((item: AutoLinkRecord) => ({ ...item, status: item.status || 'Đang tiến hành' }));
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

        // Polling every 5 seconds to refresh history
        const interval = setInterval(() => {
            fetchHistory();
        }, 5000);

        const onUpdate = () => fetchHistory();
        window.addEventListener('autoLinkUpdated', onUpdate);

        return () => {
            mounted = false;
            clearInterval(interval);
            window.removeEventListener('autoLinkUpdated', onUpdate);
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
        // show only date (day/month/year) in Vietnamese locale
        return d.toLocaleDateString('vi-VN');
    })();

    const formatNumber = (n?: number) => {
        const v = n ?? 0;
        if (v >= 1000) {
            return new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
        }
        return new Intl.NumberFormat('vi-VN').format(v);
    };

    return (
        <div className="p-4">
            <h2 className="text-2xl font-extrabold mb-4 text-orange-600">Lịch sử Auto Link</h2>

            {loading && <p className="text-sm text-orange-400">Đang tải...</p>}

            {!loading && records.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-orange-200 bg-orange-50 p-6 text-center text-orange-600">Hiện tại chưa có lịch sử nào.</div>
            )}

            <div className="space-y-4 mt-2">
                {records.map((r) => (
                    <div key={r._id} className="rounded-2xl border border-orange-100 bg-white/80 shadow-md p-4 hover:shadow-xl transition-shadow">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div className="flex-1">
                                <div className="text-sm text-slate-700 wrap-break-word">
                                    {typeof r.affiliateLink === 'string' && r.affiliateLink.startsWith('http') ? (
                                        <a className="text-blue-600 underline" href={r.affiliateLink} target="_blank" rel="noreferrer">{r.affiliateLink}</a>
                                    ) : (
                                        <span>{r.affiliateLink}</span>
                                    )}
                                </div>
                                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                                    <div className="text-orange-500">Ngày: <span className="font-semibold text-slate-800">{new Date(r.createdAt).toLocaleString()}</span></div>
                                    <div className="h-4 w-px bg-orange-100" />
                                    <div>Số tiền: <span className="font-semibold text-orange-600">{r.amount?.toLocaleString?.() ?? r.amount} đ</span></div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-sm font-semibold capitalize">{r.planType}</span>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusClasses(r.status)}`}>{r.status || 'Đang tiến hành'}</span>
                                <button
                                    onClick={() => openDetails(r)}
                                    title="Xem chi tiết"
                                    className="ml-2 p-1 rounded hover:bg-orange-100"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="col-span-1">
                                <div className="text-xs text-slate-400">Nền tảng</div>
                                <div className="mt-1 text-sm font-semibold text-slate-700">
                                    {(() => {
                                        const planDefaults: Record<string, string[]> = {
                                            starter: ['Facebook', 'TikTok'],
                                            pro: ['Facebook', 'TikTok', 'Instagram', 'Shopee'],
                                            max: ['Facebook', 'TikTok', 'Instagram', 'Shopee', 'YouTube', 'Zalo'],
                                        };
                                        const platforms = r.platforms && r.platforms.length ? r.platforms : (planDefaults[(r.planType || '').toLowerCase()] || []);
                                        return platforms.length ? platforms.join(', ') : 'Chưa có';
                                    })()}
                                </div>
                            </div>

                            <div className="col-span-1">
                                <div className="text-xs text-slate-400">Trạng thái</div>
                                <div className="mt-1 h-10 rounded-full px-4 flex items-center text-sm font-semibold">
                                    <div className={`w-full px-3 py-2 rounded-full ${getStatusClasses(r.status)}`}>{r.status || 'Đang tiến hành'}</div>
                                </div>
                            </div>

                            <div className="col-span-1">
                                <div className="text-xs text-slate-400">Tiến trình</div>
                                <div className="mt-1 border rounded px-3 py-2 text-sm text-slate-600 bg-white">
                                    {(() => {
                                        const p = r.adminProgress;
                                        if (!p) return <div className="text-xs text-slate-400">Chưa có tiến trình</div>;
                                        try {
                                            const parsed = JSON.parse(p);
                                            if (Array.isArray(parsed)) {
                                                return (
                                                    <ul className="space-y-1">
                                                        {parsed.map((step: unknown, i: number) => {
                                                            const item = step as Record<string, unknown> | null;
                                                            const title = item && typeof item.title === 'string' ? item.title : `Bước ${i + 1}`;
                                                            const link = item && typeof item.link === 'string' ? item.link : '';
                                                            return (
                                                                <li key={i} className="flex items-center gap-2">
                                                                    <span className="w-3 h-3 rounded-full bg-orange-400" />
                                                                    <div className="text-xs">
                                                                        <div className="font-medium">{title}</div>
                                                                        {link ? <a className="text-blue-600 text-xs" href={link} target="_blank" rel="noreferrer">{link}</a> : null}
                                                                    </div>
                                                                </li>
                                                            );
                                                        })}
                                                    </ul>
                                                );
                                            }
                                        } catch {
                                            // not JSON
                                        }
                                        // treat as single link/text
                                        if (p.startsWith('http')) {
                                            return <a className="text-blue-600 text-sm" href={p} target="_blank" rel="noreferrer">{p}</a>;
                                        }
                                        return <div className="text-sm text-slate-700">{p}</div>;
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {/* Pagination */}
            {total > pageSize && (
                <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1 rounded bg-orange-50 text-orange-600 disabled:opacity-50"
                    >
                        Trước
                    </button>
                    <div className="text-sm text-slate-600">Trang {page} / {Math.ceil(total / pageSize)}</div>
                    <button
                        onClick={() => setPage((p) => Math.min(Math.ceil(total / pageSize), p + 1))}
                        disabled={page >= Math.ceil(total / pageSize)}
                        className="px-3 py-1 rounded bg-orange-50 text-orange-600 disabled:opacity-50"
                    >
                        Sau
                    </button>
                </div>
            )}
            {/* Details modal */}
            {selected && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50" onClick={closeDetails} />
                    <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-3xl p-6 z-10">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-slate-800">Kết quả đơn Affiliate</h3>
                            <button onClick={closeDetails} className="text-slate-500 hover:text-slate-700 px-2 py-1 rounded hover:bg-slate-100">Đóng</button>
                        </div>
                        <div className="mt-2 text-xs text-slate-500">Ngày tạo: <span className="font-medium text-slate-700">{formattedSelectedCreated ?? '-'}</span></div>
                        <div className="mt-4 text-sm text-slate-700">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Lượt Click</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.clicks)}</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Đơn hàng</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.orders)}</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Đã bán thành công</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.successfulOrders)}</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Đơn bị hủy</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.cancelledOrders)}</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Video bán hàng</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.videos)}</div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-lg text-center">
                                    <div className="text-xs text-slate-400">Ảnh quảng cáo</div>
                                    <div className="mt-2 text-xl font-semibold text-slate-800">{formatNumber(details?.images)}</div>
                                </div>
                            </div>

                            <div className="mt-6 p-4 bg-white border rounded-lg flex items-center justify-between">
                                <div>
                                    <div className="text-xs text-slate-400">Hoa hồng ước tính</div>
                                    <div className="mt-1 text-xl font-semibold text-orange-600">{formatNumber(details?.estimatedCommission)} đ</div>
                                </div>
                                <div className="text-xs text-slate-400">Nguồn: {selected?.affiliateLink ? (
                                    <a href={selected.affiliateLink} target="_blank" rel="noreferrer" className="font-medium text-slate-700 underline hover:text-orange-600">{selected.affiliateLink.slice(0, 40)}</a>
                                ) : (
                                    <span className="font-medium text-slate-700">-</span>
                                )}</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default History;