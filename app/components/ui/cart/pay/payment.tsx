'use client';
import { useState } from 'react';
import Image from 'next/image';

const paymentMethods = [
    {
        id: 'cod',
        name: 'Thanh toán khi nhận hàng',
        icon: 'https://cdn-icons-png.flaticon.com/512/1048/1048953.png',
        description: '',
    },
    {
        id: 'qr',
        name: 'Chuyển khoản ngân hàng qua mã QR',
        icon: 'https://cdn-icons-png.flaticon.com/512/833/833472.png',
        description: '',
    },
    {
        id: 'vnpay',
        name: 'VNPAY',
        icon: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-VNPAY-Transparent.png',
        description: '',
    },
    {
        id: 'momo',
        name: 'MoMo',
        icon: 'https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png',
        description: '',
    },
];

interface PaymentMethodProps {
    onSelect?: (methodId: string) => void;
    onClose?: () => void;
    selectedMethodId?: string;
}

function PaymentMethod({ onSelect, onClose, selectedMethodId }: PaymentMethodProps) {
    const [selected, setSelected] = useState(selectedMethodId || paymentMethods[0].id);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
            <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6 relative animate-fadeIn">
                {/* Close button */}
                <button
                    className="absolute top-3 right-3 text-gray-400 hover:text-red-500 text-2xl font-bold focus:outline-none"
                    onClick={onClose}
                    aria-label="Đóng"
                >×</button>
                <div className="font-bold text-lg mb-2">Chọn phương thức thanh toán</div>
                <div className="text-xs text-gray-500 mb-3">KHẢ DỤNG</div>
                <div className="space-y-3 mb-6 max-h-72 overflow-y-auto pr-1">
                    {paymentMethods.map(m => (
                        <label
                            key={m.id}
                            className={`flex items-center border rounded-lg p-4 cursor-pointer transition relative ${selected === m.id ? 'border-red-500 bg-red-50' : 'border-gray-200 bg-white'}`}
                            style={{ minHeight: 60 }}
                        >
                            <Image src={m.icon} alt={m.name} width={40} height={40} className="w-10 h-10 mr-4 rounded bg-gray-100 object-contain" />
                            <div className="flex-1">
                                <div className={`font-bold ${selected === m.id ? 'text-red-600' : 'text-gray-800'}`}>{m.name}</div>
                                {m.description && <div className="text-xs text-gray-500">{m.description}</div>}
                            </div>
                            <input
                                type="radio"
                                name="payment-method"
                                className="ml-4 accent-red-500 w-5 h-5"
                                checked={selected === m.id}
                                onChange={() => setSelected(m.id)}
                            />
                            {selected === m.id && (
                                <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <circle cx="6" cy="6" r="6" fill="white" />
                                        <circle cx="6" cy="6" r="3" fill="#ef4444" />
                                    </svg>
                                </span>
                            )}
                        </label>
                    ))}
                </div>
                <button
                    className={`w-full py-2 rounded-lg font-bold text-white text-base transition ${selected ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-300 cursor-not-allowed'}`}
                    disabled={!selected}
                    onClick={() => {
                        if (selected && onSelect) onSelect(selected);
                    }}
                >Xác nhận</button>
            </div>
        </div>
    );
}

export default PaymentMethod;