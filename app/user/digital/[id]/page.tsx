'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';

interface DigitalOrder {
    _id: string;
    orderCode?: string | number;
    date?: string | Date | null;
    createdAt?: string | Date | null;
    productName?: string;
    productImage?: string;
    variantName?: string;
    quantity?: number;
    price?: number;
    totalPrice?: number;
    discountAmount?: number;
    status?: string;
    voucher?: { code?: string; title?: string } | null;
    voucherTitle?: string;
    buyerName?: string;
    buyerPhone?: string;
    buyerEmail?: string;
    buyerNote?: string;
    previousBalance?: number;
    deductAmount?: number;
    balanceAfter?: number;
    [k: string]: unknown;
}

export default function DigitalOrdersPage() {
    const params = useParams() as { id?: string };
    const orderId = params?.id || '';
    const router = useRouter();
    const [order, setOrder] = useState<DigitalOrder | null>(null);
    const [loading, setLoading] = useState(true);
    const [showRaw, setShowRaw] = useState(false);
    const [prevStatus, setPrevStatus] = useState<string | undefined>(undefined);
    const [showStatusNotif, setShowStatusNotif] = useState(false);

    useEffect(() => {
        if (!orderId) {
            setLoading(false);
            return;
        }
        setLoading(true);
        fetch(`/api/sanphamso/order?orderId=${encodeURIComponent(orderId)}`)
            .then(res => res.json())
            .then(data => {
                const o = (data && data.order) ? (data.order as DigitalOrder) : null;
                setOrder(o);
                setPrevStatus(o?.status);
                setLoading(false);
            })
            .catch(() => {
                setOrder(null);
                setLoading(false);
            });
    }, [orderId]);

    // Poll for status updates every 5s. Stop when final state reached.
    useEffect(() => {
        if (!orderId) return;
        let stopped = false;
        let attempts = 0;
        const maxAttempts = 120; // ~10 minutes

        const poll = async () => {
            try {
                const res = await fetch(`/api/sanphamso/order?orderId=${encodeURIComponent(orderId)}`);
                const data = await res.json();
                const o = (data && data.order) ? (data.order as DigitalOrder) : null;
                if (!o) return;
                // Detect status change
                if (prevStatus !== undefined && o.status && o.status !== prevStatus) {
                    setOrder(o);
                    setPrevStatus(o.status);
                    setShowStatusNotif(true);
                    window.setTimeout(() => setShowStatusNotif(false), 4000);
                } else if (prevStatus === undefined) {
                    setPrevStatus(o.status);
                    setOrder(o);
                } else {
                    setOrder(o);
                }

                attempts += 1;
                if (['completed', 'cancelled', 'failed'].includes(String(o.status).toLowerCase())) {
                    stopped = true;
                }
                if (attempts >= maxAttempts) stopped = true;
            } catch (e) {
                // ignore polling errors
            }
        };

        const id = setInterval(() => {
            if (stopped) return;
            poll();
        }, 5000);

        // initial poll
        poll();

        return () => clearInterval(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orderId, prevStatus]);

    const formatDateWithMs = (d?: string | Date | null) => {
        if (!d) return '';
        try {
            const dt = new Date(String(d));
            if (isNaN(dt.getTime())) return '';
            return `${dt.toLocaleString('vi-VN')}.${dt.getMilliseconds().toString().padStart(3, '0')}`;
        } catch {
            return String(d);
        }
    };

    const fmt = (n?: number) => (typeof n === 'number' ? n.toLocaleString('vi-VN') + 'đ' : '-');

    if (loading) return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
    if (!order) return <div className="min-h-screen flex items-center justify-center text-gray-500">Không tìm thấy đơn hàng số.</div>;

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <div className="max-w-4xl mx-auto px-4 py-10">
                <button className="mb-4 text-blue-600 hover:underline" onClick={() => router.back()}>&larr; Quay lại</button>

                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    <div className="p-6 border-b flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Chi tiết đơn hàng số</h2>
                            <div className="text-sm text-gray-500">#{order.orderCode ?? order._id}</div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="text-sm text-gray-600">{formatDateWithMs(order.date || order.createdAt) || 'Không rõ'}</div>
                            <button
                                className="px-3 py-2 bg-gray-100 rounded-md text-sm hover:bg-gray-200"
                                onClick={() => { navigator.clipboard?.writeText(String(order.orderCode ?? order._id)); }}
                            >Sao chép mã</button>
                            <button className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm" onClick={() => window.print()}>In đơn</button>
                        </div>
                    </div>

                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-1 flex flex-col items-center">
                            <div className="w-40 h-40 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={String(order.productImage || '')} alt={String(order.productName || '')} className="w-full h-full object-cover" />
                            </div>
                            <div className="mt-4 text-center">
                                <div className="font-semibold text-gray-800">{order.productName || 'Sản phẩm số'}</div>
                                {order.variantName && <div className="text-sm text-gray-500 mt-1">Loại: {order.variantName}</div>}
                            </div>
                        </div>

                        <div className="md:col-span-2 grid grid-cols-1 gap-4">
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm text-gray-500">Giá gốc</div>
                                        <div className="text-lg font-bold text-gray-900">{fmt(order.price ?? order.totalPrice)}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Số lượng</div>
                                        <div className="text-lg font-semibold">{order.quantity ?? 1}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Tổng</div>
                                        <div className="text-lg font-bold text-red-600">{fmt(order.totalPrice)}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-4 rounded-lg border">
                                <div className="text-sm text-gray-600">Thông tin thanh toán</div>
                                <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-gray-700">
                                    {typeof order.discountAmount === 'number' && <div><b>Giảm giá:</b> <div className="text-green-700">{fmt(order.discountAmount)}</div></div>}
                                    {order.voucher && order.voucher.code && <div><b>Voucher:</b> <div className="text-gray-800">{order.voucher.code}</div></div>}
                                    {order.voucherTitle && <div><b>Chi tiết voucher:</b> <div className="text-gray-800">{order.voucherTitle}</div></div>}
                                    {typeof order.previousBalance === 'number' && <div><b>Số dư trước:</b> <div className="text-gray-800">{fmt(order.previousBalance)}</div></div>}
                                    {typeof order.deductAmount === 'number' && <div><b>Đã trừ:</b> <div className="text-gray-800">{fmt(order.deductAmount)}</div></div>}
                                    {typeof order.balanceAfter === 'number' && <div><b>Số dư sau:</b> <div className="text-gray-800">{fmt(order.balanceAfter)}</div></div>}
                                </div>
                            </div>

                            <div className="bg-white p-4 rounded-lg border">
                                <div className="text-sm text-gray-600">Thông tin người nhận</div>
                                <div className="mt-3 text-sm text-gray-700 space-y-1">
                                    {order.buyerName && <div><b>Người nhận:</b> {order.buyerName}</div>}
                                    {order.buyerPhone && <div><b>Số điện thoại:</b> {order.buyerPhone}</div>}
                                    {order.buyerEmail && <div><b>Email:</b> {order.buyerEmail}</div>}
                                    {order.buyerNote && (
                                        <div>
                                            <b>Ghi chú:</b>
                                            <div className="mt-1 p-2 bg-yellow-50 rounded text-sm text-gray-700 whitespace-pre-wrap break-words max-h-60 overflow-auto">{order.buyerNote}</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 border-t bg-gray-50 flex items-center justify-between">
                        <div className="text-sm text-gray-600">Trạng thái: <span className="font-semibold text-green-700">Đã đặt hàng</span></div>
                        {/* <div>
                            <button className="px-3 py-2 text-sm bg-white rounded-md border mr-2" onClick={() => setShowRaw(v => !v)}>{showRaw ? 'Ẩn JSON' : 'Xem JSON'}</button>
                        </div> */}
                    </div>

                    {showRaw && (
                        <div className="p-6 bg-black text-white text-xs overflow-auto">
                            <pre>{JSON.stringify(order, null, 2)}</pre>
                        </div>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
}