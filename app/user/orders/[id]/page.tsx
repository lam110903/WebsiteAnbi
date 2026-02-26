"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Header from "@/app/components/layout/Header";
import Footer from "@/app/components/layout/Footer";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";
import Image from "next/image";
import { getPaymentMethodLabelWithStatus } from "@/lib/paymentMethodUtils";

const statusConfig = {
    completed: { label: "Hoàn thành", color: "bg-green-100 text-green-700" },
    pending: { label: "Chờ xử lý", color: "bg-yellow-100 text-yellow-700" },
    shipping: { label: "Đang giao", color: "bg-blue-100 text-blue-700" },
    cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-700" },
};

interface OrderProduct {
    _id: string;
    name: string;
    image?: string;
    quantity: number;
    price: number;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
}

interface Voucher {
    code: string;
    discount: number;
    description?: string;
}

interface Order {
    _id: string;
    userId: string;
    date: string;
    products: OrderProduct[];
    total: number;
    status: keyof typeof statusConfig;
    fullName?: string;
    address?: string;
    phone?: string;
    email?: string;
    paymentMethod?: string;
    vouchers?: Voucher[];
    voucher?: { code?: string; discount?: number };
    discount?: number;
    finalTotal?: number;
    note?: string;
}


// Mapping for payment methods (case-insensitive, covers variants and special cases)
const getPaymentMethodLabel = (raw?: string): string => {
    // Use centralized utility - it handles all variations
    return getPaymentMethodLabelWithStatus(raw, '') || '';
};

