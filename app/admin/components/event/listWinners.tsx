'use client';
import React, { useEffect, useState } from 'react';

interface Product {
    _id: string;
    name: string;
    code?: string;
}

interface HistoryEntry {
    _id: string;
    userName: string;
    prizeName: string;
    prizeCode?: string;
    spinDate: string; // ISO string
}

interface ApiHistoryItem {
    _id?: string;
    id?: string;
    userName?: string;
    userEmail?: string;
    prizeName?: string;
    prizeCode?: string;
    spinDate?: string;
    spinTime?: string | Date;
}

interface PrizeProduct {
    id?: number | string;
    _id?: string;
    name?: string;
    code?: string;
}

function pad(n: number) { return n < 10 ? `0${n}` : `${n}`; }
function formatDate(iso?: string | Date) {
    if (!iso) return '';
    const d = typeof iso === 'string' ? new Date(iso) : iso;
    if (Number.isNaN(d.getTime())) return '';
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    const ss = pad(d.getSeconds());
    const day = pad(d.getDate());
    const month = pad(d.getMonth() + 1);
    const year = d.getFullYear();
    return `${hh}:${mm}:${ss} ${day}/${month}/${year}`;
}

export default function ListWinners() {
    const [products, setProducts] = useState<Product[]>([]);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [accountName, setAccountName] = useState('');
    const [email, setEmail] = useState('');
    const [selectedProductId, setSelectedProductId] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchProducts();
        fetchHistory();
    }, []);

    async function fetchProducts() {
        try {
            const res = await fetch('/api/admin/lucky-wheel');
            if (!res.ok) return;
            const json = await res.json();
            // API returns { products: PrizeProduct[] }
            const list = (json.products || []).map((p: PrizeProduct) => ({
                _id: p.id != null ? String(p.id) : (p._id || ''),
                name: p.name || '',
                code: p.code || ''
            }));
            setProducts(list);
        } catch (err) {
            console.error('Failed to load lucky-wheel products', err);
        }
    }

    async function fetchHistory() {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/spin-history');
            if (!res.ok) return;
            const json = await res.json();
            // Handler may return `history` (masked) or `records`/`history` with ISO strings
            const list: HistoryEntry[] = (json.history || json.records || []).map((r: ApiHistoryItem) => ({
                _id: r._id || r.id || '',
                userName: r.userName || r.userEmail || 'Unknown',
                prizeName: r.prizeName || '',
                prizeCode: r.prizeCode || '',
                spinDate: r.spinDate || (r.spinTime ? new Date(r.spinTime).toISOString() : '')
            }));
            setHistory(list);
        } catch (err) {
            console.error('Failed to load history', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleCreate(e?: React.FormEvent) {
        if (e) e.preventDefault();
        if (!accountName || !selectedProductId) {
            alert('Vui lòng nhập tên tài khoản và chọn giải thưởng.');
            return;
        }
        const product = products.find(p => p._id === selectedProductId);
        if (!product) return;
        setSubmitting(true);
        try {
            const userEmailToSend = email && email.trim() !== ''
                ? email.trim()
                : (accountName.includes('@') ? accountName : `${accountName.replace(/\s+/g, '')}@example.com`);

            const body = {
                uid: 'admin-created',
                userEmail: userEmailToSend,
                userName: accountName,
                prizeId: product._id,
                prizeName: product.name,
                prizeCode: product.code || '',
                bonusReceived: 0
            };

            const res = await fetch('/api/admin/spin-history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (!res.ok) {
                let errBody: unknown = null;
                try { errBody = await res.json(); } catch { errBody = await res.text().catch(() => null); }
                console.error('Create winner failed', res.status, errBody);
                alert('Tạo thất bại');
                return;
            }
            // Refresh list
            setAccountName('');
            setEmail('');
            setSelectedProductId('');
            await fetchHistory();
        } catch (err) {
            console.error(err);
            alert('Lỗi server');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <h2>Danh sách người trúng (Admin)</h2>

            <form onSubmit={handleCreate} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ display: 'flex', flexDirection: 'column' }}>
                        Tên tài khoản
                        <input value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="Tên tài khoản hoặc email" />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column' }}>
                        Email (tuỳ chọn)
                        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email@domain.com" />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column' }}>
                        Giải thưởng (sản phẩm vòng quay)
                        <select value={selectedProductId} onChange={e => setSelectedProductId(e.target.value)}>
                            <option value="">-- Chọn sản phẩm --</option>
                            {products.map(p => (
                                <option key={p._id} value={p._id}>{p.name}</option>
                            ))}
                        </select>
                    </label>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                        <button type="submit" disabled={submitting}>{submitting ? 'Đang tạo...' : 'Tạo người trúng'}</button>
                        <button type="button" onClick={fetchHistory} disabled={loading}>{loading ? 'Đang tải...' : 'Làm mới'}</button>
                    </div>
                </div>
            </form>

            <div>
                <h3>Lịch sử trúng</h3>
                {loading ? <div>Đang tải...</div> : (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                <th style={{ textAlign: 'left', padding: 8 }}>Tài khoản</th>
                                <th style={{ textAlign: 'left', padding: 8 }}>Giải thưởng</th>
                                <th style={{ textAlign: 'left', padding: 8 }}>Mã</th>
                                <th style={{ textAlign: 'left', padding: 8 }}>Thời gian</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.length === 0 && (
                                <tr><td colSpan={4} style={{ padding: 8 }}>Chưa có dữ liệu</td></tr>
                            )}
                            {history.map(item => (
                                <tr key={item._id}>
                                    <td style={{ padding: 8 }}>{item.userName}</td>
                                    <td style={{ padding: 8 }}>{item.prizeName}</td>
                                    <td style={{ padding: 8 }}>{item.prizeCode}</td>
                                    <td style={{ padding: 8 }}>{formatDate(item.spinDate)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}