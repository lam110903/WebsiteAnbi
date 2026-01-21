'use client'
import { useState, useEffect } from 'react';
import Image from 'next/image';

interface PublicVoucher {
    id: string;
    code: string;
    title: string;
    content: string;
    expiry: string;
    icon?: string;
    endTime?: string;
    isActive?: boolean;
}

interface VoucherProps {
    onSelect?: (voucher: { id: string; code: string; title: string }) => void;
    onClose?: () => void;
    selectedVoucherId?: string;
}

function Voucher({ onSelect, onClose, selectedVoucherId }: VoucherProps) {
    const [selected, setSelected] = useState(selectedVoucherId || '');
    const [vouchers, setVouchers] = useState<PublicVoucher[]>([]);

    useEffect(() => {
        fetch('/api/vouchers')
            .then(res => res.json())
            .then((data: { data: unknown[] }) => {
                if (Array.isArray(data.data)) {
                    const arr = data.data as Record<string, unknown>[];
                    setVouchers(arr.filter(v => v.isPublic !== false).map(v => ({
                        id: (v._id as string) || (v.id as string),
                        code: v.code as string,
                        title: v.title as string,
                        content: v.content as string,
                        expiry: typeof v.endDate === 'string' ? (v.endDate as string).split('-').reverse().join('/') : '',
                        icon: (v.icon as string) || 'https://cdn-icons-png.flaticon.com/512/709/709790.png',
                        endTime: v.endTime as string || '',
                        isActive: v.isActive !== false,
                    })));
                } else {
                    setVouchers([]);
                }
            });
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
            <div className="bg-white rounded-xl shadow-lg max-w-lg w-full p-6 relative animate-fadeIn">
                {/* Close button */}
                <button
                    className="absolute top-3 right-3 text-gray-400 hover:text-red-500 text-2xl font-bold focus:outline-none"
                    onClick={onClose}
                    aria-label="Đóng"
                >×</button>
                <div className="font-bold text-lg mb-2">Chọn mã giảm giá</div>
                <div className="text-sm text-gray-600 mb-4">MÃ GIẢM GIÁ CÔNG KHAI<br /><span className="text-xs">Danh sách mã giảm giá công khai đang áp dụng.</span></div>
                <div className="space-y-3 mb-6">
                    {vouchers.length === 0 && <div className="text-center text-gray-400">Không có voucher công khai nào.</div>}
                    {vouchers.map(v => (
                        <label
                            key={v.id}
                            className={`flex items-center border rounded-lg p-4 cursor-pointer transition ${selected === v.id ? 'border-orange-500 bg-blue-50' : 'border-gray-200 bg-white'} ${v.isActive === false ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                            <Image src={v.icon!} alt="icon" width={40} height={40} className="w-10 h-10 mr-4 rounded bg-gray-100 object-contain" />
                            <div className="flex-1">
                                <div className="font-bold text-gray-800">{v.title}</div>
                                <div className="text-sm text-gray-700">{v.content}</div>
                                <div className="text-xs text-gray-400 mt-1">
                                    HSD: {v.expiry}{v.endTime ? ` ${v.endTime}` : ''}
                                    {v.isActive === false && <span className="ml-2 text-red-500 font-bold">(Đã ngưng)</span>}
                                </div>
                            </div>
                            <input
                                type="radio"
                                name="voucher"
                                className="ml-4 accent-orange-500 w-5 h-5"
                                checked={selected === v.id}
                                onChange={() => v.isActive !== false && setSelected(v.id)}
                                disabled={v.isActive === false}
                            />
                        </label>
                    ))}
                </div>
                {/* Hiển thị chi tiết voucher đã chọn */}
                {selected && (() => {
                    const v = vouchers.find(v => v.id === selected);
                    if (!v) return null;
                    return (
                        <div className="mb-4 p-4 rounded-xl border border-orange-200 bg-orange-50 animate-fadeIn">
                            <div className="flex items-center gap-3 mb-2">
                                <Image src={v.icon!} alt="icon" width={32} height={32} className="w-8 h-8 rounded bg-gray-100 object-contain" />
                                <span className="font-bold text-orange-700 text-base">{v.title}</span>
                            </div>
                            <div className="text-xs text-gray-500 mb-1">Mã Voucher: <span className="font-mono text-indigo-700 font-bold">{v.code}</span></div>
                            <div className="text-sm text-gray-700 mb-1">{v.content}</div>
                            <div className="text-xs text-gray-500">HSD: {v.expiry}{v.endTime ? ` ${v.endTime}` : ''}</div>
                        </div>
                    );
                })()}
                <button
                    className={`w-full py-2 rounded-lg font-bold text-white text-base transition ${selected ? 'bg-orange-600 hover:bg-orange-700' : 'bg-gray-300 cursor-not-allowed'}`}
                    disabled={!selected}
                    onClick={() => {
                        if (selected && onSelect) {
                            const v = vouchers.find(v => v.id === selected);
                            if (v) onSelect({ id: v.id, code: v.code, title: v.title });
                        }
                    }}
                >Xác nhận</button>
            </div>
        </div>
    );
}

export default Voucher;