function OrderDetailPage() {
    const params = useParams() ?? {};
    const orderId = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';
    console.log('OrderDetailPage params:', params, 'orderId:', orderId); // Thêm log để debug
    const { user } = useFirebaseAuth();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        if (!user || !orderId) {
            console.log('Không có user hoặc orderId', { user, orderId });
            return;
        }
        user.getIdToken().then(token => {
            console.log('Gọi API lấy đơn hàng với token:', token, 'orderId:', orderId);
            fetch(`/api/orders/${orderId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
                .then(res => {
                    console.log('Kết quả response:', res);
                    return res.json();
                })
                .then(data => {
                    console.log('Dữ liệu trả về từ API:', data);
                    if (data.error) {
                        setOrder(null);
                        console.error('Lỗi lấy đơn hàng:', data.error);
                    } else {
                        setOrder(data.order || null);
                    }
                    setLoading(false);
                })
                .catch((err) => {
                    setOrder(null);
                    setLoading(false);
                    console.error('Lỗi khi gọi API đơn hàng:', err);
                });
        });
    }, [user, orderId]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    const [showRaw, setShowRaw] = useState(false);

    const formatDateWithMs = (d?: string) => {
        if (!d) return 'Không rõ';
        try {
            const dt = new Date(String(d));
            if (isNaN(dt.getTime())) return 'Không rõ';
            return `${dt.toLocaleString('vi-VN')}.${dt.getMilliseconds().toString().padStart(3, '0')}`;
        } catch {
            return 'Không rõ';
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
    if (!order) return <div className="min-h-screen flex items-center justify-center text-gray-500">Không tìm thấy đơn hàng</div>;

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <div className="max-w-4xl mx-auto px-4 py-10">
                <div className="mb-4 flex items-center justify-between">
                    <button className="text-blue-600 hover:underline" onClick={() => router.back()}>&larr; Quay lại</button>
                    <div className="text-sm text-gray-500">ID: <span className="font-semibold">{order._id}</span></div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    <div className="p-6 border-b flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-semibold">Chi tiết đơn hàng</h2>
                            <div className="text-sm text-gray-500">Mã: {order._id.slice(-6).toUpperCase()}</div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="text-sm text-gray-600">{formatDateWithMs(order.date)}</div>
                            <button className="px-3 py-2 bg-gray-100 rounded-md text-sm hover:bg-gray-200" onClick={() => navigator.clipboard?.writeText(order._id)}>Sao chép</button>
                            <button className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm" onClick={() => window.print()}>In đơn</button>
                        </div>
                    </div>

                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-1">
                            <div className="text-sm text-gray-600 mb-2">Thông tin khách hàng</div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="text-sm"><b>Mã khách:</b> {order.userId}</div>
                                {order.fullName && <div className="text-sm mt-1"><b>Họ tên:</b> {order.fullName}</div>}
                                {order.address && <div className="text-sm mt-1"><b>Địa chỉ:</b> {order.address}</div>}
                                {order.phone && <div className="text-sm mt-1"><b>Điện thoại:</b> {order.phone}</div>}
                                {order.email && <div className="text-sm mt-1"><b>Email:</b> {order.email}</div>}
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <div className="bg-gray-50 p-4 rounded-lg mb-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <div className="text-sm text-gray-600">Phương thức</div>
                                        <div className="font-semibold">{getPaymentMethodLabel(order.paymentMethod)}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm text-gray-600">Trạng thái</div>
                                        <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${statusConfig[order.status]?.color || 'bg-gray-100'}`}>{statusConfig[order.status]?.label || order.status}</div>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-4">
                                    <div>
                                        <div className="text-sm text-gray-500">Tổng</div>
                                        <div className="text-lg font-bold text-red-600">{formatCurrency(typeof order.finalTotal === 'number' ? order.finalTotal : order.total)}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Voucher</div>
                                        <div className="text-sm text-gray-800">{order.vouchers && order.vouchers.length > 0 ? order.vouchers.map(v => v.code).join(', ') : '-'}</div>
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-500">Ghi chú</div>
                                        <div className="text-sm text-gray-800">{order.note || '-'}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-4 rounded-lg border">
                                <div className="text-sm text-gray-600 font-semibold mb-3">Sản phẩm</div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-left text-gray-600 border-b">
                                                <th className="py-2">Sản phẩm</th>
                                                <th className="py-2">Phiên bản</th>
                                                <th className="py-2 text-right">Giá</th>
                                                <th className="py-2 text-center">SL</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {order.products.map((item, idx) => {
                                                const rawColor = (item.selectedColor || '').toString().trim();
                                                const hexRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
                                                const colorCode = item.selectedColorCode ?? (hexRegex.test(rawColor) ? rawColor : undefined);
                                                const colorName = rawColor && !hexRegex.test(rawColor) ? rawColor : undefined;

                                                return (
                                                    <tr key={`${item._id ?? 'item'}-${idx}`} className="border-b">
                                                        <td className="py-3 flex items-center gap-3">
                                                            {(() => {
                                                                const displayImage = item.selectedVersionImage ?? item.selectedColorImage ?? item.image;
                                                                if (displayImage) {
                                                                    return (
                                                                        <Image
                                                                            src={displayImage}
                                                                            alt={item.name}
                                                                            width={48}
                                                                            height={48}
                                                                            className="w-12 h-12 object-cover rounded"
                                                                        />
                                                                    );
                                                                }
                                                                return <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-400">No</div>;
                                                            })()}
                                                            <div>
                                                                <div className="font-medium text-gray-800">{item.name}</div>
                                                                {(colorName || colorCode) && (
                                                                    <div className="text-xs text-gray-500 flex items-center gap-2">
                                                                        {colorCode && (
                                                                            <span
                                                                                className="w-4 h-4 rounded-full border"
                                                                                style={{ backgroundColor: colorCode }}
                                                                                aria-hidden
                                                                            />
                                                                        )}
                                                                        <span>Màu: {colorName ?? colorCode}</span>
                                                                        {colorCode && colorName && (
                                                                            <span className="text-[10px] text-gray-400">({colorCode})</span>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="py-3">{item.selectedVersion || '-'}</td>
                                                        <td className="py-3 text-right font-semibold">{item.price.toLocaleString('vi-VN')}đ</td>
                                                        <td className="py-3 text-center">{item.quantity}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 border-t bg-gray-50 flex items-center justify-between">
                        <div className="text-sm text-gray-600">Ngày đặt: <span className="font-semibold">{formatDateWithMs(order.date)}</span></div>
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

export default OrderDetailPage;
