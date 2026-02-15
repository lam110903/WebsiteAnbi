"use client";
import React from "react";
import Image from "next/image";

interface Voucher {
    code: string;
    discount?: number;
    description?: string;
}
interface OrderInfo {
    name?: string;
    phone?: string;
    city?: string;
    district?: string;
    ward?: string;
    address?: string;
    delivery?: string;
    email?: string;
    note?: string;
}
interface Product {
    _id: string;
    name: string;
    quantity: number;
    price: number;
    image?: string;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
}
interface Order {
    _id: string;
    userId: string;
    date: string;
    products: Product[];
    total: number;
    status: string;
    fullName?: string;
    address?: string;
    phone?: string;
    email?: string;
    paymentMethod?: string;
    vouchers?: Voucher[];
    voucher?: Voucher;
    discount?: number;
    info?: OrderInfo;
}

type StatusConfig = Record<string, { label: string; color: string }>;

interface HardwareOrderDetailModalProps {
    show: boolean;
    order: Order | null;
    onClose: () => void;
    onDelete: () => void;
    onExportPDF: () => void;
    showDeleteConfirm: boolean;
    setShowDeleteConfirm: (show: boolean) => void;
    actionLoading: string;
    statusConfig: StatusConfig;
    formatCurrency: (amount: number) => string;
    format: (date: Date, formatStr: string) => string;
}

