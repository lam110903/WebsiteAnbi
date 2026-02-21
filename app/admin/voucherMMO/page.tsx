'use client';
import React, { useEffect, useState } from 'react';

type Product = { _id: string; name: string };

type Voucher = {
    _id?: string;
    code: string;
    title?: string;
    productIds?: string[];
    discountType?: 'percent' | 'fixed';
    discountValue?: number;
    startDate?: string;
    endDate?: string;
    active?: boolean;
    createdAt?: string;
};

export default function VoucherMMOPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [code, setCode] = useState('');
    const [title, setTitle] = useState('');
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
    const [discountValue, setDiscountValue] = useState<number>(10);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [createdVoucher, setCreatedVoucher] = useState<{
        _id?: string;
        code: string;
        title?: string;
        productIds?: string[];
        discountType?: 'percent' | 'fixed';
        discountValue?: number;
        startDate?: string;
        endDate?: string;
    } | null>(null);
    const [vouchers, setVouchers] = useState<Voucher[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);

    const formatDate = (iso?: string | Date) => {
        if (!iso) return '';
        try {
            const d = typeof iso === 'string' ? new Date(iso) : iso;
            return d.toLocaleString();
        } catch {
            return String(iso);
        }
    };

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/admin/products-mmo');
                if (!res.ok) throw new Error('Failed to load products');
                const data = await res.json();
                const list = Array.isArray(data.data) ? data.data : [];
                setProducts((list as Product[]).map((p: Product) => ({ _id: p._id, name: p.name })));
                // fetch existing voucherMMO entries
                try {
                    const vr = await fetch('/api/voucherMMO');
                    if (vr.ok) {
                        const vjson = await vr.json();
                        if (vjson && Array.isArray(vjson.vouchers)) {
                            setVouchers(vjson.vouchers as Voucher[]);
                        }
                    }
                } catch (err) {
                    console.warn('Failed to load voucherMMO list', err);
                }
            } catch (e) {
                setError(String(e));
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const toggleProduct = (id: string) => {
        setSelectedProductIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const generateCode = (len = 8) => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let out = '';
        for (let i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
        return out;
    };

    type VoucherRequest = {
        id?: string;
        code: string;
        title?: string;
        productIds?: string[];
        discountType?: 'percent' | 'fixed';
        discountValue?: number;
        startDate?: string;
        endDate?: string;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);
        if (!code.trim()) return setError('Vui lòng nhập mã voucher');
        if (!startDate || !endDate) return setError('Vui lòng chọn ngày bắt đầu và kết thúc');
        setSubmitting(true);
        try {
            const maxRetries = 3;
            let attempt = 0;
            let lastError: string | null = null;
            while (attempt < maxRetries) {
                const payloadCode = code.trim();
                const body: VoucherRequest = { code: payloadCode, title: title.trim(), productIds: selectedProductIds, discountType, discountValue, startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString() };
                let res: Response;
                if (editingId) {
                    body.id = editingId;
                    res = await fetch('/api/voucherMMO', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                } else {
                    res = await fetch('/api/voucherMMO', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                }
                type CreateVoucherResponse = { success: boolean; voucher?: typeof createdVoucher; message?: string };
                const json = await res.json() as CreateVoucherResponse;
                if (res.ok) {
                    const created = (json.voucher as Voucher) || null;
                    if (editingId) {
                        setSuccessMsg('Cập nhật voucher thành công');
                        if (created) setVouchers(prev => prev.map(v => (v._id === created._id ? created : v)));
                        setEditingId(null);
                    } else {
                        setSuccessMsg('Tạo voucher thành công');
                        if (created) setVouchers(prev => [created, ...prev]);
                    }
                    setCreatedVoucher(created);
                    setCode((created && created.code) || payloadCode);
                    lastError = null;
                    break;
                }
                // handle duplicate code by generating a new one and retrying
                if (res.status === 409) {
                    lastError = json.message || 'Mã voucher đã tồn tại.';
                    const newCode = generateCode();
                    setCode(newCode);
                    attempt++;
                    continue; // retry with new code
                }
                lastError = json.message || 'Tạo voucher thất bại';
                break;
            }
            if (lastError) throw new Error(lastError);
            // reset form
            setCode(''); setTitle(''); setSelectedProductIds([]); setDiscountValue(10); setStartDate(''); setEndDate('');
            setEditingId(null);
        } catch (e) {
            setError(String(e));
        } finally { setSubmitting(false); }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">Voucher MMO</h1>

            <section className="mb-6">
                <h2 className="font-semibold mb-2">Sản phẩm số</h2>
                {loading ? (
                    <div>Đang tải sản phẩm...</div>
                ) : error ? (
                    <div className="text-red-600">{error}</div>
                ) : (
                    <div className="grid grid-cols-2 gap-2">
                        {products.map(p => (
                            <label key={p._id} className="flex items-center gap-2 p-2 border rounded">
                                <input type="checkbox" checked={selectedProductIds.includes(p._id)} onChange={() => toggleProduct(p._id)} />
                                <span className="text-sm">{p.name}</span>
                            </label>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="font-semibold mb-2">Tạo voucher mới</h2>
                <form onSubmit={handleSubmit} className="space-y-3 bg-white p-4 rounded shadow">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex gap-2">
                            <input placeholder="Mã voucher" value={code} onChange={e => setCode(e.target.value)} className="border p-2 rounded flex-1" />
                            <button type="button" onClick={() => setCode(generateCode())} className="bg-gray-100 px-3 rounded">Tạo ngẫu nhiên</button>
                        </div>
                        <input placeholder="Tiêu đề (tùy chọn)" value={title} onChange={e => setTitle(e.target.value)} className="border p-2 rounded" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <select value={discountType} onChange={e => setDiscountType(e.target.value as 'percent' | 'fixed')} className="border p-2 rounded">
                            <option value="percent">Phần trăm</option>
                            <option value="fixed">Tiền cố định</option>
                        </select>
                        <input type="number" min={0} value={discountValue} onChange={e => setDiscountValue(Number(e.target.value))} className="border p-2 rounded" />
                        <div />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs text-gray-600">Ngày bắt đầu</label>
                            <input type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} className="border p-2 rounded w-full" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-600">Ngày kết thúc</label>
                            <input type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} className="border p-2 rounded w-full" />
                        </div>
                    </div>

                    {error && <div className="text-red-600">{error}</div>}
                    {successMsg && <div className="text-green-600">{successMsg}</div>}
                    {createdVoucher && (
                        <div className="mt-4 p-3 border rounded bg-gray-50">
                            <h3 className="font-semibold mb-2">Voucher đã tạo</h3>
                            <div className="text-sm mb-1"><strong>Mã:</strong> {createdVoucher.code}</div>
                            {createdVoucher.title && <div className="text-sm mb-1"><strong>Tiêu đề:</strong> {createdVoucher.title}</div>}
                            <div className="text-sm mb-1"><strong>Giảm:</strong> {createdVoucher.discountType === 'percent' ? `${createdVoucher.discountValue}%` : `${createdVoucher.discountValue}đ`}</div>
                            <div className="text-sm mb-1"><strong>Áp dụng cho:</strong> {createdVoucher.productIds && createdVoucher.productIds.length > 0 ? createdVoucher.productIds.map(id => products.find(p => p._id === id)?.name || id).join(', ') : 'Tất cả sản phẩm'}</div>
                            <div className="text-sm"><strong>Thời gian:</strong> {createdVoucher.startDate} → {createdVoucher.endDate}</div>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <button type="submit" disabled={submitting} className="bg-blue-600 text-white px-4 py-2 rounded">{submitting ? 'Đang gửi...' : 'Tạo voucher'}</button>
                        <button type="button" onClick={() => { setCode(''); setTitle(''); setSelectedProductIds([]); setDiscountValue(10); setStartDate(''); setEndDate(''); setError(null); setSuccessMsg(null); }} className="border px-4 py-2 rounded">Đặt lại</button>
                    </div>
                </form>
            </section>

            <section className="mt-6">
                <h2 className="font-semibold mb-2">Danh sách voucher đã lưu</h2>
                {vouchers.length === 0 ? (
                    <div className="text-sm text-gray-600">Chưa có voucher nào.</div>
                ) : (
                    <div className="grid gap-3">
                        {vouchers.map(v => (
                            <div key={v._id || v.code} className="p-3 border rounded bg-white">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="text-sm font-medium">{v.code}</div>
                                        {v.title && <div className="text-xs text-gray-600">{v.title}</div>}
                                    </div>
                                    <div className="text-sm text-right text-gray-700">
                                        <div>{v.discountType === 'percent' ? `${v.discountValue}%` : `${v.discountValue}đ`}</div>
                                        <div className="text-xs text-gray-500">{v.active ? 'Active' : 'Inactive'}</div>
                                    </div>
                                </div>
                                <div className="flex gap-2 mt-3">
                                    <button type="button" onClick={() => {
                                        // populate form for edit
                                        setEditingId(v._id || null);
                                        setCode(v.code || '');
                                        setTitle(v.title || '');
                                        setSelectedProductIds(v.productIds || []);
                                        setDiscountType(v.discountType === 'fixed' ? 'fixed' : 'percent');
                                        setDiscountValue(v.discountValue || 0);
                                        setStartDate(v.startDate ? new Date(v.startDate).toISOString().slice(0, 16) : '');
                                        setEndDate(v.endDate ? new Date(v.endDate).toISOString().slice(0, 16) : '');
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }} className="px-3 py-1 bg-yellow-100 rounded">Sửa</button>
                                    <button type="button" onClick={async () => {
                                        if (!v._id) return;
                                        if (!confirm('Xác nhận xoá voucher này?')) return;
                                        try {
                                            const res = await fetch('/api/voucherMMO', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: v._id }) });
                                            const j = await res.json();
                                            if (res.ok) {
                                                setVouchers(prev => prev.filter(x => x._id !== v._id));
                                                setSuccessMsg('Xoá voucher thành công');
                                            } else {
                                                setError(j.message || 'Xoá thất bại');
                                            }
                                        } catch (err) {
                                            setError(String(err));
                                        }
                                    }} className="px-3 py-1 bg-red-100 rounded">Xoá</button>
                                </div>
                                <div className="text-sm mt-2 text-gray-700"><strong>Áp dụng:</strong> {v.productIds && v.productIds.length > 0 ? v.productIds.map(id => products.find(p => p._id === id)?.name || id).join(', ') : 'Tất cả sản phẩm'}</div>
                                <div className="text-sm mt-1 text-gray-500"><strong>Thời gian:</strong> {formatDate(v.startDate)} → {formatDate(v.endDate)}</div>
                                {v.createdAt && <div className="text-xs mt-1 text-gray-400">Tạo: {formatDate(v.createdAt)}</div>}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
