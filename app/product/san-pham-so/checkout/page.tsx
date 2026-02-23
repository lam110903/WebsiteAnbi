'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import { CheckCircle2, ShoppingBag, User, CreditCard, Home } from 'lucide-react';

interface OrderInfo {
    productName: string;
    orderDate?: string | null;
    variantName?: string;
    quantity: number;
    price: number;
    totalPrice: number;
    buyerName: string;
    buyerPhone: string;
    buyerEmail: string;
    buyerNote?: string;
    productImage?: string;
    discountAmount?: number;
    voucherCode?: string;
    voucherTitle?: string;
}

function CheckoutPage() {
    const router = useRouter();
    const [orderInfo, setOrderInfo] = useState<OrderInfo | null>(null);
    const [balance, setBalance] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const orderId = urlParams.get('orderId');
        if (!orderId) {
            setLoading(false);
            return;
        }
        fetch(`/api/sanphamso/order?orderId=${encodeURIComponent(orderId)}`)
            .then(res => res.json())
            .then(data => {
                if (data.order) {
                    const o = data.order;
                    setOrderInfo({
                        orderDate: o.date || o.createdAt || null,
                        productName: o.productName || '',
                        variantName: o.variantName || '',
                        quantity: Number(o.quantity) || 1,
                        price: Number(o.price) || 0,
                        totalPrice: Number(o.totalPrice) || 0,
                        buyerName: o.buyerName || '',
                        buyerPhone: o.buyerPhone || '',
                        buyerEmail: o.buyerEmail || '',
                        buyerNote: o.buyerNote || '',
                        productImage: o.productImage || ''
                        ,
                        discountAmount: o.discountAmount != null ? Number(o.discountAmount) : undefined,
                        voucherCode: o.voucher && o.voucher.code ? o.voucher.code : undefined,
                        voucherTitle: o.voucher && o.voucher.title ? o.voucher.title : undefined,
                    });
                }
                const bal = data.balance != null ? Number(data.balance) : null;
                setBalance(!isNaN(bal as number) ? (bal as number) : null);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    const formatOrderDate = (dateStr?: string | null) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            const local = d.toLocaleString('vi-VN');
            const ms = d.getMilliseconds().toString().padStart(3, '0');
            return `${local}.${ms}`;
        } catch (e) {
            return '';
        }
    };

    return (
        <div className="h-screen flex flex-col bg-gray-50 overflow-hidden">
            <Header />

            <main className="flex-1 flex items-center justify-center p-4">
                <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl max-h-[80vh] overflow-auto border border-gray-100 flex flex-col">

                    {loading ? (
                        <div className="flex items-center justify-center h-96 text-gray-500 animate-pulse">Đang tải dữ liệu...</div>
                    ) : !orderInfo ? (
                        <div className="text-center py-20 italic">Không tìm thấy thông tin đơn hàng.</div>
                    ) : (
                        <>
                            {/* Header Success */}
                            <div className="bg-green-500 p-4 text-white flex items-center justify-center gap-3">
                                <CheckCircle2 size={28} />
                                <h1 className="text-xl font-bold uppercase tracking-wide">Đặt hàng thành công</h1>
                            </div>

                            <div className="px-6 pt-2 text-sm text-gray-700 flex justify-center">
                                <span>Thời gian đặt hàng:</span>
                                <span className="font-medium ml-2">{formatOrderDate(orderInfo.orderDate) || '-'}</span>
                            </div>

                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 leading-relaxed">

                                {/* Cột 1: Sản phẩm */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-blue-600 font-bold border-b pb-2">
                                        <ShoppingBag size={20} />
                                        <span>Sản phẩm đã mua</span>
                                    </div>
                                    <div className="flex gap-4 items-start bg-gray-50 p-3 rounded-xl border border-dashed border-gray-300">
                                        {orderInfo.productImage && (
                                            <div className="relative shrink-0 w-20 h-20 rounded-lg overflow-hidden border bg-white">
                                                <Image
                                                    src={orderInfo.productImage}
                                                    alt={orderInfo.productName}
                                                    width={128}
                                                    height={128}
                                                    className="object-cover"
                                                />
                                            </div>
                                        )}
                                        <div className="text-sm">
                                            <p className="font-bold text-gray-800 line-clamp-2 leading-snug mb-1">{orderInfo.productName}</p>
                                            <p className="text-gray-500 italic">Loại: {orderInfo.variantName || 'Mặc định'}</p>
                                            <p className="text-gray-600 mt-1">SL: <span className="font-bold">{orderInfo.quantity}</span> x {orderInfo.price.toLocaleString('vi-VN')}đ</p>
                                            {orderInfo.voucherCode && (
                                                <div className="text-sm text-green-700 mt-1">Áp dụng mã: <strong>{orderInfo.voucherCode}</strong> {orderInfo.voucherTitle ? `- ${orderInfo.voucherTitle}` : ''}</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center px-2">
                                        <span className="text-gray-600">Tổng thanh toán:</span>
                                        <div className="text-right">
                                            {orderInfo.discountAmount ? (
                                                <div>
                                                    <div className="text-sm line-through text-gray-400">{(orderInfo.totalPrice + (orderInfo.discountAmount || 0)).toLocaleString('vi-VN')}đ</div>
                                                    <div className="text-xl font-black text-red-600">{orderInfo.totalPrice.toLocaleString('vi-VN')}đ</div>
                                                    <div className="text-xs text-green-600">-{orderInfo.discountAmount.toLocaleString('vi-VN')}đ</div>
                                                </div>
                                            ) : (
                                                <div className="text-xl font-black text-red-600">{orderInfo.totalPrice.toLocaleString('vi-VN')}đ</div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Cột 2: Khách hàng */}
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-blue-600 font-bold border-b pb-2">
                                        <User size={20} />
                                        <span>Thông tin khách hàng</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 text-sm">
                                        <div className="flex justify-between border-b border-gray-50 pb-1">
                                            <span className="text-gray-500">Người nhận:</span>
                                            <span className="font-semibold text-gray-800">{orderInfo.buyerName}</span>
                                        </div>
                                        <div className="flex justify-between border-b border-gray-50 pb-1">
                                            <span className="text-gray-500">Số điện thoại:</span>
                                            <span className="font-semibold text-gray-800">{orderInfo.buyerPhone}</span>
                                        </div>
                                        <div className="flex justify-between border-b border-gray-50 pb-1">
                                            <span className="text-gray-500">Email:</span>
                                            <span className="font-semibold text-gray-800">{orderInfo.buyerEmail}</span>
                                        </div>
                                        {orderInfo.buyerNote && (
                                            <div className="mt-1">
                                                <p className="text-gray-500 text-xs uppercase font-bold">Ghi chú:</p>
                                                <p className="text-gray-600 bg-yellow-50 p-2 rounded italic text-xs">{orderInfo.buyerNote}</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Ví tiền */}
                                    <div className="bg-blue-50 p-3 rounded-xl flex items-center justify-between border border-blue-100">
                                        <div className="flex items-center gap-2 text-blue-700 text-sm font-bold">
                                            <CreditCard size={16} />
                                            <span>Số dư ví:</span>
                                        </div>
                                        <span className="text-blue-800 font-black">
                                            {typeof balance === 'number' ? balance.toLocaleString('vi-VN') : '0'}đ
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer Buttons */}
                            <div className="p-6 pt-0 flex gap-3">
                                <button
                                    onClick={() => router.push('/')}
                                    className="flex-1 bg-gray-800 hover:bg-black text-white font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-gray-200"
                                >
                                    <Home size={18} />
                                    Về trang chủ
                                </button>
                                <button
                                    onClick={() => window.print()}
                                    className="px-6 py-3 border-2 border-gray-200 rounded-xl font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                                >
                                    In đơn
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default CheckoutPage;