'use client';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';

type AutoLinkRecord = {
    _id: string;
    userId: string;
    userEmail?: string;
    affiliateLink: string;
    planType: string;
    platforms: string[];
    amount: number;
    service: string;
    status: string;
    adminProgress?: string;
    createdAt: string;
};

type AffiliateMetrics = {
    clicks?: number;
    orders?: number;
    successfulOrders?: number;
    cancelledOrders?: number;
    videos?: number;
    images?: number;
    estimatedCommission?: number;
};

export default function PageShoppe() {
    const [records, setRecords] = useState<AutoLinkRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const pageSize = 5;
    const [query, setQuery] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [progressModal, setProgressModal] = useState<{ open: boolean; id?: string; steps: { title: string; link: string }[] }>({ open: false, id: undefined, steps: [] });
    const [detailsModal, setDetailsModal] = useState<{ open: boolean; id?: string; metrics: { clicks: number; orders: number; successfulOrders: number; cancelledOrders: number; videos: number; images: number; estimatedCommission: number } }>({ open: false, id: undefined, metrics: { clicks: 0, orders: 0, successfulOrders: 0, cancelledOrders: 0, videos: 0, images: 0, estimatedCommission: 0 } });
    const scrollRef = useRef<HTMLDivElement | null>(null);

    const fetchWithAuth = useCallback(async function fetchWithAuth(input: RequestInfo, init?: RequestInit) {
        const headers = new Headers(init?.headers || {});
        try {
            const current = auth?.currentUser as User | null;
            if (current && typeof current.getIdToken === 'function') {
                const token = await current.getIdToken();
                headers.set('Authorization', `Bearer ${token}`);
            }
        } catch (e) {
            console.debug('fetchWithAuth: failed to get idToken', e);
        }
        return fetch(input, { ...init, headers });
    }, []);

    const fetchRecords = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetchWithAuth('/api/auto-link/admin/list');
            if (!res.ok) {
                if (res.status === 403) {
                    setError('Không có quyền truy cập. Vui lòng đăng nhập với tài khoản admin.');
                    return;
                }
                // try parse json error from a clone to avoid "body already read"
                try {
                    const clone = res.clone();
                    const errJson = await clone.json();
                    throw new Error(errJson?.error || JSON.stringify(errJson));
                } catch {
                    try {
                        const clone2 = res.clone();
                        const txt = await clone2.text();
                        throw new Error(`Lỗi khi tải dữ liệu (server error ${res.status}): ${txt}`);
                    } catch {
                        throw new Error(`Lỗi khi tải dữ liệu (server error ${res.status})`);
                    }
                }
            }
            const json = await res.json();
            setRecords(json.data || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu';
            console.error(err);
            setError(message);
        } finally {
            setLoading(false);
        }
    }, [fetchWithAuth]);

    const handleSaveDetails = async () => {
        if (!detailsModal.id) return;
        try {
            const res = await fetchWithAuth('/api/auto-link/admin/update-metrics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: detailsModal.id, metrics: detailsModal.metrics }),
            });
            if (!res.ok) {
                // try parse structured JSON error first
                try {
                    const errJson = await res.clone().json();
                    throw new Error(errJson?.error || JSON.stringify(errJson));
                } catch {
                    const txt = await res.clone().text().catch(() => '');
                    throw new Error(txt || `Request failed ${res.status}`);
                }
            }
            setDetailsModal({ open: false, id: undefined, metrics: detailsModal.metrics });
            await fetchRecords();
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Cập nhật thất bại';
            // If server returned full HTML, shorten and strip tags for alert
            const stripTags = (s: string) => s.replace(/<[^>]*>/g, '');
            const short = msg.length > 300 ? `${stripTags(msg).slice(0, 300)}...` : stripTags(msg);
            alert(`Cập nhật thất bại: ${short}`);
            console.error('handleSaveDetails error (full):', err);
        }
    };

    // fetchWithAuth is declared above (memoized)

    useEffect(() => {
        fetchRecords();
    }, [fetchRecords]);

    const handleDelete = async (id: string) => {
        if (!confirm('Xóa lịch sử này?')) return;
        try {
            const res = await fetchWithAuth(`/api/auto-link/admin/delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            if (!res.ok) {
                try {
                    const clone = res.clone();
                    const errJson = await clone.json();
                    throw new Error(errJson?.error || JSON.stringify(errJson));
                } catch {
                    const clone2 = res.clone();
                    const txt = await clone2.text();
                    throw new Error(txt || `Request failed ${res.status}`);
                }
            }
            await fetchRecords();
        } catch (err) {
            alert('Xóa thất bại');
            console.error(err);
        }
    };

    const handleConfirm = async (id: string) => {
        if (!confirm('Xác nhận đơn này là hoàn thành?')) return;
        try {
            const res = await fetchWithAuth('/api/auto-link/admin/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: 'completed' }),
            });
            if (!res.ok) {
                if (res.status === 403) {
                    throw new Error('Không có quyền truy cập. Vui lòng đăng nhập với tài khoản admin.');
                }
                try {
                    const clone = res.clone();
                    const errJson = await clone.json();
                    throw new Error(errJson?.error || JSON.stringify(errJson));
                } catch {
                    const clone2 = res.clone();
                    const txt = await clone2.text();
                    throw new Error(txt || `Request failed ${res.status}`);
                }
            }
            await fetchRecords();
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Cập nhật thất bại';
            alert(msg);
            console.error('handleConfirm error:', err);
        }
    };

    const handleCancel = async (id: string) => {
        if (!confirm('Xác nhận hủy đơn này?')) return;
        try {
            const res = await fetchWithAuth('/api/auto-link/admin/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: 'failed' }),
            });
            if (!res.ok) {
                const txt = await res.text();
                throw new Error(txt || `Request failed ${res.status}`);
            }
            await fetchRecords();
        } catch (err) {
            alert('Hủy thất bại');
            console.error(err);
        }
    };

    const openProgressModal = (id: string, current = '') => {
        // try to parse existing progress JSON, otherwise seed one empty step
        let steps: { title: string; link: string }[] = [];
        try {
            if (current) {
                const parsed = JSON.parse(current);
                if (Array.isArray(parsed)) {
                    steps = parsed.map((s: unknown) => {
                        const item = s as Record<string, unknown> | null;
                        return {
                            title: item && typeof item.title === 'string' ? item.title : '',
                            link: item && typeof item.link === 'string' ? item.link : '',
                        };
                    });
                }
            }
        } catch {
            // not JSON, treat as single link
            if (current) steps = [{ title: 'Tiến trình', link: current }];
        }
        if (steps.length === 0) steps = [{ title: '', link: '' }];
        setProgressModal({ open: true, id, steps });
    };
    const closeProgressModal = () => setProgressModal({ open: false, id: undefined, steps: [] });
    const submitProgressModal = async () => {
        const id = progressModal.id;
        const steps = progressModal.steps.map(s => ({ title: s.title.trim(), link: s.link.trim() })).filter(s => s.link);
        if (!id || steps.length === 0) return alert('Vui lòng nhập ít nhất một tiến trình với link');
        try {
            const res = await fetchWithAuth('/api/auto-link/admin/update-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, progressLink: JSON.stringify(steps) }),
            });
            if (!res.ok) {
                if (res.status === 403) {
                    throw new Error('Không có quyền truy cập. Vui lòng đăng nhập với tài khoản admin.');
                }
                try {
                    const clone = res.clone();
                    const errJson = await clone.json();
                    throw new Error(errJson?.error || JSON.stringify(errJson));
                } catch {
                    const clone2 = res.clone();
                    const txt = await clone2.text();
                    throw new Error(txt || `Request failed ${res.status}`);
                }
            }
            closeProgressModal();
            await fetchRecords();
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Cập nhật tiến trình thất bại';
            alert(msg);
            console.error('submitProgressModal error:', err);
        }
    };

    const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
    const start = (page - 1) * pageSize;
    const paged = records.slice(start, start + pageSize);

    return (
        <div className="p-6">
            <div className="flex items-center justify-between mb-6 gap-4">
                <div>
                    <h1 className="text-2xl font-bold">Quản lý Shoppe</h1>
                    <div className="text-sm text-slate-600">Tổng: {records.length} đơn</div>
                </div>
                <div className="flex items-center gap-2">
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm kiếm link hoặc email" className="px-3 py-2 border rounded-md w-64 text-sm" />
                    <button onClick={() => { setRefreshing(true); fetchRecords().finally(() => setRefreshing(false)); }} className="px-3 py-2 bg-slate-800 text-white rounded-md text-sm">{refreshing ? 'Đang...' : 'Làm mới'}</button>
                </div>
            </div>

            {loading && <div className="mb-4">Đang tải...</div>}
            {error && <div className="mb-4 text-red-600">{error}</div>}

            <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                        <tr className="text-left text-xs text-gray-600">
                            <th className="px-4 py-3">Link</th>
                            <th className="px-4 py-3">Người dùng</th>
                            <th className="px-4 py-3">Gói / Số tiền</th>
                            <th className="px-4 py-3">Nền tảng</th>
                            <th className="px-4 py-3">Trạng thái</th>
                            <th className="px-4 py-3">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paged.filter(r => {
                            if (!query) return true;
                            const q = query.toLowerCase();
                            return (r.affiliateLink || '').toLowerCase().includes(q) || (r.userEmail || r.userId || '').toLowerCase().includes(q);
                        }).map((r) => (
                            <tr key={r._id} className="border-t hover:bg-gray-50 align-top">
                                <td className="px-4 py-3 max-w-md wrap-break-word">
                                    <div className="font-medium">{r.affiliateLink}</div>
                                    {r.adminProgress && <div className="text-xs text-gray-500 mt-1">Tiến trình: <a className="text-blue-600" href={r.adminProgress} target="_blank" rel="noreferrer">{r.adminProgress}</a></div>}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="text-slate-700">{r.userEmail || r.userId}</div>
                                </td>
                                <td className="px-4 py-3">{r.planType} <div className="text-xs text-gray-500">{r.amount?.toLocaleString?.()} đ</div></td>
                                <td className="px-4 py-3">{r.platforms?.join(', ') || 'Chưa có'}</td>
                                <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs ${r.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : r.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{r.status}</span></td>
                                <td className="px-4 py-3">
                                    <div className="relative z-20 flex gap-2">
                                        <button onClick={() => handleDelete(r._id)} className="px-2 py-1 rounded bg-red-100 text-red-700 text-xs">Xóa</button>
                                        <button onClick={() => navigator.clipboard.writeText(r.affiliateLink)} className="px-2 py-1 rounded bg-slate-100 text-xs">Sao chép</button>
                                        <button onClick={() => handleConfirm(r._id)} className="px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-xs">Hoàn thành</button>
                                        <button onClick={() => handleCancel(r._id)} className="px-2 py-1 rounded bg-yellow-100 text-yellow-700 text-xs">Hủy</button>
                                        <button onClick={() => openProgressModal(r._id, r.adminProgress || '')} className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs">Tiến trình</button>
                                        <button onClick={() => {
                                            const m = (r as unknown as { affiliateMetrics?: AffiliateMetrics }).affiliateMetrics || null;
                                            setDetailsModal({
                                                open: true,
                                                id: r._id,
                                                metrics: {
                                                    clicks: Number(m?.clicks ?? 0),
                                                    orders: Number(m?.orders ?? 0),
                                                    successfulOrders: Number(m?.successfulOrders ?? 0),
                                                    cancelledOrders: Number(m?.cancelledOrders ?? 0),
                                                    videos: Number(m?.videos ?? 0),
                                                    images: Number(m?.images ?? 0),
                                                    estimatedCommission: Number(m?.estimatedCommission ?? 0),
                                                }
                                            });
                                        }} className="px-2 py-1 rounded bg-indigo-100 text-indigo-700 text-xs">Chi tiết</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {paged.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-gray-500">Không có đơn nào</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-600">Trang {page} / {totalPages}</div>
                <div className="flex items-center gap-2">
                    <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded bg-slate-100 disabled:opacity-50">Prev</button>
                    {Array.from({ length: totalPages }).map((_, i) => (
                        <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded ${page === i + 1 ? 'bg-slate-700 text-white' : 'bg-slate-100'}`}>{i + 1}</button>
                    ))}
                    <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 rounded bg-slate-100 disabled:opacity-50">Next</button>
                </div>
            </div>
            {progressModal.open && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 px-4">
                    <div className="bg-white rounded-md p-6 w-full max-w-2xl">
                        <h3 className="text-xl font-semibold mb-4">Cập nhật tiến trình</h3>
                        <div className="space-y-3 max-h-[60vh] overflow-auto">
                            {progressModal.steps.map((step, idx) => (
                                <div key={idx} className="border rounded p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-sm font-medium">Mục tiến trình {idx + 1}</label>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => setProgressModal(s => ({ ...s, steps: s.steps.filter((_, i) => i !== idx) }))} className="text-sm text-red-600">Xóa</button>
                                        </div>
                                    </div>
                                    <input value={step.title} onChange={(e) => setProgressModal(s => ({ ...s, steps: s.steps.map((st, i) => i === idx ? { ...st, title: e.target.value } : st) }))} placeholder="Tiêu đề (ví dụ: Bắt đầu rải link)" className="w-full border px-3 py-2 rounded mb-2" />
                                    <input value={step.link} onChange={(e) => setProgressModal(s => ({ ...s, steps: s.steps.map((st, i) => i === idx ? { ...st, link: e.target.value } : st) }))} placeholder="Dán link tiến trình ở đây" className="w-full border px-3 py-2 rounded" />
                                </div>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                            <button onClick={() => setProgressModal(s => ({ ...s, steps: [...s.steps, { title: '', link: '' }] }))} className="px-3 py-2 rounded border">Thêm mục tiến trình</button>
                            <div className="flex-1" />
                            <button onClick={closeProgressModal} className="px-3 py-2 rounded border">Hủy</button>
                            <button onClick={submitProgressModal} className="px-3 py-2 rounded bg-blue-600 text-white">Lưu</button>
                        </div>
                    </div>
                </div>
            )}
            {detailsModal.open && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 px-4">
                    <div className="bg-white rounded-md p-6 w-full max-w-2xl">
                        <h3 className="text-xl font-semibold mb-4">Chỉnh sửa Chi tiết đơn</h3>
                        <div className="relative">
                            <div className="absolute -left-2 top-1/2 -translate-y-1/2 z-20">
                                <button onClick={() => { if (scrollRef.current) scrollRef.current.scrollBy({ left: -300, behavior: 'smooth' }); }} className="bg-white p-2 rounded-full shadow">◀</button>
                            </div>
                            <div className="absolute -right-2 top-1/2 -translate-y-1/2 z-20">
                                <button onClick={() => { if (scrollRef.current) scrollRef.current.scrollBy({ left: 300, behavior: 'smooth' }); }} className="bg-white p-2 rounded-full shadow">▶</button>
                            </div>
                            <div ref={scrollRef} className="flex gap-4 overflow-x-auto px-2 py-2 snap-x snap-mandatory scrollbar-hide" style={{ scrollSnapType: 'x mandatory' }}>
                                {[
                                    { key: 'clicks', label: 'Lượt Click', value: detailsModal.metrics.clicks, field: 'clicks' },
                                    { key: 'orders', label: 'Đơn hàng', value: detailsModal.metrics.orders, field: 'orders' },
                                    { key: 'success', label: 'Đã bán thành công', value: detailsModal.metrics.successfulOrders, field: 'successfulOrders' },
                                    { key: 'cancel', label: 'Đơn bị hủy', value: detailsModal.metrics.cancelledOrders, field: 'cancelledOrders' },
                                    { key: 'videos', label: 'Video bán hàng', value: detailsModal.metrics.videos, field: 'videos' },
                                    { key: 'images', label: 'Ảnh quảng cáo', value: detailsModal.metrics.images, field: 'images' },
                                    { key: 'commission', label: 'Hoa hồng ước tính (đ)', value: detailsModal.metrics.estimatedCommission, field: 'estimatedCommission' },
                                ].map(item => (
                                    <div key={item.key} className="min-w-[260px] snap-center bg-slate-50 rounded-lg p-4">
                                        <div className="text-xs text-slate-400">{item.label}</div>
                                        <input
                                            type="number"
                                            value={(item.value ?? 0) as number}
                                            onChange={(e) => setDetailsModal(d => ({ ...d, metrics: { ...d.metrics, [item.field]: Number(e.target.value) } }))}
                                            className="mt-2 w-full border px-3 py-2 rounded text-lg font-semibold"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 mt-4">
                            <div className="flex-1" />
                            <button onClick={() => setDetailsModal({ open: false, id: undefined, metrics: detailsModal.metrics })} className="px-3 py-2 rounded border">Hủy</button>
                            <button onClick={handleSaveDetails} className="px-3 py-2 rounded bg-blue-600 text-white">Lưu</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
