'use client';
import React, { useEffect, useState } from 'react';

type Order = {
    _id: string;
    orderCode?: string;
    date?: string | Date;
    buyerEmail?: string;
    buyerName?: string;
    totalPrice?: number;
    finalTotal?: number;
    status?: string;
    products?: OrderProduct[];
    previousBalance?: number;
    deductAmount?: number;
    balanceAfter?: number;
};

type OrderProduct = {
    _id?: string;
    name?: string;
    image?: string;
    selectedColor?: string;
    selectedVersion?: string;
    price?: number;
    quantity?: number;
    originalPrice?: number;
    selectedColorImage?: string;
    selectedVersionImage?: string;
    selectedColorCode?: string;
};

export default function OrderMMOPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [showDetail, setShowDetail] = useState(false);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 10;

    useEffect(() => {
        let mounted = true;
        const fetchOrders = async () => {
            setLoading(true);
            try {
                const res = await fetch('/api/sanphamso/orders?limit=200&onlyDigital=1');
                if (!res.ok) throw new Error(await res.text());
                const data = await res.json();
                // server already filters, but defensively filter client-side for legacy records
                const rawOrders = (data.orders || []) as unknown[];
                const onlyDigital = rawOrders.filter((raw): raw is Order => {
                    if (!raw || typeof raw !== 'object') return false;
                    const o = raw as Record<string, unknown>;
                    if (o.isDigital === true) return true;
                    // support legacy digital order shape: top-level productId/productName/productImage
                    if (typeof o.productId === 'string' || typeof o.productName === 'string' || typeof o.productImage === 'string') return true;
                    const products = o.products;
                    if (!Array.isArray(products)) return false;
                    return products.some(prod => {
                        if (!prod || typeof prod !== 'object') return false;
                        const p = prod as Record<string, unknown>;
                        return p.isDigital === true || p.productType === 'sanphamso' || p.productCategory === 'sanphamso';
                    });
                });
                if (mounted) setOrders(onlyDigital || []);
            } catch (err: unknown) {
                console.error(err);
                const msg = err instanceof Error ? err.message : String(err);
                if (mounted) setError(msg || 'Lỗi khi lấy danh sách đơn hàng');
            } finally {
                if (mounted) setLoading(false);
            }
        };
        fetchOrders();
        return () => { mounted = false; };
    }, []);

    const fmtDate = (d?: string | Date) => {
        if (!d) return '-';
        try {
            const dt = new Date(String(d));
            if (isNaN(dt.getTime())) return '-';
            return dt.toLocaleString('vi-VN') + '.' + dt.getMilliseconds().toString().padStart(3, '0');
        } catch {
            return '-';
        }
    };

    const statusBadgeClass = (s?: string) => {
        const st = (s || '').toLowerCase();
        if (st === 'completed') return 'bg-green-100 text-green-800';
        if (st === 'cancelled' || st === 'canceled') return 'bg-red-100 text-red-800';
        return 'bg-gray-100 text-gray-800';
    };

    const getFileName = (u?: unknown) => {
        try {
            const s = String(u ?? '');
            if (!s) return '';
            const name = s.split('/').pop()?.split('?')[0] ?? '';
            return name;
        } catch {
            return '';
        }
    };

    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold mb-4">Quản lý Đơn hàng Mạng xã hội</h1>
            <p className="mb-4">Danh sách các đơn hàng sản phẩm số (MMO/digital).</p>

            {loading && <div>Đang tải...</div>}
            {error && <div className="text-red-600">{error}</div>}

            {!loading && !error && (
                <div className="overflow-auto bg-white rounded-lg shadow p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2">
                            <input
                                className="border rounded px-3 py-1 text-sm w-64"
                                placeholder="Tìm theo mã, người mua, email..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded px-2 py-1 text-sm">
                                <option value="all">Tất cả trạng thái</option>
                                <option value="completed">Hoàn thành</option>
                                <option value="cancelled">Hủy</option>
                            </select>
                        </div>
                        <div className="text-sm text-gray-600">Tổng: <span className="font-semibold">{orders.length}</span></div>
                    </div>
                    <div className="w-full">
                        {(() => {
                            const q = query.trim().toLowerCase();
                            const visibleOrders = orders.filter(o => {
                                if (statusFilter !== 'all' && String(o.status || '').toLowerCase() !== statusFilter) return false;
                                if (!q) return true;
                                const hay = [o.orderCode, o.buyerName, o.buyerEmail, String(o._id)].filter(Boolean).join(' ').toLowerCase();
                                return hay.includes(q);
                            });
                            const total = visibleOrders.length;
                            const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
                            const currentPage = Math.min(Math.max(1, page), totalPages);
                            const start = (currentPage - 1) * PAGE_SIZE;
                            const end = start + PAGE_SIZE;
                            const currentPageOrders = visibleOrders.slice(start, end);

                            return (
                                <>
                                    <table className="min-w-full text-sm">
                                        <thead>
                                            <tr className="text-left text-gray-600 border-b">
                                                <th className="py-2">Mã</th>
                                                <th className="py-2">Người mua</th>
                                                <th className="py-2">Ngày</th>
                                                <th className="py-2 text-right">Tổng</th>
                                                <th className="py-2">Trạng thái</th>
                                                <th className="py-2">Hành động</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {currentPageOrders.map((o) => (
                                                <tr key={o._id} className="border-b hover:bg-gray-50">
                                                    <td className="py-3 align-top font-medium w-44">{o.orderCode || String(o._id).slice(-8)}<div className="text-xs text-gray-400">{o.buyerEmail || '-'}</div></td>
                                                    <td className="py-3 align-top w-48">{o.buyerName || '-'}</td>
                                                    <td className="py-3 align-top w-48">{fmtDate(o.date)}</td>
                                                    <td className="py-3 align-top text-right w-32">{(o.finalTotal ?? o.totalPrice ?? 0).toLocaleString('vi-VN')}đ</td>
                                                    <td className="py-3 align-top w-36">
                                                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs ${statusBadgeClass(o.status)}`}>{o.status || '-'}</span>
                                                    </td>
                                                    <td className="py-3 align-top">
                                                        <div className="flex flex-wrap gap-2">
                                                            {(o.status !== 'completed' && o.status !== 'cancelled') && (
                                                                <>
                                                                    <button className="px-2 py-1 bg-green-600 text-white rounded text-xs" onClick={async () => { if (!confirm('Xác nhận đánh dấu đơn hàng này là đã hoàn thành?')) return; try { const res = await fetch('/api/sanphamso/order', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: String(o.orderCode ?? o._id), orderCode: o.orderCode, status: 'completed' }) }); const payload = await res.json().catch(() => null); if (!res.ok) { const msg = payload?.message || payload?.error || (await res.text().catch(() => 'Cập nhật thất bại')); alert(msg); return; } setOrders(prev => prev.map(p => p._id === o._id ? { ...p, status: payload?.order?.status || 'completed' } : p)); } catch (err: unknown) { console.error(err); alert('Cập nhật trạng thái thất bại'); } }}>Hoàn thành</button>
                                                                    <button className="px-2 py-1 bg-yellow-600 text-white rounded text-xs" onClick={async () => { if (!confirm('Xác nhận hủy đơn hàng này?')) return; try { const res = await fetch('/api/sanphamso/order', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: String(o.orderCode ?? o._id), orderCode: o.orderCode, status: 'cancelled' }) }); const payload = await res.json().catch(() => null); if (!res.ok) { const msg = payload?.message || payload?.error || (await res.text().catch(() => 'Hủy thất bại')); alert(msg); return; } setOrders(prev => prev.map(p => p._id === o._id ? { ...p, status: payload?.order?.status || 'cancelled' } : p)); } catch (err: unknown) { console.error(err); alert('Hủy đơn hàng thất bại'); } }}>Hủy</button>
                                                                </>
                                                            )}
                                                            <button className="px-2 py-1 bg-red-600 text-white rounded text-xs" onClick={async () => { if (!confirm('Xác nhận xóa đơn hàng này?')) return; try { const res = await fetch(`/api/sanphamso/order?orderId=${encodeURIComponent(String(o.orderCode ?? o._id))}`, { method: 'DELETE' }); const payload = await res.json().catch(() => null); if (!res.ok) { const msg = payload?.message || payload?.error || (await res.text().catch(() => 'Xóa thất bại')); alert(msg); return; } if (payload?.success) setOrders(prev => prev.filter(p => p._id !== o._id)); } catch (err: unknown) { console.error(err); alert('Xóa đơn hàng thất bại'); } }}>Xóa</button>
                                                            <button className="px-2 py-1 bg-gray-200 text-black rounded text-xs" onClick={() => { setSelectedOrder(o); setShowDetail(true); }}>Xem</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    <div className="mt-3 flex items-center justify-between text-sm">
                                        <div className="text-gray-600">Hiển thị {start + 1}-{Math.min(end, total)} trong {total} đơn</div>
                                        <div className="flex items-center gap-2">
                                            <button className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Trước</button>
                                            <div className="px-2">{currentPage} / {totalPages}</div>
                                            <button className="px-2 py-1 border rounded disabled:opacity-50" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Tiếp</button>
                                        </div>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                    {/* Detail modal */}
                    {showDetail && selectedOrder && (
                        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                            <div className="bg-white rounded-lg shadow-lg w-11/12 max-w-2xl p-6">
                                <div className="flex justify-between items-start">
                                    <h2 className="text-lg font-semibold">Chi tiết đơn hàng {selectedOrder.orderCode || selectedOrder._id}</h2>
                                    <button className="text-gray-500" onClick={() => setShowDetail(false)}>Đóng</button>
                                </div>
                                <div className="mt-4 text-sm text-gray-700">
                                    <div><b>Người mua:</b> {selectedOrder.buyerName || '-'}</div>
                                    <div><b>Email:</b> {selectedOrder.buyerEmail || '-'}</div>
                                    <div><b>Ngày:</b> {fmtDate(selectedOrder.date)}</div>
                                    <div className="mt-3"><b>Sản phẩm:</b>
                                        <ul className="mt-2 space-y-2">
                                            {(() => {
                                                const so = selectedOrder as unknown as Record<string, unknown>;
                                                const productsForRender: unknown[] = Array.isArray(selectedOrder.products) && selectedOrder.products.length > 0
                                                    ? (selectedOrder.products as unknown[])
                                                    : [{
                                                        _id: String(so._id ?? selectedOrder._id),
                                                        name: String(so.productName ?? so.title ?? so.product_title ?? ''),
                                                        image: String(so.productImage ?? so.product_image ?? so.productImg ?? ''),
                                                        price: Number(so.price ?? so.finalTotal ?? so.totalPrice ?? 0),
                                                        quantity: Number(so.quantity ?? 1),
                                                        originalPrice: Number(so.originalPrice ?? 0),
                                                        selectedVersion: String(so.productVersion ?? so.version ?? ''),
                                                        selectedColor: String(so.productColor ?? ''),
                                                        selectedColorCode: String(so.productColorCode ?? so.sku ?? ''),
                                                        productType: String(so.productType ?? so.product_type ?? so.productCategory ?? ''),
                                                    }];

                                                return productsForRender.map((p, idx) => {
                                                    const prod = p as Record<string, unknown>;
                                                    const qty = Number((prod.quantity as unknown) ?? 1);
                                                    const price = Number((prod.price as unknown) ?? 0);
                                                    const original = Number((prod.originalPrice as unknown) ?? (prod.original_price as unknown) ?? 0);
                                                    const selectedVersion = String((prod.selectedVersion as unknown) ?? (prod.selected_version as unknown) ?? (prod.selectedVersionImage as unknown) ?? '');
                                                    const selectedColor = String((prod.selectedColor as unknown) ?? (prod.selected_color as unknown) ?? '');
                                                    const sku = String((prod.selectedColorCode as unknown) ?? (prod.sku as unknown) ?? (prod.code as unknown) ?? '');
                                                    const productType = String((prod.productType as unknown) ?? (prod.product_type as unknown) ?? (prod.productCategory as unknown) ?? '');
                                                    return (
                                                        <li key={(prod._id as string) || idx} className="flex items-start gap-3">
                                                            <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                                                                {((prod.image as unknown) || (prod.selectedVersionImage as unknown) || (prod.selectedColorImage as unknown)) ? (
                                                                    <img src={String((prod.selectedVersionImage as unknown) ?? (prod.selectedColorImage as unknown) ?? (prod.image as unknown) ?? '')} alt={String((prod.name as unknown) ?? '')} className="w-full h-full object-cover" />
                                                                ) : (
                                                                    <div className="text-xs text-gray-400">No image</div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="font-medium">{String((prod.name as unknown) ?? (prod.title as unknown) ?? '-')}</div>
                                                                <div className="text-xs text-gray-500">Số lượng: {qty}</div>
                                                                <div className="text-xs text-gray-400 mt-1">Ảnh: {getFileName((prod.selectedVersionImage as unknown) ?? (prod.selectedColorImage as unknown) ?? (prod.image as unknown)) || '-'}</div>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    Giá: <span className="font-semibold">{price.toLocaleString('vi-VN')}đ</span>
                                                                    {original > price && <span className="line-through text-gray-400 ml-2">{original.toLocaleString('vi-VN')}đ</span>}
                                                                </div>
                                                                {(selectedVersion || selectedColor || sku || productType) && (
                                                                    <div className="text-xs text-gray-500 mt-1">
                                                                        {selectedVersion && <div>Phiên bản: {selectedVersion}</div>}
                                                                        {selectedColor && <div>Màu: {selectedColor}</div>}
                                                                        {sku && <div>Mã: {sku}</div>}
                                                                        {productType && <div>Loại: {productType}</div>}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </li>
                                                    );
                                                });
                                            })()}
                                        </ul>
                                    </div>
                                    {/* Ghi chú nếu có */}
                                    {(() => {
                                        const so = selectedOrder as unknown as Record<string, unknown>;
                                        const note = String(so.note ?? so.buyerNote ?? so.noteText ?? so.memo ?? '');
                                        if (note && note.trim()) {
                                            return (
                                                <div className="mt-3">
                                                    <b>Ghi chú:</b>
                                                    <div className="mt-1 p-2 bg-yellow-50 rounded text-sm text-gray-700 whitespace-pre-wrap break-words max-h-60 overflow-auto">{note}</div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    })()}
                                    <div className="mt-3"><b>Tổng:</b> {(selectedOrder.finalTotal ?? selectedOrder.totalPrice ?? 0).toLocaleString('vi-VN')}đ</div>
                                    <div className="mt-2 grid grid-cols-3 gap-4 text-sm">
                                        <div><b>Số dư trước</b><div>{selectedOrder.previousBalance != null ? selectedOrder.previousBalance.toLocaleString('vi-VN') + 'đ' : '-'}</div></div>
                                        <div><b>Đã trừ</b><div>{selectedOrder.deductAmount != null ? selectedOrder.deductAmount.toLocaleString('vi-VN') + 'đ' : '-'}</div></div>
                                        <div><b>Số dư sau</b><div>{selectedOrder.balanceAfter != null ? selectedOrder.balanceAfter.toLocaleString('vi-VN') + 'đ' : '-'}</div></div>
                                    </div>
                                    <div className="mt-4 text-right">
                                        <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={() => setShowDetail(false)}>Đóng</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    {orders.length === 0 && <div className="text-gray-500 mt-4">Không có đơn hàng nào.</div>}
                </div>
            )}
        </div>
    );

}
