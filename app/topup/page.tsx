"use client";
import React, { useState } from 'react';
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import { CreditCard, QrCode, Smartphone, Wallet, Ticket } from 'lucide-react';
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
    const { user } = useFirebaseAuth();
    const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
    const [amount, setAmount] = useState<string>('');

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

    const paymentMethods: PaymentMethod[] = [
        {
            id: 'bank-qr',
            name: 'Nạp tự động bằng quét QR - Chuyển khoản ngân hàng',
            description: 'Quét mã QR chuyển khoản online. Phí 0%',
            icon: <img src="/images/bank.png" alt="Bank QR" className="w-12 h-12" />,
            iconBg: 'bg-blue-100',
            fee: 'Phí 0%'
        },
        {
            id: 'MoMo',
            name: 'Nạp tự động qua MoMo',
            description: 'Thanh toán nhanh qua ví MoMo, phí giao dịch 2%',
            icon: <img src="/images/momo.png" alt="MoMo" className="w-6 h-6" />,
            iconBg: 'bg-pink-100',
            fee: 'Phí 2%'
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
            const res = await fetch('/api/topup/payos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount: parseInt(amount, 10), userId: user.uid, orderCode }),
            });
            const data = await res.json();
            if (data.payUrl) {
                window.location.href = data.payUrl;
            } else {
                alert(data.error || 'Không tạo được link thanh toán!');
            }
        } catch (err) {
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
                </div>

                {/* Payment Methods */}
                <div className="space-y-3">
                    {paymentMethods.map((method) => (
                        <div key={method.id}>
                            {/* Payment Method Button */}
                            <button
                                onClick={() => handleSelectMethod(selectedMethod === method.id ? '' : method.id)}
                                className={`w-full bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 p-4 text-left ${selectedMethod === method.id
                                    ? 'ring-2 ring-blue-500 border-transparent'
                                    : 'border border-gray-200 hover:border-blue-300'
                                    }`}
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
                                    </div>

                                    {/* Radio indicator */}
                                    <div className="flex-shrink-0">
                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedMethod === method.id
                                            ? 'border-blue-500 bg-blue-500'
                                            : 'border-gray-300'
                                            }`}>
                                            {selectedMethod === method.id && (
                                                <div className="w-2 h-2 bg-white rounded-full"></div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>

                            {/* Amount Input Form - Show below selected method */}
                            {selectedMethod === method.id && (
                                <div className="mt-3 bg-gray-50 rounded-xl border-2 border-blue-500 p-6 animate-slideDown">
                                    {/* Instruction text */}
                                    <p className="text-sm text-gray-700 mb-4">
                                        Mở App ngân hàng trên điện thoại, chọn phần QR Pay và nhập số tiền bạn muốn nạp vào khung bên dưới.
                                    </p>
                                    <p className="text-sm text-gray-700 mb-4">

                                        ( 1,000 VNĐ = 1 Đ )

                                    </p>

                                    {/* Amount Input */}
                                    <div className="flex gap-3">
                                        <div className="relative flex-1">
                                            <input
                                                type="text"
                                                value={amount ? formatCurrency(amount) : ''}
                                                onChange={handleAmountChange}
                                                placeholder="Nhập số tiền"
                                                className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
                                            />
                                            {amount && (
                                                <button
                                                    onClick={() => setAmount('')}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                    title="Xóa"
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
                                            Nạp Dcoin
                                        </button>
                                    </div>

                                    {/* Quick Amount Buttons */}
                                    <div className="mt-4">
                                        <p className="text-sm text-gray-600 mb-3">Chọn nhanh:</p>
                                        <div className="grid grid-cols-4 gap-2">
                                            {quickAmounts.map((quick) => (
                                                <button
                                                    key={quick.value}
                                                    onClick={() => handleQuickAmount(quick.value)}
                                                    className={`relative px-3 py-2 border rounded-lg text-sm font-medium transition-all
                                                        ${amount === quick.value.toString()
                                                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                            : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 hover:bg-blue-50'
                                                        }
                                                        ${quick.featured ? 'ring-2 ring-yellow-400' : ''}
                                                    `}
                                                >
                                                    {quick.featured && (
                                                        <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                                            ĐỀ XUẤT
                                                        </span>
                                                    )}
                                                    {quick.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {amount && (
                                        <p className="mt-3 text-sm text-gray-600">
                                            Số tiền: <span className="font-semibold text-gray-900">
                                                {formatCurrency(amount)} VND
                                            </span>
                                        </p>
                                    )}
                                </div>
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

            <Footer />
        </div>
    );
}

export default TopUpPage;