'use client'
import React from 'react'
import Header from '@/app/components/layout/Header';
import dynamic from 'next/dynamic';
const VoucherModal = dynamic(() => import('@/app/components/ui/cart/pay/voucher'), { ssr: false });
import Footer from '@/app/components/layout/Footer';
import { useEffect, useState } from 'react';
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";

interface SelectedVoucher {
    id: string;
    code: string;
    title?: string;
    discount?: number;
    discountType?: string;
    discountValue?: number;
}
interface CheckoutForm {
    name: string;
    phone: string;
    city: string;
    district: string;
    ward: string;
    address: string;
    delivery: string;
    email: string;
    note?: string;
}

interface CartItem {
    _id: string;
    name: string;
    image?: string;
    subImages?: string[];
    quantity: number;
    price: number;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    versions?: (string | { name: string; image?: string; _id?: string })[];
    colors?: (string | { color: string; image?: string; colorCode?: string })[];
}

function PayPage() {
    const { user } = useFirebaseAuth();
    const [form, setForm] = useState<CheckoutForm>({
        name: '',
        phone: '',
        city: '',
        district: '',
        ward: '',
        address: '',
        delivery: '',
        email: '',
        note: ''
    });

    // Luôn đồng bộ lại form từ localStorage mỗi khi trang pay được focus/mount
    useEffect(() => {
        const updateFormFromStorage = () => {
            const saved = localStorage.getItem('checkoutForm');
            if (saved) setForm(JSON.parse(saved));
        };
        updateFormFromStorage();
        window.addEventListener('focus', updateFormFromStorage);
        return () => window.removeEventListener('focus', updateFormFromStorage);
    }, []);
    const [cart, setCart] = useState<CartItem[]>([]);

    const [voucher, setVoucher] = useState<SelectedVoucher | null>(null);
    const [discount, setDiscount] = useState(0);
    const [voucherError, setVoucherError] = useState('');

    // Hàm xóa các sản phẩm đã đặt hàng khỏi giỏ hàng (chỉ xóa sản phẩm đã thanh toán, giữ lại sản phẩm khác)
    const clearCartOnServer = async () => {
        if (!user || cart.length === 0) return;
        const token = await user.getIdToken();
        try {
            // Gọi API để xóa từng sản phẩm đã chọn khỏi giỏ hàng
            for (const item of cart) {
                await fetch('/api/cart', {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        productId: item._id,
                        selectedVersion: item.selectedVersion,
                        selectedColor: item.selectedColor
                    })
                });
            }
        } catch (err) {
            console.error('Error clearing cart:', err);
        }
        // Xóa checkout info từ localStorage
        localStorage.removeItem('checkoutInfo');
        setCart([]);
    };

    // PayOS payment state
    const [payosLoading, setPayosLoading] = useState(false);
    const [payosError, setPayosError] = useState('');
    const [showProductList, setShowProductList] = useState(false);
    const [showVoucherModal, setShowVoucherModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<string>('');
    const [paymentError, setPaymentError] = useState<string>('');

    // Lấy sản phẩm đã chọn từ localStorage (lưu từ confirm page)
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    useEffect(() => {
        // Lấy danh sách sản phẩm từ localStorage (từ confirm page)
        const savedCheckout = typeof window !== 'undefined' ? localStorage.getItem('checkoutInfo') : null;
        if (savedCheckout) {
            try {
                const { form: savedForm, cart: savedCart } = JSON.parse(savedCheckout);
                if (Array.isArray(savedCart) && savedCart.length > 0) {
                    setCart(savedCart);
                    // Lưu form để hiển thị
                    setForm(prev => ({
                        ...prev,
                        ...savedForm
                    }));
                    return;
                }
            } catch (err) {
                console.error('Error parsing checkoutInfo from localStorage:', err);
            }
        }

        // Fallback: Lấy dari query string nếu không có localStorage
        const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const selected = searchParams ? searchParams.get('selected') : null;
        const ids = selected ? selected.split(',') : [];
        setSelectedIds(ids);
    }, []);

    useEffect(() => {
        // Nếu chưa có cart từ localStorage, fetch từ API
        if (cart.length === 0 && selectedIds.length > 0 && user) {
            const fetchCart = async () => {
                try {
                    const token = await user.getIdToken();
                    const res = await fetch('/api/cart', {
                        headers: { Authorization: `Bearer ${token}` },
                    });
                    const data = await res.json();
                    const allItems = data.cart || [];
                    const filtered = allItems.filter((item: CartItem) => selectedIds.includes(item._id));
                    setCart(filtered);
                } catch (err) {
                    console.error('Error fetching cart:', err);
                    setCart([]);
                }
            };
            fetchCart();
        }
    }, [user, selectedIds, cart.length]);

    // Tổng tiền hàng là tổng giá gốc
    const total = cart.reduce((acc, item) => acc + (item.originalPrice ? item.originalPrice * item.quantity : item.price * item.quantity), 0);
    // Tổng tiền thanh toán là tổng giá đã giảm (giá bán)
    const payTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const shippingFee = 0;
    // Giảm giá trực tiếp là tổng chênh lệch giá gốc - giá bán
    const directDiscount = cart.reduce((acc, item) => acc + ((item.originalPrice && item.originalPrice > item.price) ? (item.originalPrice - item.price) * item.quantity : 0), 0);
    // Discount voucher không vượt quá tổng giá bán
    const validDiscount = Math.min(discount, payTotal);
    // Final total is total - discount + shippingFee, never negative
    const finalTotal = Math.max(0, Math.round(payTotal - validDiscount + shippingFee));
    const paymentOptions = [
        {
            id: 'cod',
            title: 'COD',
            desc: 'Thanh toán khi nhận hàng',
            icon: 'https://cdn-icons-png.flaticon.com/512/6491/6491490.png',
        },
        {
            id: 'bank',
            title: 'Ngân hàng',
            desc: 'Chuyển khoản QR/Số TK',
            icon: 'https://cdn-icons-png.flaticon.com/512/2830/2830284.png',
        },
        {
            id: 'momo',
            title: 'MoMo',
            desc: 'Thanh toán qua ví MoMo',
            icon: 'https://developers.momo.vn/v3/assets/images/MOMO-Logo-App-6262c3743a290ef02396a24ea2b66c35.png', // Thay bằng link thật
            disabled: true,
            maintenanceMsg: 'Tính năng đang bảo trì, vui lòng chọn phương thức khác.'
        },
    ];
    // Dummy voucher logic: 'SALE10' giảm 10%, 'SALE100K' giảm 100000đ
    const handleApplyVoucher = () => {
        if (!voucher || !voucher.code) {
            setDiscount(0);
            setVoucherError('');
            setVoucher(null);
            return;
        }
        // Gọi API để kiểm tra và áp dụng đúng mức giảm giá
        fetch(`/api/vouchers?code=${voucher.code}`)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.voucher) {
                    const v = data.voucher;
                    // Kiểm tra trạng thái hoạt động
                    if (v.isActive === false) {
                        setDiscount(0);
                        setVoucherError('Voucher này đã bị ngưng hoạt động!');
                        setVoucher(null);
                        return;
                    }
                    // Kiểm tra thời hạn
                    const now = new Date();
                    if (v.startDate && v.startTime && v.endDate && v.endTime) {
                        const start = new Date(`${v.startDate}T${v.startTime}`);
                        const end = new Date(`${v.endDate}T${v.endTime}`);
                        if (now < start) {
                            setDiscount(0);
                            setVoucherError('Voucher này chưa đến thời gian sử dụng!');
                            setVoucher(null);
                            return;
                        }
                        if (now > end) {
                            setDiscount(0);
                            setVoucherError('Voucher này đã hết hạn!');
                            setVoucher(null);
                            return;
                        }
                    } else if (v.endDate && v.endTime) {
                        const end = new Date(`${v.endDate}T${v.endTime}`);
                        if (now > end) {
                            setDiscount(0);
                            setVoucherError('Voucher này đã hết hạn!');
                            setVoucher(null);
                            return;
                        }
                    }
                    // Kiểm tra giới hạn số tài khoản đã dùng
                    if (typeof v.maxAccounts === 'number' && Array.isArray(v.usedAccounts) && v.usedAccounts.length >= v.maxAccounts) {
                        setDiscount(0);
                        setVoucherError('Voucher này đã đạt giới hạn số người dùng!');
                        setVoucher(null);
                        return;
                    }
                    let discountValue = 0;
                    if (v.discountType === 'percent') {
                        discountValue = Math.round(total * v.discountValue / 100);
                    } else if (v.discountType === 'amount') {
                        discountValue = v.discountValue;
                    }
                    setDiscount(discountValue);
                    setVoucher({
                        id: v._id || v.id || '',
                        code: v.code,
                        title: v.title || '',
                        discount: discountValue,
                        discountType: v.discountType,
                        discountValue: v.discountValue
                    });
                    setVoucherError('');
                } else {
                    setDiscount(0);
                    setVoucherError('Voucher không hợp lệ');
                    setVoucher(null);
                }
            })
            .catch(() => {
                setDiscount(0);
                setVoucherError('Không thể kiểm tra voucher');
                setVoucher(null);
            });
    };

    return (
        <div>
            <Header />
            <div className="w-full px-6">
                <div className="flex items-center gap-6">
                    <div className="flex flex-col items-center text-center cursor-pointer group" onClick={() => window.location.href = '/cart'}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-lg font-bold group-hover:bg-orange-500 group-hover:text-white transition">1</div>
                        <div className="mt-2 text-sm text-gray-500 group-hover:text-orange-600 transition font-medium">Giỏ hàng</div>
                    </div>
                    <div className="flex-1 h-0.5 bg-gray-200" />
                    <div className="flex flex-col items-center text-center cursor-pointer group" onClick={() => window.location.href = '/cart/confirm'}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-lg font-bold group-hover:bg-orange-500 group-hover:text-white transition">2</div>
                        <div className="mt-2 text-sm text-gray-500 group-hover:text-orange-600 transition font-medium">Xác Nhận</div>
                    </div>
                    <div className="flex-1 h-0.5 bg-gray-200" />
                    <div className="flex flex-col items-center text-center">
                        <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">●</div>
                        <div className="mt-2 text-xs text-orange-600">Thanh toán</div>
                    </div>
                </div>
            </div>
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 px-2 md:px-4 lg:px-0">
                {/* Thông tin thanh toán */}
                <div className="bg-white rounded-xl shadow p-6">
                    <div className="font-bold text-lg mb-4 text-gray-800">Thanh toán đơn hàng</div>
                    {/* Voucher */}
                    <div className="mb-4">
                        <label className="block font-medium mb-1">Mã giảm giá (voucher)</label>
                        <div className="flex gap-2 items-center">
                            <input
                                type="text"
                                value={voucher?.code || ''}
                                onChange={e => setVoucher({ id: '', code: e.target.value })}
                                placeholder="Nhập mã giảm giá"
                                className="border border-gray-200 rounded-lg px-4 py-2 flex-1 focus:ring-2 focus:ring-orange-400 outline-none"
                                disabled={!!(voucher && voucher.code && voucher.id && voucher.id !== '')}
                                readOnly={!!(voucher && voucher.code && voucher.id && voucher.id !== '')}
                            />
                            {(voucher && voucher.code && voucher.id && voucher.id !== '') && (
                                <button
                                    type="button"
                                    onClick={() => { setVoucher(null); setDiscount(0); setVoucherError(''); }}
                                    className="text-blue-500 hover:text-red-500 text-2xl px-2"
                                    aria-label="Xóa voucher"
                                >×</button>
                            )}
                            {(!voucher || !voucher.id || (voucher && voucher.code === '')) && (
                                <button
                                    type="button"
                                    onClick={handleApplyVoucher}
                                    className="bg-orange-500 text-white font-bold px-4 py-2 rounded-lg hover:bg-orange-600 transition"
                                >Áp dụng</button>
                            )}
                        </div>
                        {voucherError && <div className="text-xs text-red-500 mt-1">{voucherError}</div>}
                        {voucher && voucher.code && (
                            <div className="text-green-600 text-sm mt-1">
                                Mã voucher: <b>{voucher.code}</b><br />
                                Mức giảm của voucher: <b>-{discount.toLocaleString('vi-VN')}đ</b>
                            </div>
                        )}
                    </div>
                    <div>
                        {/* Chọn mã giảm giá có sẵn */}
                        <div className="mt-2">
                            <div
                                className="w-full border border-blue-200 rounded-lg px-4 py-2 text-blue-700 bg-white cursor-pointer hover:bg-blue-50 transition flex items-center justify-between"
                                onClick={() => setShowVoucherModal(true)}
                            >
                                {voucher && voucher.title
                                    ? `Đã chọn Voucher: ${voucher.title}`
                                    : 'hoặc chọn từ 1 mã giảm giá có sẵn'}
                                <span className="ml-2 text-blue-500">&gt;</span>
                            </div>
                        </div>
                        {showVoucherModal && (
                            <VoucherModal
                                onSelect={(voucherObj: { id: string; code: string; title?: string }) => {
                                    setShowVoucherModal(false);
                                    if (voucherObj && voucherObj.code) {
                                        fetch(`/api/vouchers?code=${voucherObj.code}`)
                                            .then(res => res.json())
                                            .then(data => {
                                                if (data.success && data.voucher) {
                                                    const v = data.voucher;
                                                    // Kiểm tra trạng thái hoạt động
                                                    if (v.isActive === false) {
                                                        setDiscount(0);
                                                        setVoucherError('Voucher này đã bị ngưng hoạt động!');
                                                        setVoucher(null);
                                                        return;
                                                    }
                                                    // Kiểm tra thời hạn
                                                    const now = new Date();
                                                    if (v.startDate && v.startTime && v.endDate && v.endTime) {
                                                        const start = new Date(`${v.startDate}T${v.startTime}`);
                                                        const end = new Date(`${v.endDate}T${v.endTime}`);
                                                        if (now < start) {
                                                            setDiscount(0);
                                                            setVoucherError('Voucher này chưa đến thời gian sử dụng!');
                                                            setVoucher(null);
                                                            return;
                                                        }
                                                        if (now > end) {
                                                            setDiscount(0);
                                                            setVoucherError('Voucher này đã hết hạn!');
                                                            setVoucher(null);
                                                            return;
                                                        }
                                                    } else if (v.endDate && v.endTime) {
                                                        const end = new Date(`${v.endDate}T${v.endTime}`);
                                                        if (now > end) {
                                                            setDiscount(0);
                                                            setVoucherError('Voucher này đã hết hạn!');
                                                            setVoucher(null);
                                                            return;
                                                        }
                                                    }
                                                    // Nếu hợp lệ thì áp dụng
                                                    setVoucher(voucherObj);
                                                    if (v.discountType === 'percent') {
                                                        setDiscount(Math.round(payTotal * v.discountValue / 100));
                                                    } else if (v.discountType === 'amount') {
                                                        setDiscount(v.discountValue);
                                                    } else {
                                                        setDiscount(0);
                                                    }
                                                    setVoucherError('');
                                                } else {
                                                    setDiscount(0);
                                                    setVoucherError('Voucher không hợp lệ');
                                                    setVoucher(null);
                                                }
                                            })
                                            .catch(() => {
                                                setDiscount(0);
                                                setVoucherError('Không thể kiểm tra voucher');
                                                setVoucher(null);
                                            });
                                    } else {
                                        setDiscount(0);
                                    }
                                }}
                                onClose={() => setShowVoucherModal(false)}
                                selectedVoucherId={voucher?.id || ''}
                            />
                        )}
                    </div>

                    <div className="mb-6 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        {/* Header của Section */}
                        <div className="bg-gray-50/50 px-4 py-3 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                </svg>
                                Sản phẩm trong đơn hàng
                            </h3>
                            <span className="text-xs font-medium bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
                                {cart.length} món
                            </span>
                        </div>

                        {/* List sản phẩm */}
                        <div className="divide-y divide-gray-50 px-4">
                            {cart.map((item, idx) => (
                                <div key={idx} className="py-4 flex items-center gap-4 group">
                                    {/* Thumbnail sản phẩm - Nếu không có ảnh dùng placeholder */}
                                    <div className="relative w-16 h-16 flex-shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={item.selectedColorImage || item.selectedVersionImage || item.image || 'https://via.placeholder.com/150'}
                                            alt={item.name}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                        />
                                        <span className="absolute -top-1 -right-1 bg-gray-900 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
                                            {item.quantity}
                                        </span>
                                    </div>

                                    {/* Thông tin sản phẩm */}
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-gray-800 truncate group-hover:text-red-600 transition-colors">
                                            {item.name}
                                        </div>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
                                                SL: {item.quantity}
                                            </span>
                                        </div>
                                        {(item.selectedVersion || item.selectedColor || item.selectedColorCode) && (
                                            <div className="text-xs text-gray-500 mt-2 space-y-0.5">
                                                {item.selectedVersion && <div>Phiên bản: <span className="font-semibold text-gray-700">{item.selectedVersion}</span></div>}
                                                {(item.selectedColorCode || item.selectedColor) && <div>Màu sắc: <span className="font-semibold text-gray-700">{item.selectedColorCode || item.selectedColor}</span></div>}
                                            </div>
                                        )}
                                    </div>

                                    {/* Giá tiền */}
                                    <div className="text-right">
                                        <div className="text-red-600 font-bold text-sm md:text-base">
                                            {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                                        </div>
                                        {item.originalPrice && item.originalPrice > item.price && (
                                            <div className="text-[11px] text-gray-400 line-through decoration-gray-300">
                                                {(item.originalPrice * item.quantity).toLocaleString('vi-VN')}đ
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer Section: Tạm tính */}
                        <div className="bg-gray-50/30 px-4 py-3 border-t border-gray-100">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-500">Tạm tính:</span>
                                <span className="font-semibold text-gray-900">
                                    {cart.reduce((total, item) => total + (item.price * item.quantity), 0).toLocaleString('vi-VN')}đ
                                </span>
                            </div>
                        </div>
                    </div>
                    {/* Tổng kết đơn hàng */}
                    <div className="space-y-2 text-base text-gray-700 mb-4">
                        <div><b>Số lượng sản phẩm:</b> {cart.reduce((acc, item) => acc + item.quantity, 0)}</div>
                        <div><b>Tổng tiền hàng:</b> {total.toLocaleString('vi-VN')}đ</div>
                        <div><b>Phí vận chuyển:</b> Miễn phí</div>
                        <div><b>Giảm giá trực tiếp:</b> -{directDiscount.toLocaleString('vi-VN')}đ</div>
                        {discount > 0 && (
                            <div className="text-green-600"><b>Voucher giảm giá:</b> -{discount.toLocaleString('vi-VN')}đ</div>
                        )}
                        <div className="text-lg font-bold text-red-600"><b>Tổng tiền thanh toán:</b> {finalTotal.toLocaleString('vi-VN')}đ</div>
                    </div>
                    {/* Phương thức thanh toán */}
                    <div className="mb-6 w-full max-w-4xl mx-auto">
                        <label className="block text-lg font-semibold mb-4 text-gray-800">
                            Chọn phương thức thanh toán <span className="text-red-500">*</span>
                        </label>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-2">
                            {paymentOptions.map((option) => (
                                <label
                                    key={option.id}
                                    className={`
        relative flex items-center p-5 border-2 rounded-2xl transition-all duration-300
        ${option.disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
        ${paymentMethod === option.id
                                            ? 'border-red-500 bg-red-50/50 shadow-md scale-[1.02] z-10'
                                            : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                                        }
      `}
                                >
                                    <input
                                        type="radio"
                                        name="payment"
                                        value={option.id}
                                        className="hidden"
                                        checked={paymentMethod === option.id}
                                        disabled={!!option.disabled}
                                        onChange={() => !option.disabled && setPaymentMethod(option.id)}
                                    />

                                    {/* Dấu tích hiện đại ở góc phải */}
                                    <div className={`
        absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all
        ${paymentMethod === option.id
                                            ? 'bg-red-500 border-red-500 scale-110'
                                            : 'border-gray-300 bg-white'
                                        }
      `}>
                                        {paymentMethod === option.id && (
                                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-4">
                                        {/* Icon Container */}
                                        <div className={`
          w-14 h-14 rounded-xl flex items-center justify-center transition-colors duration-300
          ${paymentMethod === option.id ? 'bg-white shadow-sm' : 'bg-gray-100'}
        `}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={option.icon}
                                                alt={option.title}
                                                className={`w-9 h-9 object-contain ${paymentMethod !== option.id && 'grayscale-[0.5]'}`}
                                            />
                                        </div>

                                        {/* Text Content */}
                                        <div className="flex flex-col">
                                            <span className={`font-bold text-sm uppercase tracking-wide ${paymentMethod === option.id ? 'text-red-700' : 'text-gray-700'}`}>
                                                {option.title}
                                            </span>
                                            <span className="text-xs text-gray-500 leading-tight">
                                                {option.desc}
                                            </span>
                                            {option.disabled && option.maintenanceMsg && (
                                                <span className="text-xs text-red-500 mt-1">{option.maintenanceMsg}</span>
                                            )}
                                        </div>
                                    </div>
                                </label>
                            ))}
                        </div>
                        {paymentError && <div className="text-red-500 text-sm mt-2">{paymentError}</div>}
                    </div>
                </div>
                {/* Thông tin nhận hàng */}
                <div className="bg-white rounded-xl shadow p-6">
                    <div className="font-bold text-lg mb-3 text-gray-800">Thông tin nhận hàng</div>
                    {form && (
                        <div className="space-y-2 text-base text-gray-700">
                            <div><b>Tên:</b> {form.name}</div>
                            <div><b>Số điện thoại:</b> {form.phone}</div>
                            <div><b>Email:</b> {form.email}</div>
                            <div>
                                <b>Nhận hàng tại:</b> {form.address}<br />
                                {[
                                    form.ward,
                                    form.district,
                                    form.city
                                ].filter(Boolean).join(', ')}
                            </div>
                            {form.note && <div><b>Ghi chú:</b> {form.note}</div>}
                        </div>
                    )}
                </div>
            </div>
            {/* Form thanh toán nổi bật */}
            <div className="w-full max-w-2xl mx-auto mt-8 px-2 md:px-4 lg:px-0">
                <form
                    onSubmit={async e => {
                        e.preventDefault();
                        if (!paymentMethod) {
                            setPaymentError('Vui lòng chọn phương thức thanh toán');
                            return;
                        } else {
                            setPaymentError('');
                        }
                        // Xác định paymentMethod chuẩn hóa để gửi lên API
                        let paymentMethodToSend = paymentMethod;
                        if (paymentMethod === 'cod') paymentMethodToSend = 'cod';
                        else if (paymentMethod === 'bank') paymentMethodToSend = 'bank';
                        else if (paymentMethod === 'momo') paymentMethodToSend = 'momo';
                        // Có thể mở rộng thêm các loại khác nếu có

                        if (paymentMethod === 'cod') {
                            if (!user) {
                                setPaymentError('Bạn cần đăng nhập để đặt hàng.');
                                return;
                            }
                            const token = await user.getIdToken();
                            try {
                                console.log('💳 [PAY] Creating order with cart data:', cart.map(item => ({
                                    _id: item._id,
                                    name: item.name,
                                    selectedVersion: item.selectedVersion,
                                    selectedColor: item.selectedColor,
                                    selectedColorCode: item.selectedColorCode,
                                    selectedVersionImage: item.selectedVersionImage,
                                    selectedColorImage: item.selectedColorImage
                                })));
                                const payload = {
                                    info: form,
                                    voucher,
                                    discount,
                                    products: cart,
                                    paymentMethod: paymentMethodToSend
                                };
                                const res = await fetch('/api/orders', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${token}`
                                    },
                                    body: JSON.stringify(payload)
                                });
                                const data = await res.json();
                                if (data.success && data.order && data.order._id) {
                                    await clearCartOnServer();
                                    window.location.href = `/cart/checkout?orderId=${data.order._id}`;
                                } else {
                                    setPaymentError('Đặt hàng thất bại: ' + (data.error || 'Lỗi không xác định'));
                                }
                            } catch {
                                setPaymentError('Không thể gửi đơn hàng. Vui lòng thử lại.');
                            }
                            return;
                        }
                        // PayOS QR Bank
                        if (paymentMethod === 'bank') {
                            setPayosLoading(true);
                            setPayosError('');
                            try {
                                if (!user) {
                                    setPayosError('Bạn cần đăng nhập để đặt hàng.');
                                    setPayosLoading(false);
                                    return;
                                }
                                const token = await user.getIdToken();
                                console.log('🏦 [PAY] Bank payment - Creating order with cart data:', cart.map(item => ({
                                    _id: item._id,
                                    name: item.name,
                                    selectedVersion: item.selectedVersion,
                                    selectedColor: item.selectedColor,
                                    selectedColorCode: item.selectedColorCode
                                })));
                                const payload = {
                                    info: form,
                                    voucher,
                                    discount,
                                    products: cart,
                                    paymentMethod: paymentMethodToSend
                                };
                                const orderRes = await fetch('/api/orders', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${token}`
                                    },
                                    body: JSON.stringify(payload)
                                });
                                const orderData = await orderRes.json();
                                if (!orderRes.ok || !orderData.order || !orderData.order._id) {
                                    setPayosError(orderData.error || 'Không thể tạo đơn hàng');
                                    setPayosLoading(false);
                                    return;
                                }
                                const orderCode = orderData.order.orderCode;
                                const payosRes = await fetch('/api/payos', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        amount: finalTotal,
                                        orderCode: orderCode,
                                        description: `Thanh toán ${orderCode}`
                                    })
                                });
                                const payosData = await payosRes.json();
                                if (payosRes.ok && payosData.payUrl) {
                                    await clearCartOnServer();
                                    window.location.href = payosData.payUrl;
                                } else {
                                    setPayosError(payosData.error || 'Không thể tạo link thanh toán PayOS');
                                }
                            } catch (err) {
                                setPayosError('Lỗi kết nối PayOS. Vui lòng thử lại.');
                            } finally {
                                setPayosLoading(false);
                            }
                            return;
                        }
                    }}
                    className="bg-white rounded-xl shadow p-6 md:p-8 sticky top-4 z-30"
                    style={{ position: 'sticky', top: '1rem', zIndex: 30 }}
                >
                    {/* Điều khoản và xác nhận - Đã tối ưu để đặt phía trên nút hành động */}
                    <div className="mb-6 w-full max-w-4xl mx-auto border-t pt-4">
                        <label className="flex items-start gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                required
                                defaultChecked
                                className="mt-1 h-4 w-4 accent-red-600 rounded cursor-pointer"
                            />
                            <span className="text-sm text-gray-700 leading-snug">
                                Bằng việc Đặt hàng, bạn đồng ý với
                                <a href="/tos" className="text-blue-600 hover:underline mx-1 font-medium">
                                    Điều khoản sử dụng
                                </a>
                                của Anbi.
                            </span>
                        </label>

                        <div className="mt-2 ml-7 p-3 bg-gray-50 rounded-lg border-l-2 border-red-500">
                            <p className="text-[11px] text-gray-500 italic leading-relaxed">
                                <span className="font-bold text-red-600 underline">Lưu ý:</span> Với các giao dịch từ 10 triệu trở lên, Anbi xin phép kiểm tra thẻ cứng và CCCD của đúng chủ thẻ trước khi giao hàng nhằm hạn chế gian lận.
                            </p>
                        </div>
                    </div>
                    <div className="fixed bottom-0 left-0 right-0 bg-white/95 z-50 border-t pt-2 pb-1 px-0.5 md:px-1 flex flex-col gap-1 shadow-[0_-2px_16px_0_rgba(0,0,0,0.08)]">
                        <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50 border-t border-gray-100 pb-safe shadow-[0_-8px_30px_rgb(0,0,0,0.08)]">
                            <div className="max-w-7xl mx-auto px-4 py-3">
                                {/* Dòng xem danh sách sản phẩm (nhỏ, gọn phía trên) */}
                                <div className="flex justify-center mb-2">
                                    <button
                                        type="button"
                                        className="text-xs font-medium text-gray-500 hover:text-blue-600 flex items-center gap-1 transition-colors bg-gray-100 px-3 py-1 rounded-full"
                                        onClick={() => setShowProductList(true)}
                                    >
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                        </svg>
                                        Xem {cart.reduce((acc, item) => acc + item.quantity, 0)} sản phẩm đã chọn
                                    </button>
                                </div>

                                <div className="flex items-center justify-between gap-4">
                                    {/* Cột hiển thị tiền */}
                                    <div className="flex flex-col">
                                        <span className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Tổng thanh toán</span>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-xl md:text-2xl font-black text-red-600">
                                                {finalTotal.toLocaleString('vi-VN')}
                                            </span>
                                            <span className="text-sm font-bold text-red-600">đ</span>
                                        </div>
                                    </div>

                                    {/* Cột nút bấm */}
                                    <div className="flex-1 max-w-[200px]">
                                        <button
                                            type="submit"
                                            className="w-full bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-bold py-3 px-6 rounded-2xl text-base transition-all duration-300 shadow-[0_4px_15px_rgba(220,38,38,0.3)] active:scale-95 flex items-center justify-center gap-2"
                                            disabled={cart.length === 0 || payosLoading}
                                        >
                                            <span>{payosLoading ? 'Đang tạo QR...' : 'Thanh toán'}</span>
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                            {payosError && (
                                                <div className="text-red-500 text-sm mt-2 text-center">{payosError}</div>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* Modal danh sách sản phẩm */}
                        {showProductList && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                                <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full p-6 relative animate-fadeIn">
                                    <button
                                        className="absolute top-2 right-2 text-gray-400 hover:text-red-500 text-2xl font-bold focus:outline-none"
                                        onClick={() => setShowProductList(false)}
                                        aria-label="Đóng"
                                    >×</button>
                                    <h3 className="text-lg font-bold mb-4 text-gray-800">Danh sách sản phẩm của bạn đang thanh toán</h3>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full border text-sm">
                                            <thead>
                                                <tr className="bg-gray-100">
                                                    <th className="p-2 border">Ảnh</th>
                                                    <th className="p-2 border">Tên sản phẩm</th>
                                                    <th className="p-2 border">Phiên bản</th>
                                                    <th className="p-2 border">Màu sắc</th>
                                                    <th className="p-2 border">Giá gốc</th>
                                                    <th className="p-2 border">Giá bán</th>
                                                    <th className="p-2 border">Số lượng</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {cart.map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td className="p-2 border text-center">
                                                            {item.selectedColorImage || item.selectedVersionImage || item.image ? (
                                                                <img src={item.selectedColorImage || item.selectedVersionImage || item.image} alt={item.name} className="w-14 h-14 object-contain mx-auto rounded" />
                                                            ) : (
                                                                <span className="text-gray-400">Không có ảnh</span>
                                                            )}
                                                        </td>
                                                        <td className="p-2 border font-medium text-gray-800">{item.name}</td>
                                                        <td className="p-2 border text-gray-600">{item.selectedVersion || '-'}</td>
                                                        <td className="p-2 border text-gray-600">{item.selectedColorCode || item.selectedColor || '-'}</td>
                                                        <td className="p-2 border text-gray-400 line-through">{item.originalPrice ? item.originalPrice.toLocaleString('vi-VN') + 'đ' : '-'}</td>
                                                        <td className="p-2 border text-red-600 font-bold">{item.price.toLocaleString('vi-VN')}đ</td>
                                                        <td className="p-2 border text-center">{item.quantity}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </form>
            </div>
            <Footer />
        </div>
    );
}
export default PayPage;