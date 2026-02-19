'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';

interface OrderInfo {
    productName: string;
    variantName?: string;
    quantity: number;
    price: number;
    totalPrice: number;
    buyerName: string;
    buyerPhone: string;
    buyerEmail: string;
    buyerNote?: string;
    productImage?: string;
}

function CheckoutPage() {
    const router = useRouter();
    const [orderInfo, setOrderInfo] = useState<OrderInfo | null>(null);
    const [balance, setBalance] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Lấy orderId từ query param
        const urlParams = new URLSearchParams(window.location.search);
        const orderId = urlParams.get('orderId');
        if (!orderId) {
            setLoading(false);
            return;
        }
        // Gọi API lấy chi tiết đơn hàng và số dư
        fetch(`/api/sanphamso/order?orderId=${encodeURIComponent(orderId)}`)
            .then(res => res.json())
            .then(data => {
                if (data.order) setOrderInfo(data.order);
                setBalance(typeof data.balance === 'number' ? data.balance : null);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    if (loading) return <div>Đang tải...</div>;
    if (!orderInfo) return <div>Không tìm thấy thông tin đơn hàng.</div>;

    return (
        <div className="max-w-xl mx-auto p-6 bg-white rounded shadow mt-8">
            <h1 className="text-2xl font-bold mb-4 text-green-600">Đặt hàng thành công!</h1>
            <div className="mb-4 flex gap-4 items-start">
                {orderInfo.productImage && (
                    <img
                        src={orderInfo.productImage}
                        alt={orderInfo.productName}
                        className="w-28 h-28 object-cover rounded border"
                        style={{ minWidth: 80, minHeight: 80 }}
                    />
                )}
                <div className="flex-1">
                    <h2 className="font-semibold mb-2">Thông tin đơn hàng:</h2>
                    <ul className="text-gray-700">
                        <li><b>Sản phẩm:</b> {orderInfo.productName}</li>
                        <li><b>Phân loại:</b> {orderInfo.variantName || 'Không có'}</li>
                        <li><b>Số lượng:</b> {orderInfo.quantity}</li>
                        <li><b>Giá mỗi sản phẩm:</b> {orderInfo.price.toLocaleString('vi-VN')}đ</li>
                        <li><b>Tổng tiền:</b> <span className="text-red-600 font-bold">{orderInfo.totalPrice.toLocaleString('vi-VN')}đ</span></li>
                        <li><b>Họ tên:</b> {orderInfo.buyerName}</li>
                        <li><b>Số điện thoại:</b> {orderInfo.buyerPhone}</li>
                        <li><b>Email:</b> {orderInfo.buyerEmail}</li>
                        {orderInfo.buyerNote && <li><b>Ghi chú:</b> {orderInfo.buyerNote}</li>}
                    </ul>
                </div>
            </div>
            <div className="mb-4">
                <b>Số dư tài khoản còn lại:</b> <span className="text-blue-600 font-bold">{typeof balance === 'number' && !isNaN(balance) ? balance.toLocaleString('vi-VN') : '0'}đ</span>
            </div>
            <button className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded" onClick={() => router.push('/')}>Về trang chủ</button>
        </div>
    );


}

export default CheckoutPage;