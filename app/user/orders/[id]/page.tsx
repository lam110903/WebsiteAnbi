"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Header from "@/app/components/layout/Header";
import Footer from "@/app/components/layout/Footer";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";
import Image from "next/image";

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
}

// Mapping for payment methods (case-insensitive, covers variants)
const isBankTransfer = (method?: string) => {
    if (!method) return false;
    const val = method.toLowerCase();
    return val === 'bank' || val === 'chuyen-khoan' || val === 'chuyenkhoan' || val === 'banktransfer' || val === 'bank_transfer';
};

const paymentMethodMap: Record<string, string> = {
    bank: 'Chuyển khoản qua ngân hàng',
    cod: 'Thanh toán khi nhận hàng',
    home: 'Thanh toán tại nhà',
    momo: 'Ví MoMo',
    vnpay: 'VNPay',
    zalopay: 'ZaloPay',
    // Add more as needed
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

    if (loading) return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
    if (!order) return <div className="min-h-screen flex items-center justify-center text-gray-500">Không tìm thấy đơn hàng</div>;

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />
            <div className="max-w-3xl mx-auto px-4 py-8">
                <button className="mb-4 text-blue-600 hover:underline" onClick={() => router.back()}>&larr; Quay lại</button>
                <h1 className="text-2xl font-bold mb-4">Chi tiết đơn hàng #{order._id.slice(-6).toUpperCase()}</h1>
                {/* Thông tin khách hàng */}
                <div className="mb-4 bg-white rounded-xl shadow p-4">
                    <div className="font-semibold text-gray-700 mb-1">Thông tin khách hàng</div>
                    <div className="text-sm text-gray-600 space-y-1">
                        <div><b>Mã khách hàng:</b> {order.userId}</div>
                        {order.fullName && <div><b>Họ tên:</b> {order.fullName}</div>}
                        {order.address && <div><b>Địa chỉ:</b> {order.address}</div>}
                        {order.phone && <div><b>Số điện thoại:</b> {order.phone}</div>}
                        {order.email && <div><b>Email:</b> {order.email}</div>}
                    </div>
                </div>
                {/* Thông tin thanh toán */}
                <div className="mb-4 bg-white rounded-xl shadow p-4">
                    <div className="font-semibold text-gray-700 mb-1">Thông tin thanh toán</div>
                    <div className="text-sm text-gray-600 space-y-1">
                        {order.paymentMethod && (
                            <div><b>Phương thức thanh toán:</b> {isBankTransfer(order.paymentMethod) ? 'Chuyển khoản qua ngân hàng' : (paymentMethodMap[order.paymentMethod] || order.paymentMethod)}</div>
                        )}
                        {/* Hiển thị tổng tiền đã trừ giảm giá nếu có voucher */}
                        {(() => {
                            let discount = 0;
                            if (order.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
                                discount = order.voucher.discount;
                            } else if (typeof order.discount === 'number' && order.discount > 0) {
                                discount = order.discount;
                            } else if (typeof order.finalTotal === 'number' && order.finalTotal < order.total) {
                                discount = order.total - order.finalTotal;
                            }
                            const totalAfterDiscount = order.total - discount;
                            if (discount > 0) {
                                return <>
                                    <span className="line-through text-gray-400 mr-1">{formatCurrency(order.total)}</span>
                                    <span className="text-red-600 font-bold">{formatCurrency(totalAfterDiscount)}</span>
                                    <span className="text-green-700 text-xs font-semibold ml-2">- {formatCurrency(discount)} (voucher)</span>
                                </>;
                            }
                            return <span>{formatCurrency(order.total)}</span>;
                        })()}
                        <div><b>Trạng thái:</b> <span className={`font-bold ${statusConfig[order.status]?.color || ''}`}>{statusConfig[order.status]?.label || order.status}</span></div>
                        <div><b>Ngày đặt:</b> {new Date(order.date).toLocaleString('vi-VN')}</div>
                        {order.vouchers && order.vouchers.length > 0 && (
                            <div>
                                <b>Voucher giảm giá:</b>
                                <ul className="list-disc ml-6">
                                    {order.vouchers.map((voucher, idx) => (
                                        <li key={voucher.code || idx}>
                                            <span className="font-semibold text-blue-700">{voucher.code}</span>
                                            {voucher.description && <span> - {voucher.description}</span>}
                                            {voucher.discount && <span> (Giảm {formatCurrency(voucher.discount)})</span>}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
                {/* Danh sách sản phẩm */}
                <div className="mb-4 bg-white rounded-xl shadow p-4">
                    <div className="font-semibold text-gray-700 mb-1">Sản phẩm</div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full border text-sm">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="p-2 border">Ảnh</th>
                                    <th className="p-2 border">Tên sản phẩm</th>
                                    <th className="p-2 border">Giá gốc</th>
                                    <th className="p-2 border">Giá bán</th>
                                    <th className="p-2 border">Số lượng</th>
                                </tr>
                            </thead>
                            <tbody>
                                {order.products.map((item: OrderProduct, idx: number) => (
                                    <tr key={item._id || idx}>
                                        <td className="p-2 border text-center">
                                            {item.image ? (
                                                <Image src={item.image} alt={item.name} width={56} height={56} className="w-14 h-14 object-contain mx-auto rounded" />
                                            ) : (
                                                <span className="text-gray-400">Không có ảnh</span>
                                            )}
                                        </td>
                                        <td className="p-2 border font-medium text-gray-800">{item.name}</td>
                                        <td className="p-2 border text-gray-400 line-through">{item.originalPrice ? item.originalPrice.toLocaleString('vi-VN') + 'đ' : ''}</td>
                                        <td className="p-2 border text-red-600 font-bold">{item.price.toLocaleString('vi-VN')}đ</td>
                                        <td className="p-2 border text-center">{item.quantity}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}

export default OrderDetailPage;
