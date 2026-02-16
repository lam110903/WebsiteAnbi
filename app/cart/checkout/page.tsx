"use client";
import React from "react";
import Image from "next/image";
import { useOrder } from "@/app/hooks/useOrder";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";
import { useSearchParams } from "next/navigation";
function formatCurrency(amount: number) {
    return amount.toLocaleString("vi-VN", { style: "currency", currency: "VND" });
}
function CheckoutPage() {
    const searchParams = useSearchParams();
    const [orderId, setOrderId] = React.useState<string>("");
    const [bankMethod, setBankMethod] = React.useState<boolean>(false);
    const { user } = useFirebaseAuth();
    const [token, setToken] = React.useState<string>("");

    // Luôn lấy orderId từ URL, nếu không có thì báo lỗi
    React.useEffect(() => {
        const paramId = searchParams ? (searchParams.get('orderId') || "") : "";
        setOrderId(paramId);
        // Kiểm tra nếu có method=bank trên URL
        const method = searchParams ? searchParams.get('method') : null;
        setBankMethod(method === 'bank');
    }, [searchParams]);

    React.useEffect(() => {
        if (user) {
            user.getIdToken().then(setToken);
        }
    }, [user]);

    // Chỉ fetch order khi đã có token và orderId
    const shouldFetchOrder = !!orderId && !!token;
    const { data: order, error, isLoading } = useOrder(shouldFetchOrder ? orderId : '', shouldFetchOrder ? token : undefined);
    React.useEffect(() => {
        console.log('[Checkout] orderId:', orderId);
    }, [orderId]);
    React.useEffect(() => {
        console.log('[Checkout] order object:', order);
        if (order?.submittedProducts) {
            console.log('[Checkout] ✅ submittedProducts with variants:', order.submittedProducts.map((p: { _id?: string; name?: string; selectedVersion?: string; selectedColor?: string; selectedColorCode?: string; selectedVersionImage?: string; selectedColorImage?: string }) => ({
                _id: p._id,
                name: p.name,
                selectedVersion: p.selectedVersion,
                selectedColor: p.selectedColor,
                selectedColorCode: p.selectedColorCode,
                selectedVersionImage: p.selectedVersionImage,
                selectedColorImage: p.selectedColorImage
            })));
        }
    }, [order]);

    // Memoize products to avoid dependency warning
    type Product = {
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
    };
    const products: Product[] = React.useMemo(() => {
        if (!order) return [];
        return (order.submittedProducts && order.submittedProducts.length > 0)
            ? order.submittedProducts as Product[]
            : (order.products || []);
    }, [order]);
    React.useEffect(() => {
        console.log('[Checkout] products to render:', products);
    }, [products]);

    // ...existing code...

    // ...existing code...

    // --- Các biến phụ thuộc order ---
    const fullName = order?.fullName || order?.info?.name || "";
    const phone = order?.phone || order?.info?.phone || "";
    const address = order?.address || [order?.info?.address, order?.info?.ward, order?.info?.district, order?.info?.city].filter(Boolean).join(", ");
    const email = order?.email || "";
    let paymentMethod = order?.paymentMethod || "Thanh toán khi nhận hàng (COD)";
    if (bankMethod) paymentMethod = "Chuyển khoản qua ngân hàng";
    const total = order?.total || 0;
    let discount = 0;
    if (order?.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
        discount = order.voucher.discount;
    } else if (typeof order?.discount === 'number' && order.discount > 0) {
        discount = order.discount;
    } else if (typeof order?.finalTotal === 'number' && order.finalTotal < total) {
        discount = total - order.finalTotal;
    }
    let totalAfterDiscount = total - discount;
    if (typeof order?.finalTotal === 'number' && order.finalTotal < total && discount > 0) {
        totalAfterDiscount = order.finalTotal;
    }

    // Gửi email xác nhận đơn hàng khi trang checkout được load lần đầu (chỉ gửi 1 lần)
    React.useEffect(() => {
        if (!order || !email) return;
        const sentKey = `order-email-sent-${order._id}`;
        if (typeof window !== 'undefined' && !window.localStorage.getItem(sentKey)) {
            let createdAt: string = new Date().toISOString();
            // Use type guard to check if createdAt exists and is a string
            if (order && typeof (order as { createdAt?: unknown }).createdAt === 'string') {
                createdAt = ((order as unknown) as { createdAt: string }).createdAt;
            }
            fetch('/api/send-order-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    orderId: order._id,
                    fullName,
                    email,
                    phone,
                    address,
                    paymentMethod,
                    total,
                    discount,
                    totalAfterDiscount,
                    products: products.map(p => ({
                        name: p.name,
                        quantity: p.quantity,
                        price: p.price,
                        selectedVersion: p.selectedVersion,
                        selectedColor: p.selectedColor,
                        selectedColorCode: p.selectedColorCode
                    })),
                    createdAt,
                    note: order.note || '',
                })
            }).then(() => {
                window.localStorage.setItem(sentKey, '1');
            });
        }
    }, [order, email, fullName, phone, address, paymentMethod, total, discount, totalAfterDiscount, products]);

    if (!orderId) {
        return (
            <div className="text-center p-8 text-red-600">
                <div>Không tìm thấy orderId trên URL!</div>
                <div className="mt-2 text-xs text-gray-500">Vui lòng quay lại trang thanh toán và đặt hàng lại.</div>
            </div>
        );
    }
    if (!token) return <div className="text-center p-8">Đang xác thực người dùng...</div>;
    if (isLoading) return <div className="text-center p-8">Đang tải đơn hàng...</div>;
    if (error || !order) {
        return (
            <div className="max-w-md mx-auto my-10 p-8 text-center border border-red-100 rounded-2xl bg-red-50/30">
                <div className="text-red-500 font-semibold text-lg">
                    Không tìm thấy đơn hàng!
                </div>
                <div className="mt-6">
                    <button
                        onClick={() => window.location.href = "/"}
                        className="px-5 py-2 bg-white border border-gray-200 text-gray-600 rounded-full text-sm font-medium hover:bg-gray-50 hover:shadow-sm transition-all"
                    >
                        Trở về trang chủ
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto p-4">
            <div className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
                <h2 className="text-2xl font-semibold mb-4 text-green-700 text-center flex flex-col items-center justify-center gap-2">
                    <span className="mb-2">Cảm ơn bạn đã đặt hàng!</span>
                    <span className="flex items-center justify-center">
                        <span className="inline-flex items-center justify-center rounded-full bg-green-50 shadow-md border border-green-200 p-2">
                            <Image
                                src="https://res.cloudinary.com/dbrqeq09u/image/upload/v1764688429/Screenshot_2025-12-02_220744_wjga3b.png"
                                alt="Đặt hàng thành công"
                                width={52}
                                height={52}
                                className="w-14 h-14 object-contain rounded-full"
                            />
                        </span>
                    </span>
                </h2>
                <div className="mb-6 text-green-700 font-semibold text-center text-lg">Đơn hàng của bạn đã được ghi nhận và sẽ được xử lý sớm nhất.</div>
                {/* Lưu ý chú ý điện thoại */}
                <div className="mb-6 text-center text-orange-600 font-bold text-base">
                    Vui lòng chú ý điện thoại để nhận thông báo xác nhận và giao hàng!
                </div>
                {/* Thông tin khách hàng */}
                <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <h3 className="font-bold mb-2 text-gray-800 text-lg">Thông tin khách hàng</h3>
                        <div className="mb-1"><span className="font-medium">Họ và tên:</span> {fullName}</div>
                        <div className="mb-1"><span className="font-medium">Số điện thoại:</span> {phone}</div>
                        <div className="mb-1"><span className="font-medium">Địa chỉ nhận hàng:</span> {address}</div>
                        <div className="mb-1"><span className="font-medium">Email:</span> {email}</div>
                        <div className="mb-1"><span className="font-medium">Phương thức thanh toán:</span> {paymentMethod}</div>
                        {order.note && (
                            <div className="mb-1"><span className="font-medium">Ghi chú:</span> {order.note}</div>
                        )}
                        {/* Voucher nếu có */}
                        {order.voucher && order.voucher.code && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-300 rounded text-yellow-800 font-semibold text-sm">
                                <div><span className="font-medium">Mã voucher:</span> {order.voucher.code}</div>
                                <div className="mt-1 text-green-700 font-semibold">
                                    Mức giảm giá: {formatCurrency(discount)}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                        <h3 className="font-bold mb-2 text-gray-800 text-lg">Tóm tắt đơn hàng</h3>
                        <div className="flex justify-between mb-2">
                            <span className="text-gray-600">Số sản phẩm:</span>
                            <span className="font-semibold">{products.length}</span>
                        </div>
                        <div className="flex justify-between mb-2">
                            <span className="text-gray-600">Tổng tiền:</span>
                            <span className="font-bold text-lg text-red-600">{formatCurrency(total)}</span>
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between mb-2">
                                <span className="text-gray-600">Giảm giá voucher:</span>
                                <span className="font-bold text-lg text-green-600">- {formatCurrency(discount)}</span>
                            </div>
                        )}
                        <div className="flex justify-between mt-2 pt-2 border-t">
                            <span className="text-gray-800 font-bold">Thành tiền:</span>
                            <span className="font-extrabold text-2xl text-orange-600">{formatCurrency(totalAfterDiscount)}</span>
                        </div>
                    </div>
                </div>
                {/* Chi tiết sản phẩm */}
                <div className="mb-8">
                    <h3 className="font-bold mb-3 text-gray-800 text-lg">Chi tiết sản phẩm</h3>
                    <div className="overflow-x-auto">
                        <table className="min-w-full border rounded-xl overflow-hidden bg-white">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left font-semibold text-gray-700">Ảnh</th>
                                    <th className="p-3 text-left font-semibold text-gray-700">Tên sản phẩm</th>
                                    <th className="p-3 text-center font-semibold text-gray-700">Phiên bản</th>
                                    <th className="p-3 text-center font-semibold text-gray-700">Màu sắc</th>
                                    <th className="p-3 text-center font-semibold text-gray-700">Giá gốc</th>
                                    <th className="p-3 text-center font-semibold text-gray-700">Giá bán</th>
                                    <th className="p-3 text-center font-semibold text-gray-700">Số lượng</th>
                                    <th className="p-3 text-right font-semibold text-gray-700">Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((p, idx) => {
                                    console.log(`[Checkout] Product ${idx}:`, {
                                        name: p.name,
                                        selectedVersion: p.selectedVersion,
                                        selectedColor: p.selectedColor,
                                        selectedColorCode: p.selectedColorCode,
                                        selectedVersionImage: p.selectedVersionImage,
                                        selectedColorImage: p.selectedColorImage
                                    });
                                    return (
                                        <tr key={`${idx}-${p._id}-${p.selectedVersion || ''}-${p.selectedColor || ''}`} className="border-b hover:bg-gray-50 transition">
                                            <td className="p-2 text-center">
                                                <Image src={p.selectedColorImage || p.selectedVersionImage || p.image || '/images/default.png'} alt={p.name} width={64} height={64} className="w-16 h-16 object-contain rounded border bg-white mx-auto" />
                                            </td>
                                            <td className="p-2 font-medium text-gray-800 max-w-[200px] truncate">{p.name}</td>
                                            <td className="p-2 text-center text-gray-600">{p.selectedVersion || '-'}</td>
                                            <td className="p-2 text-center text-gray-600">{p.selectedColorCode || p.selectedColor || '-'}</td>
                                            <td className="p-2 text-center text-gray-400 line-through">{p.originalPrice ? formatCurrency(p.originalPrice) : ''}</td>
                                            <td className="p-2 text-center text-red-600 font-bold">{formatCurrency(p.price)}</td>
                                            <td className="p-2 text-center">{p.quantity}</td>
                                            <td className="p-2 text-right font-semibold">{formatCurrency(p.price * p.quantity)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                {/* Nút tiếp tục mua sắm */}
                <div className="flex flex-col items-center gap-4 mt-8">
                    <button
                        className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-xl text-lg shadow-lg hover:from-orange-600 hover:to-red-600 transition"
                        onClick={() => window.location.href = '/product/linh-kien'}
                    >
                        Tiếp tục mua sắm
                    </button>
                </div>
                <div className="text-center text-blue-700 font-semibold text-lg mt-4">
                    Cảm ơn bạn đã tin tưởng AnbiShop của chúng tôi!
                </div>
            </div>
        </div>
    );
}

export default CheckoutPage;