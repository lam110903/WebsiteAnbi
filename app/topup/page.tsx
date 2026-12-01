"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";

import useFirebaseAuth from '../hooks/useFirebaseAuth';

interface PaymentMethod {
    id: string;
    name: string;
    description: string;
    icon: React.ReactNode;
    iconBg: string;
    fee?: string;
}

function TopUpPage() {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
    const [amount, setAmount] = useState<string>('');
    // Payment link (we redirect immediately to the payment URL)
    // State cho form thẻ cào
    const [viettelSerial, setViettelSerial] = useState('');
    const [viettelCode, setViettelCode] = useState('');
    const [viettelSerialError, setViettelSerialError] = useState('');
    const [viettelCodeError, setViettelCodeError] = useState('');
    const [viettelValue, setViettelValue] = useState('');
    const [showViettelConfirm, setShowViettelConfirm] = useState(false);
    const [confirmChecks, setConfirmChecks] = useState({ value: false, serial: false, code: false });
    // Track Viettel card submit attempts
    const [viettelSubmitCount, setViettelSubmitCount] = useState(0);
    const [viettelSubmitError, setViettelSubmitError] = useState('');
    const [viettelLoading, setViettelLoading] = useState(false);
    const [viettelSuccess, setViettelSuccess] = useState('');
    const paypalUsdVndRate = 25000;
    const paypalFeeRate = 0.044;
    const paypalFixedFeeUsd = 0.30;

    // Gửi thông tin thẻ Viettel về database
    const handleViettelSubmit = async () => {
        if (!viettelValue || !viettelSerial || !viettelCode) return;
        setViettelLoading(true);
        setViettelSuccess('');
        setViettelSubmitError('');
        try {
            const res = await fetch('/api/topup/viettel-card', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    value: viettelValue,
                    serial: viettelSerial,
                    code: viettelCode,
                    userId: user?.uid || null,
                    email: user?.email || '' // Gửi thêm email user vào API
                })
            });
            const data = await res.json();
            if (res.ok) {
                setViettelSuccess('Gửi thẻ thành công! Vui lòng chờ hệ thống xử lý.');
                // Reset form
                setViettelSerial('');
                setViettelCode('');
                setViettelValue('');
                setConfirmChecks({ value: false, serial: false, code: false });
            } else {
                setViettelSubmitError(data.error || 'Có lỗi xảy ra, vui lòng thử lại.');
            }
        } catch {
            setViettelSubmitError('Không thể gửi thẻ. Vui lòng kiểm tra kết nối hoặc thử lại sau ít phút.');
        } finally {
            setViettelLoading(false);
        }
    };

    const quickAmounts = [
        { value: 100000, label: '+100K' },
        { value: 200000, label: '+200K' },
        { value: 300000, label: '+300K', featured: true },
        { value: 500000, label: '+500K' },
        { value: 1000000, label: '+1,000,000K' },
        { value: 2000000, label: '+2,000,000K' },
        { value: 3000000, label: '+3,000,000K' },
        { value: 5000000, label: '+5,000,000K' },
    ];

    const paymentMethods: (PaymentMethod & { disabled?: boolean; maintenanceMsg?: string })[] = [
        {
            id: 'bank-qr',
            name: 'Nạp tự động bằng quét QR - Chuyển khoản ngân hàng',
            description: 'Quét mã QR chuyển khoản online. Phí 0%',
            icon: <img src="/images/bank.png" alt="Bank QR" className="w-12 h-12" />,
            iconBg: 'bg-blue-100',
            fee: 'Phí 0%'
        },
        {
            id: 'viettel-card',
            name: 'Nạp tiền qua thẻ cào Viettel',
            description: 'Nạp tiền qua thẻ cào Viettel, phí giao dịch 30%',
            icon: <img src="/images/Viettel.png" alt="Viettel Card" className="w-10 h-10" />,
            iconBg: 'bg-green-100',
            fee: 'Phí 30%'
        },
        {
            id: 'MoMo',
            name: 'Nạp tự động qua MoMo',
            description: 'Thanh toán nhanh qua ví MoMo, phí giao dịch 0%',
            icon: <img src="/images/momo.png" alt="MoMo" className="w-6 h-6" />,
            iconBg: 'bg-pink-100',
            fee: 'Phí 2%',
        },
        {
            id: 'paypal',
            name: 'Top up via PayPal',
            description: 'Secure international payment. Estimated fee: ~4.4% + $0.30',
            icon: <Image src="/images/paypal.webp" alt="PayPal" width={40} height={40} className="object-contain" />,
            iconBg: 'bg-blue-100',
            fee: '~4.4% + $0.30',
        },
        {
            id: 'vnpay',
            name: 'Nạp qua VNPAY',
            description: 'Thanh toán qua cổng VNPAY. (Đang bảo trì)',
            icon: <img src="/images/vnpay.png" alt="VNPAY" className="w-10 h-10" />,
            iconBg: 'bg-cyan-100',
            fee: '',
            disabled: true,
            maintenanceMsg: 'Tính năng đang bảo trì, vui lòng chọn phương thức khác.'
        },
    ];

    const handleSelectMethod = (methodId: string) => {
        if (selectedMethod === methodId) {
            setSelectedMethod(null); // Toggle off if clicking same method
        } else {
            setSelectedMethod(methodId);
        }
        setAmount(''); // Reset amount when changing method
    };

    const handleTopUp = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            alert('Vui lòng nhập số tiền hợp lệ!');
            return;
        }
        if (!user) {
            alert('Bạn cần đăng nhập để nạp Dcoin!');
            return;
        }
        try {
            // Tạo orderCode duy nhất ở client
            const orderCode = Date.now();
            const paymentEndpoint = selectedMethod === 'paypal'
                ? '/api/topup/paypal'
                : '/api/topup/payos';
            const res = await fetch(paymentEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: parseInt(amount, 10),
                    userId: user.uid,
                    orderCode,
                    email: user.email || '', // Gửi email
                    method: selectedMethod || 'payos'
                }),
            });
            const data = await res.json();
            if (data.payUrl) {
                // Mở link thanh toán ngay lập tức (không hiển thị QR)
                window.location.href = data.payUrl;
            } else {
                alert(data.error || 'Không tạo được link thanh toán!');
            }
        } catch {
            alert('Có lỗi khi tạo giao dịch!');
        }
    };

    const formatCurrency = (value: string) => {
        const number = value.replace(/\D/g, '');
        return number.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/\D/g, '');
        setAmount(value);
    };

    const handleQuickAmount = (value: number) => {
        const currentAmount = amount ? parseInt(amount) : 0;
        const newAmount = currentAmount + value;
        setAmount(newAmount.toString());
    };

    return (
        <>

            <div className="min-h-screen bg-gray-50">
                <Header />
                <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
                    {/* Header Section */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                            Nạp tiền vào tài khoản
                        </h1>
                        <p className="text-gray-600 text-sm md:text-base">
                            Bạn có thể chọn các phương thức thanh toán khả dụng bên dưới
                        </p>
                        {paymentMethods.map((method) => (
                            <div key={method.id}>
                                {/* Payment Method Button */}
                                <button
                                    onClick={() => {
                                        if (method.id === 'MoMo') {
                                            router.push('/topup/Momo');
                                            return;
                                        }
                                        if (!method.disabled) {
                                            handleSelectMethod(selectedMethod === method.id ? '' : method.id);
                                        }
                                    }}
                                    className={`w-full bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 p-4 text-left ${selectedMethod === method.id
                                        ? 'ring-2 ring-blue-500 border-transparent'
                                        : 'border border-gray-200 hover:border-blue-300'
                                        } ${method.disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                                    disabled={!!method.disabled}
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Icon */}
                                        <div className={`flex-shrink-0 w-12 h-12 ${method.iconBg} rounded-lg flex items-center justify-center`}>
                                            {method.icon}
                                        </div>
                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-1">
                                                {method.name}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                {method.description}
                                            </p>
                                            {method.disabled && method.maintenanceMsg && (
                                                <span className="text-xs text-red-500 font-semibold">{method.maintenanceMsg}</span>
                                            )}
                                        </div>
                                        {/* Radio indicator */}
                                        <div className="flex-shrink-0">
                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedMethod === method.id
                                                ? 'border-blue-500 bg-blue-500'
                                                : 'border-gray-300'
                                                }`}>
                                                {selectedMethod === method.id && !method.disabled && (
                                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                                {/* Amount Input Form - Show below selected method, except for disabled/maintenance */}
                                {selectedMethod === method.id && (
                                    method.id === 'viettel-card' ? (
                                        <div className="mt-3 rounded-2xl border-2 border-blue-400 p-6 bg-white animate-slideDown">
                                            <div className="flex flex-wrap gap-3 items-center">
                                                <select
                                                    aria-label="Chọn mệnh giá thẻ"
                                                    className="border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg px-4 py-2 flex-shrink-0 w-full sm:w-auto min-w-[160px] max-w-full transition-all"
                                                    value={viettelValue}
                                                    onChange={e => setViettelValue(e.target.value)}
                                                >
                                                    <option value="">---</option>
                                                    <option value="10000">Thẻ 10.000 - Nhận 7.000 vào tài khoản</option>
                                                    <option value="20000">Thẻ 20.000 - Nhận 14.000 vào tài khoản</option>
                                                    <option value="30000">Thẻ 30.000 - Nhận 21.000 vào tài khoản</option>
                                                    <option value="50000">Thẻ 50.000 - Nhận 35.000 vào tài khoản</option>
                                                    <option value="100000">Thẻ 100.000 - Nhận 70.000 vào tài khoản</option>
                                                    <option value="200000">Thẻ 200.000 - Nhận 140.000 vào tài khoản</option>
                                                    <option value="300000">Thẻ 300.000 - Nhận 210.000 vào tài khoản</option>
                                                    <option value="500000">Thẻ 500.000 - Nhận 350.000 vào tài khoản</option>
                                                    <option value="1000000">Thẻ 1.000.000 - Nhận 700.000 vào tài khoản</option>
                                                </select>
                                                {!viettelValue && (
                                                    <span className="text-red-500 text-sm w-full">Vui lòng chọn mệnh giá thẻ!</span>
                                                )}
                                                <div className="flex flex-col grow min-w-0 max-w-full">
                                                    <input
                                                        type="text"
                                                        className={`border rounded-lg px-4 py-2 w-full transition-all ${viettelSerialError ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'}`}
                                                        placeholder="Số serial"
                                                        value={viettelSerial}
                                                        onChange={e => {
                                                            setViettelSerial(e.target.value);
                                                            const val = e.target.value;
                                                            if (!/^\d{11}$|^\d{14}$/.test(val)) {
                                                                setViettelSerialError('Nội dung hợp lệ phải chứa chuỗi \\d{11}, \\d{14}');
                                                            } else {
                                                                setViettelSerialError('');
                                                            }
                                                        }}
                                                    />
                                                    {viettelSerialError && <span className="text-red-500 text-sm mt-1">{viettelSerialError}</span>}
                                                </div>
                                                <div className="flex flex-col grow min-w-0 max-w-full">
                                                    <input
                                                        type="text"
                                                        className={`border rounded-lg px-4 py-2 w-full transition-all ${viettelCodeError ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'}`}
                                                        placeholder="Mã thẻ"
                                                        value={viettelCode}
                                                        onChange={e => {
                                                            setViettelCode(e.target.value);
                                                            const val = e.target.value;
                                                            if (!/^\d{13}$|^\d{15}$/.test(val)) {
                                                                setViettelCodeError('Nội dung hợp lệ phải chứa chuỗi \\d{13}, \\d{15}');
                                                            } else {
                                                                setViettelCodeError('');
                                                            }
                                                        }}
                                                    />
                                                    {viettelCodeError && <span className="text-red-500 text-sm mt-1">{viettelCodeError}</span>}
                                                </div>
                                                <button
                                                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-xl transition-all shadow-sm min-w-[110px] w-full sm:w-auto"
                                                    type="button"
                                                    disabled={
                                                        !viettelValue ||
                                                        !!viettelSerialError ||
                                                        !!viettelCodeError ||
                                                        !viettelSerial ||
                                                        !viettelCode
                                                    }
                                                    onClick={() => setShowViettelConfirm(true)}
                                                >
                                                    Nạp Dcoin
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        !method.disabled && (
                                            <div className="mt-3 bg-gray-50 rounded-xl border-2 border-blue-500 p-6 animate-slideDown">
                                                {/* Instruction text */}
                                                <p className="text-sm text-gray-700 mb-4">
                                                    {method.id === 'paypal'
                                                        ? `Enter the amount you want to receive in VND. Reference rate: 1 USD = ${paypalUsdVndRate.toLocaleString('vi-VN')} VND. PayPal may charge approximately 4.4% + $0.30 per transaction, so the final payment amount may be higher than the converted amount.`
                                                        : 'Mở App ngân hàng trên điện thoại, chọn phần QR Pay và nhập số tiền bạn muốn nạp vào khung bên dưới.'}
                                                </p>
                                                <p className="text-sm text-gray-700 mb-4">
                                                    {method.id === 'paypal' ? `( 1 USD ≈ ${paypalUsdVndRate.toLocaleString('en-US')} coins )` : '( 1,000 VNĐ = 1,000 coin )'}
                                                </p>
                                                {/* Amount Input */}
                                                <div className="flex gap-3">
                                                    <div className="relative flex-1">
                                                        <input
                                                            type="text"
                                                            value={amount ? formatCurrency(amount) : ''}
                                                            onChange={handleAmountChange}
                                                            placeholder={method.id === 'paypal' ? 'Enter amount in VND' : 'Nhập số tiền'}
                                                            className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                                                        />
                                                        {amount && (
                                                            <button
                                                                onClick={() => setAmount('')}
                                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                                title={method.id === 'paypal' ? 'Clear' : 'Xóa'}
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                    {/* Submit Button */}
                                                    <button
                                                        onClick={handleTopUp}
                                                        disabled={!amount || parseFloat(amount) <= 0}
                                                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-8 rounded-lg transition-colors duration-200 whitespace-nowrap"
                                                    >
                                                        {method.id === 'paypal' ? 'Pay with PayPal' : 'Nạp Dcoin'}
                                                    </button>
                                                </div>
                                                {/* Quick Amount Buttons */}
                                                <div className="mt-4">
                                                    <p className="text-xs text-green-600 mb-1"><span className="font-bold">{method.id === 'paypal' ? 'OFFER:' : 'ƯU ĐÃI:'}</span> {method.id === 'paypal' ? 'Top up 300,000 VND or more and receive 200,000 bonus coins!' : 'Nạp từ 300.000đ trở lên tặng 200.000đ vào tài khoản website!'}</p>
                                                    <p className="text-sm text-gray-600 mb-3">{method.id === 'paypal' ? 'Quick select:' : 'Chọn nhanh:'}</p>
                                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                                        {quickAmounts.map((quick) => (
                                                            <button
                                                                key={quick.value}
                                                                onClick={() => handleQuickAmount(quick.value)}
                                                                className={`relative px-3 py-2 border rounded-lg text-sm font-medium transition-all
                                                                ${amount === quick.value.toString()
                                                                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                                        : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50'
                                                                    }
                                                                ${quick.featured ? 'pt-4 ring-2 ring-yellow-400' : ''}
                                                            `}
                                                            >
                                                                {quick.featured && (
                                                                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                                                        {method.id === 'paypal' ? 'RECOMMENDED' : 'ĐỀ XUẤT'}
                                                                    </span>
                                                                )}
                                                                {quick.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                {amount && (
                                                    <p className="mt-3 text-sm text-gray-600">
                                                        {method.id === 'paypal' ? 'Amount:' : 'Số tiền:'} <span className="font-semibold text-gray-900">
                                                            {formatCurrency(amount)} VND
                                                        </span>
                                                    </p>
                                                )}
                                                {method.id === 'paypal' && amount && (
                                                    <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                                                        <p>Estimated converted value: <strong>{(parseInt(amount, 10) / paypalUsdVndRate).toFixed(2)} USD</strong></p>
                                                        <p>Estimated PayPal fee: <strong>{((parseInt(amount, 10) / paypalUsdVndRate) * paypalFeeRate + paypalFixedFeeUsd).toFixed(2)} USD</strong></p>
                                                        <p>Estimated total payment: <strong>{((parseInt(amount, 10) / paypalUsdVndRate) + ((parseInt(amount, 10) / paypalUsdVndRate) * paypalFeeRate + paypalFixedFeeUsd)).toFixed(2)} USD</strong></p>
                                                        <p className="mt-1 text-xs text-blue-700">Exchange rates and fees are estimates. The final amount will be shown on PayPal.</p>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    )
                                )}
                            </div>
                        ))}
                    </div>
                    {/* Info Note */}
                    <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0">
                                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="flex-1">
                                <p className="text-sm text-blue-800">
                                    <strong className="font-semibold">Lưu ý:</strong> Vui lòng kiểm tra kỹ thông tin trước khi thực hiện giao dịch. Phí giao dịch sẽ được tính tự động dựa trên phương thức thanh toán bạn chọn.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Modal xác nhận Viettel card */}
                {showViettelConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fadeIn border border-gray-200 relative mx-2">
                            <h2 className="text-2xl font-bold mb-3 text-center">Kiểm tra thông tin thẻ nạp</h2>
                            <div className="mb-3 text-sm text-center">Vui lòng kiểm tra lại các thông tin bạn đã nhập:</div>
                            <table className="mb-3 border border-gray-200 rounded text-sm w-full">
                                <tbody>
                                    <tr><td className="p-2 font-semibold w-32">Mệnh giá</td><td className="p-2 text-right">{Number(viettelValue).toLocaleString()}đ</td></tr>
                                    <tr><td className="p-2 font-semibold">Số serial</td><td className="p-2 text-right">{viettelSerial}</td></tr>
                                    <tr><td className="p-2 font-semibold">Mã thẻ</td><td className="p-2 text-right">{viettelCode}</td></tr>
                                </tbody>
                            </table>
                            <div className="flex items-start gap-2 text-red-500 text-sm mb-3">
                                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" /></svg>
                                <span>
                                    Nếu sai mệnh giá, số serial hoặc mã thẻ, thẻ sẽ bị mất và không nhận được số dư.<br />
                                    Anbi sẽ không chịu trách nhiệm cho sai sót của quý khách.
                                </span>
                            </div>
                            <li>
                                <div>
                                    <h5>
                                        Lưu ý: Khi gửi thẻ , Bạn vui lòng chờ hệ thống xử lý trong vòng 5-10 phút để nhận được coin vào tài khoản.
                                    </h5>
                                </div>
                            </li>
                            <div className="mb-2 text-sm font-semibold">Vui lòng xác nhận rằng:</div>
                            <div className="mb-4 space-y-2">
                                <label className="flex items-center gap-2"><input type="checkbox" checked={confirmChecks.value} onChange={e => setConfirmChecks(c => ({ ...c, value: e.target.checked }))} />Mệnh giá thẻ là đúng</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={confirmChecks.serial} onChange={e => setConfirmChecks(c => ({ ...c, serial: e.target.checked }))} />Số serial là đúng</label>
                                <label className="flex items-center gap-2"><input type="checkbox" checked={confirmChecks.code} onChange={e => setConfirmChecks(c => ({ ...c, code: e.target.checked }))} />Mã thẻ là đúng</label>
                            </div>
                            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 mt-2">
                                <button
                                    className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition-colors"
                                    onClick={() => setShowViettelConfirm(false)}
                                >Hủy</button>
                                <button
                                    className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-300 text-white font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed shadow-md transition-all"
                                    disabled={!(confirmChecks.value && confirmChecks.serial && confirmChecks.code) || viettelSubmitCount >= 3 || viettelLoading}
                                    onClick={async () => {
                                        if (viettelSubmitCount >= 3) {
                                            setViettelSubmitError('Thẻ cào đã được gửi vào hệ thống, vui lòng không thao tác nhiều lần.');
                                            setShowViettelConfirm(false);
                                            return;
                                        }
                                        setViettelSubmitCount(count => count + 1);
                                        if (viettelSubmitCount + 1 >= 3) {
                                            setViettelSubmitError('Thẻ cào đã được gửi vào hệ thống, vui lòng không thao tác nhiều lần.');
                                        }
                                        setShowViettelConfirm(false);
                                        await handleViettelSubmit();
                                    }}
                                >{viettelLoading ? 'Đang gửi...' : 'Xác nhận'}</button>
                            </div>
                        </div>
                    </div>
                )}
                {/* Warning for too many Viettel card submissions or error */}
                {viettelSubmitError && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fadeIn border border-gray-200 relative mx-2 text-center">
                            <h2 className="text-xl font-bold mb-3 text-red-600">Cảnh báo</h2>
                            <div className="mb-4 text-red-500 text-base">{viettelSubmitError}</div>
                            <button
                                className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                                onClick={() => setViettelSubmitError('')}
                            >Đóng</button>
                        </div>
                    </div>
                )}
                {/* Success message */}
                {viettelSuccess && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fadeIn border border-green-200 relative mx-2 text-center">
                            <h2 className="text-xl font-bold mb-3 text-green-600">Thành công</h2>
                            <div className="mb-4 text-green-600 text-base">{viettelSuccess}</div>
                            <button
                                className="px-4 py-2 rounded bg-green-600 hover:bg-green-700 text-white font-semibold transition-colors"
                                onClick={() => setViettelSuccess('')}
                            >Đóng</button>
                        </div>
                    </div>
                )}
                {/* QR modal removed: we redirect directly to payment link */}
                <Footer />
            </div>
        </>
    );
}

export default TopUpPage;