const HardwareOrderDetailModal: React.FC<HardwareOrderDetailModalProps> = ({
    show,
    order,
    onClose,
    onDelete,
    onExportPDF,
    showDeleteConfirm,
    setShowDeleteConfirm,
    actionLoading,
    statusConfig,
    formatCurrency,
    format,
}) => {
    if (!show || !order) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl relative border border-gray-200 max-h-[90vh] overflow-y-auto">
                <button className="absolute top-3 right-3 w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-2xl flex items-center justify-center text-gray-700 shadow transition" onClick={onClose} title="Đóng">×</button>
                <div className="mb-6 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold shadow">{order._id.slice(-2).toUpperCase()}</div>
                    <div>
                        <h2 className="text-xl font-bold mb-1">Chi tiết đơn hàng #{order._id.slice(-6).toUpperCase()}</h2>
                        <div className="text-sm text-gray-500">Ngày đặt: {order.date ? format(new Date(order.date), "dd/MM/yyyy HH:mm") : ""}</div>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    <div>
                        <div className="mb-2"><b>Khách hàng:</b> {order.fullName || order.info?.name || order.userId}</div>
                        <div className="mb-2"><b>SĐT:</b> {order.phone || order.info?.phone || ""}</div>
                        <div className="mb-2"><b>Email:</b> {order.email || order.info?.email || ""}</div>
                        <div className="mb-2"><b>Địa chỉ:</b> {order.address || (order.info ? [order.info.address, order.info.ward, order.info.district, order.info.city].filter(Boolean).join(", ") : "")}</div>
                        <div className="mb-2"><b>Ghi chú:</b> {order.info?.note || <span className='text-gray-400'>Không có</span>}</div>
                    </div>
                    <div>
                        <div className="mb-2"><b>Phương thức thanh toán:</b> {isBankTransfer(order.paymentMethod) ? 'Chuyển khoản qua ngân hàng' : (paymentMethodMap[order.paymentMethod || ''] || order.paymentMethod || <span className='text-gray-400'>COD</span>)}
                        </div>
                        <div className="mb-2"><b>Trạng thái:</b> <span className={`font-bold ${statusConfig[order.status]?.color || ''}`}>
                            {(() => {
                                const s = (order.status || '').toLowerCase();
                                switch (s) {
                                    case 'pending': return 'Chờ xử lý';
                                    case 'confirmed': return 'Đã xác nhận';
                                    case 'shipping': return 'Đang vận chuyển';
                                    case 'delivered': return 'Đã giao hàng';
                                    case 'paid': return 'Đã thanh toán';
                                    case 'cancelled': return 'Đã hủy';
                                    default: return statusConfig[order.status]?.label || order.status;
                                }
                            })()}
                        </span></div>
                        <div className="mb-2"><b>Voucher:</b> {order.vouchers && order.vouchers.length > 0
                            ? order.vouchers.map((v: Voucher) => (
                                <span key={v.code} className="text-blue-700 font-semibold mr-2">{v.code} {v.discount ? `- Giảm ${formatCurrency(v.discount)}` : ""}</span>
                            ))
                            : order.voucher?.code && (
                                <span className="text-blue-700 font-semibold">{order.voucher.code} {order.discount ? `- Giảm ${formatCurrency(order.discount)}` : ""}</span>
                            )}
                        </div>
                        <div className="mb-2"><b>Tổng tiền:</b> {(() => {
                            let discount = 0;
                            if (order.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
                                discount = order.voucher.discount;
                            } else if (typeof order.discount === 'number' && order.discount > 0) {
                                discount = order.discount;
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
                        </div>
                    </div>
                </div>
                <div className="mb-2 font-semibold text-gray-700">Danh sách sản phẩm</div>
                <div className="overflow-x-auto">
                    <table className="w-full border text-sm mb-2 rounded-xl overflow-hidden">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="p-2 border">Ảnh</th>
                                <th className="p-2 border">Tên sản phẩm</th>
                                <th className="p-2 border">Phiên bản</th>
                                <th className="p-2 border">Màu sắc</th>
                                <th className="p-2 border">Số lượng</th>
                                <th className="p-2 border">Đơn giá</th>
                                <th className="p-2 border">Thành tiền</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.products.map((p, idx) => (
                                <tr key={`${idx}-${p._id}-${p.selectedVersion || ''}-${p.selectedColor || ''}`}>
                                    <td className="p-2 border text-center">
                                        {p.selectedColorImage || p.selectedVersionImage || p.image ? (
                                            <Image src={p.selectedColorImage || p.selectedVersionImage || p.image || 'https://via.placeholder.com/150'} alt={p.name} width={56} height={56} className="w-14 h-14 object-contain rounded bg-white border mx-auto" />
                                        ) : (
                                            <span className="text-gray-400">Không có ảnh</span>
                                        )}
                                    </td>
                                    <td className="p-2 border">{p.name}</td>
                                    <td className="p-2 border text-gray-600">{p.selectedVersion || '-'}</td>
                                    <td className="p-2 border text-gray-600">{p.selectedColorCode || p.selectedColor || '-'}</td>
                                    <td className="p-2 border text-center">{p.quantity}</td>
                                    <td className="p-2 border text-right">{formatCurrency(p.price)}</td>
                                    <td className="p-2 border text-right">{formatCurrency(p.price * p.quantity)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {/* Nút xóa đơn hàng với modal xác nhận */}
                <div className="flex justify-end mt-6">
                    <button
                        className="px-4 py-2 bg-red-500 text-white rounded shadow hover:bg-red-600 disabled:opacity-50"
                        disabled={actionLoading === order._id + "delete"}
                        onClick={() => setShowDeleteConfirm(true)}
                    >
                        Xóa đơn hàng
                    </button>
                </div>
                <div className="flex justify-end mt-2">
                    <button
                        className="px-4 py-2 bg-blue-500 text-white rounded shadow hover:bg-blue-600"
                        onClick={onExportPDF}
                    >
                        Xuất file PDF
                    </button>
                </div>
                {/* Modal xác nhận xóa */}
                {typeof window !== 'undefined' && showDeleteConfirm && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full relative">
                            <button className="absolute top-2 right-2 text-2xl text-gray-400 hover:text-gray-700" onClick={() => setShowDeleteConfirm(false)}>&times;</button>
                            <h3 className="text-lg font-bold mb-4 text-red-600">Xác nhận xóa đơn hàng</h3>
                            <p className="mb-6">Bạn có chắc chắn muốn xóa đơn hàng <span className="font-mono font-bold">#{order._id.slice(-6).toUpperCase()}</span>?<br />Hành động này không thể hoàn tác.</p>
                            <div className="flex gap-3 justify-end">
                                <button className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300" onClick={() => setShowDeleteConfirm(false)}>Hủy</button>
                                <button
                                    className="px-4 py-2 rounded bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
                                    disabled={actionLoading === order._id + "delete"}
                                    onClick={onDelete}
                                >
                                    Xác nhận xóa
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Hàm kiểm tra chuyển khoản (bank transfer)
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
    // Thêm các phương thức khác nếu cần
};

export default HardwareOrderDetailModal;