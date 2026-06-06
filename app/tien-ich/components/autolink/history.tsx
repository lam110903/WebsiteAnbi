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
        </div>
    );
}

export default History;