"use client";
import React, { useState } from "react";
import {
    Ticket, PlusCircle, Trash2, Edit3, Eye, X
} from "lucide-react";

// Types
interface Voucher {
    id: string;
    code: string;
    title: string;
    content: string;
    discount: number;
    discountType?: 'percent' | 'amount'; // loại giảm giá
    discountValue?: number; // giá trị giảm
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    orderTypes: string[];
    selectedProducts: string[];
    isActive: boolean;
    maxAccounts?: number; // giới hạn số tài khoản sử dụng
    usedAccounts?: string[]; // danh sách tài khoản đã dùng voucher
    isPublic?: boolean; // true: công khai, false: chỉ admin biết
    allOrders?: boolean; // true: áp dụng cho tất cả đơn hàng
    minOrderValue?: number; // tổng đơn tối thiểu để áp dụng (chỉ khi allOrders)
}

const orderTypesList = [
    { label: "Tất cả đơn", value: "all" },
    { label: "COD", value: "cod" },
    { label: "Chuyển khoản", value: "bank_transfer" },
];


interface Product {
    _id: string;
    name: string;
    category?: string;
}

import { useEffect } from "react";


function VoucherManagement() {
    // States
    const [vouchers, setVouchers] = useState<Voucher[]>([]);
    // Load vouchers từ backend
    useEffect(() => {
        fetch('/api/vouchers')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setVouchers(data as Voucher[]);
                else if (Array.isArray(data.data)) setVouchers(data.data.map((v: unknown) => {
                    if (typeof v === 'object' && v !== null && '_id' in v) {
                        const { _id, ...rest } = v as { _id: string } & Record<string, unknown>;
                        return { ...rest, id: _id } as Voucher;
                    }
                    return v as Voucher;
                }));
                else setVouchers([]);
            })
            .catch(() => setVouchers([]));
    }, []);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
    const [viewingVoucher, setViewingVoucher] = useState<Voucher | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    // State tìm kiếm sản phẩm trong modal
    const [productSearch, setProductSearch] = useState("");
    const filteredProducts = products.filter((p: Product) => p.name.toLowerCase().includes(productSearch.toLowerCase()));

    // Lấy danh sách sản phẩm từ API khi mở modal
    useEffect(() => {
        if (!isModalOpen) return;
        fetch("/api/admin/products")
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setProducts(data);
                else if (Array.isArray(data.data)) setProducts(data.data);
                else setProducts([]);
            })
            .catch(() => setProducts([]));
    }, [isModalOpen]);

    // Form States
    const [formData, setFormData] = useState<Partial<Voucher>>({
        code: "",
        title: "",
        content: "",
        discount: 0,
        discountType: "percent", // mặc định là phần trăm
        discountValue: 0,
        startDate: "",
        startTime: "",
        endDate: "",
        endTime: "",
        orderTypes: [],
        selectedProducts: [],
        isActive: true,
        maxAccounts: undefined,
        isPublic: true,
        allOrders: false,
        minOrderValue: undefined
    });


    // Mở modal để tạo mới hoặc sửa
    const openModal = (voucher: Voucher | null = null) => {
        if (voucher) {
            setEditingVoucher(voucher);
            setFormData({
                ...voucher,
                isPublic: voucher.isPublic ?? true,
                allOrders: voucher.allOrders ?? false,
                minOrderValue: voucher.minOrderValue ?? undefined
            });
        } else {
            setEditingVoucher(null);
            setFormData({
                code: "",
                title: "",
                content: "",
                discount: 0,
                startDate: "",
                startTime: "",
                endDate: "",
                endTime: "",
                orderTypes: [],
                selectedProducts: [],
                isActive: true,
                maxAccounts: undefined,
                isPublic: true,
                allOrders: false,
                minOrderValue: undefined
            });
        }
        setIsModalOpen(true);
    };

    // Hàm sử dụng voucher: cập nhật usedAccounts lên backend và reload lại danh sách
    const handleUseVoucher = async (voucherId: string, account: string) => {
        const voucher = vouchers.find(v => v.id === voucherId);
        if (!voucher) return;
        const used = voucher.usedAccounts || [];
        // Kiểm tra trạng thái hoạt động
        if (!voucher.isActive) {
            alert('Voucher này đã bị ngưng hoạt động!');
            return;
        }
        // Kiểm tra thời hạn
        const now = new Date();
        const start = new Date(`${voucher.startDate}T${voucher.startTime}`);
        const end = new Date(`${voucher.endDate}T${voucher.endTime}`);
        if (now < start) {
            alert('Voucher này chưa đến thời gian sử dụng!');
            return;
        }
        if (now > end) {
            alert('Voucher này đã hết hạn!');
            return;
        }
        // Nếu đã đủ số lượng tài khoản thì không cho thêm nữa
        if (typeof voucher.maxAccounts === 'number' && used.length >= voucher.maxAccounts) {
            alert('Voucher này đã đạt giới hạn số tài khoản sử dụng!');
            return;
        }
        // Nếu tài khoản đã dùng thì không thêm lại
        if (used.includes(account)) {
            alert('Tài khoản này đã sử dụng voucher này!');
            return;
        }
        // Gọi API cập nhật usedAccounts
        const res = await fetch('/api/vouchers', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: voucherId,
                usedAccounts: [...used, account]
            })
        });
        const data = await res.json();
        if (data.success) {
            // Reload lại danh sách voucher từ backend để luôn đồng bộ
            fetch('/api/vouchers')
                .then(res => res.json())
                .then(data => {
                    if (Array.isArray(data)) setVouchers(data as Voucher[]);
                    else if (Array.isArray(data.data)) setVouchers(data.data.map((v: unknown) => {
                        if (typeof v === 'object' && v !== null && '_id' in v) {
                            const { _id, ...rest } = v as { _id: string } & Record<string, unknown>;
                            return { ...rest, id: _id } as Voucher;
                        }
                        return v as Voucher;
                    }));
                    else setVouchers([]);
                });
        } else {
            alert('Cập nhật lượt dùng voucher thất bại: ' + (data.error || 'Lỗi không xác định'));
        }
    };

    // Xử lý Lưu (Thêm/Sửa)
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.content) {
            alert('Vui lòng nhập đầy đủ Tiêu đề và Nội dung voucher!');
            return;
        }
        if (!formData.discountType || typeof formData.discountValue !== 'number' || isNaN(formData.discountValue)) {
            alert('Vui lòng chọn loại giảm giá và nhập mức giảm hợp lệ!');
            return;
        }
        if (!editingVoucher) {
            // Tạo mới
            const res = await fetch('/api/vouchers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    title: formData.title,
                    content: formData.content,
                    discountType: formData.discountType,
                    discountValue: formData.discountValue
                })
            });
            const data = await res.json();
            if (data.success) {
                fetch('/api/vouchers')
                    .then(res => res.json())
                    .then(data => {
                        if (Array.isArray(data)) setVouchers(data as Voucher[]);
                        else if (Array.isArray(data.data)) setVouchers(data.data.map((v: unknown) => {
                            if (typeof v === 'object' && v !== null && '_id' in v) {
                                const { _id, ...rest } = v as { _id: string } & Record<string, unknown>;
                                return { ...rest, id: _id } as Voucher;
                            }
                            return v as Voucher;
                        }));
                        else setVouchers([]);
                    });
            } else {
                alert('Tạo voucher thất bại: ' + (data.error || 'Lỗi không xác định'));
            }
        } else {
            // Sửa voucher
            const res = await fetch('/api/vouchers', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: editingVoucher.id,
                    ...formData,
                    title: formData.title,
                    content: formData.content,
                    discountType: formData.discountType,
                    discountValue: formData.discountValue
                })
            });
            const data = await res.json();
            if (data.success) {
                fetch('/api/vouchers')
                    .then(res => res.json())
                    .then(data => {
                        if (Array.isArray(data)) setVouchers(data as Voucher[]);
                        else if (Array.isArray(data.data)) setVouchers(data.data.map((v: unknown) => {
                            if (typeof v === 'object' && v !== null && '_id' in v) {
                                const { _id, ...rest } = v as { _id: string } & Record<string, unknown>;
                                return { ...rest, id: _id } as Voucher;
                            }
                            return v as Voucher;
                        }));
                        else setVouchers([]);
                    });
            } else {
                alert('Cập nhật voucher thất bại: ' + (data.error || 'Lỗi không xác định'));
            }
        }
        setIsModalOpen(false);
    };

    // Xử lý Xóa
    const handleDelete = async (id: string) => {
        if (confirm("Bạn có chắc chắn muốn xóa voucher này?")) {
            const res = await fetch('/api/vouchers', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (data.success) {
                setVouchers(prev => prev.filter(v => v.id !== id));
            } else {
                alert('Xóa voucher thất bại: ' + (data.error || 'Lỗi không xác định'));
            }
        }
    };

    // Kiểm tra trạng thái Voucher
    const getStatus = (v: Voucher) => {
        const now = new Date();
        const start = new Date(`${v.startDate}T${v.startTime}`);
        const end = new Date(`${v.endDate}T${v.endTime}`);
        if (now < start) return { label: "Sắp diễn ra", color: "bg-blue-100 text-blue-600" };
        if (now > end) return { label: "Hết hạn", color: "bg-slate-100 text-slate-600" };
        return { label: "Đang chạy", color: "bg-green-100 text-green-600" };
    };

    // Đổi trạng thái hoạt động/ngưng hoạt động (gọi API)
    const toggleActive = async (id: string) => {
        const voucher = vouchers.find(v => v.id === id);
        if (!voucher) return;
        const newActive = !voucher.isActive;
        // Gọi API cập nhật trạng thái
        const res = await fetch('/api/vouchers', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id,
                isActive: newActive
            })
        });
        const data = await res.json();
        if (data.success) {
            // Reload lại danh sách
            fetch('/api/vouchers')
                .then(res => res.json())
                .then(data => {
                    if (Array.isArray(data)) setVouchers(data as Voucher[]);
                    else if (Array.isArray(data.data)) setVouchers(data.data.map((v: unknown) => {
                        if (typeof v === 'object' && v !== null && '_id' in v) {
                            const { _id, ...rest } = v as { _id: string } & Record<string, unknown>;
                            return { ...rest, id: _id } as Voucher;
                        }
                        return v as Voucher;
                    }));
                    else setVouchers([]);
                });
        } else {
            alert('Cập nhật trạng thái voucher thất bại: ' + (data.error || 'Lỗi không xác định'));
        }
    }

    // Mock: tài khoản đã dùng voucher (demo, thực tế lấy từ backend)
    const getUsedAccounts = (voucher: Voucher) => {
        // Nếu có usedAccounts thì trả về, nếu không thì trả về mảng giả lập
        return voucher.usedAccounts || [];
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
                            <Ticket className="text-indigo-600" size={32} />
                            Quản lý Voucher
                        </h1>
                        <p className="text-slate-500 font-medium">Danh sách và cấu hình các chương trình khuyến mãi</p>
                    </div>
                    <button
                        onClick={() => openModal()}
                        className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-indigo-100 active:scale-95"
                    >
                        <PlusCircle size={20} /> Tạo Voucher Mới
                    </button>
                </div>

                {/* Voucher List Table */}
                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Mã Voucher</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Mức giảm</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Số tài khoản đã dùng</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Số lượt dùng</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Thời hạn</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Trạng thái</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider">Hoạt động</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider whitespace-nowrap">Tiêu đề</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider whitespace-nowrap">Nội dung</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider whitespace-nowrap">Tổng đơn tối thiểu</th>
                                    <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase">Công khai</th>
                                    <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase">Loại đơn áp dụng</th>
                                    <th className="px-6 py-4 text-xs font-black uppercase text-slate-400 tracking-wider text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {vouchers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400">Chưa có voucher nào được tạo.</td>
                                    </tr>
                                ) : (
                                    vouchers.map((v) => (
                                        <tr key={v.id} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-6 py-4 font-mono font-bold text-indigo-600 whitespace-nowrap">{v.code}</td>
                                            <td className="px-6 py-4 text-slate-700 font-semibold max-w-[120px] truncate whitespace-nowrap">
                                                {v.discountType === 'percent'
                                                    ? `${v.discountValue}%`
                                                    : v.discountType === 'amount'
                                                        ? `${v.discountValue?.toLocaleString('vi-VN')} VNĐ`
                                                        : ''}
                                            </td>
                                            <td className="px-6 py-4 text-center font-bold text-indigo-600 whitespace-nowrap">
                                                {getUsedAccounts(v).length}
                                                {typeof v.maxAccounts === 'number' && (
                                                    <span className="text-xs text-slate-400"> / {v.maxAccounts}</span>
                                                )}
                                                <button
                                                    className="ml-2 px-2 py-1 text-xs bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200"
                                                    onClick={() => {
                                                        const acc = prompt('Nhập email tài khoản muốn dùng voucher này:');
                                                        if (acc) handleUseVoucher(v.id, acc);
                                                    }}
                                                >Dùng thử</button>
                                            </td>
                                            <td className="px-6 py-4 text-center font-bold text-indigo-700 whitespace-nowrap">
                                                {/* Số lượt dùng = số phần tử trong usedAccounts */}
                                                {Array.isArray(v.usedAccounts) ? v.usedAccounts.length : 0}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                                                {v.startDate} <br /> <span className="text-xs opacity-60">đến {v.endDate}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${getStatus(v).color}`}>
                                                    {getStatus(v).label}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${v.isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                    {v.isActive ? 'Đang hoạt động' : 'Ngưng hoạt động'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-800 max-w-[160px] truncate whitespace-nowrap">{v.title}</td>
                                            <td className="px-6 py-4 text-slate-600 text-xs max-w-[200px] truncate whitespace-nowrap">{v.content}</td>
                                            <td className="px-6 py-4 text-indigo-700 font-bold text-xs whitespace-nowrap">{v.minOrderValue ? v.minOrderValue.toLocaleString('vi-VN') + ' VNĐ' : 'Không giới hạn'}</td>
                                            <td className="px-6 py-4 text-slate-800 whitespace-nowrap">{v.isPublic ? 'Công khai' : 'Ẩn'}</td>
                                            <td className="px-6 py-4 text-slate-800 whitespace-nowrap">{Array.isArray(v.orderTypes) && v.orderTypes.length > 0 ? v.orderTypes.join(', ') : 'Tất cả'}</td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => setViewingVoucher(v)} className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-indigo-600 border border-transparent hover:border-slate-100 shadow-sm transition-all"><Eye size={18} /></button>
                                                    <button onClick={() => openModal(v)} className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-amber-600 border border-transparent hover:border-slate-100 shadow-sm transition-all"><Edit3 size={18} /></button>
                                                    <button onClick={() => handleDelete(v.id)} className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-red-600 border border-transparent hover:border-slate-100 shadow-sm transition-all"><Trash2 size={18} /></button>
                                                    <button onClick={() => toggleActive(v.id)} className={`p-2 rounded-lg border border-transparent shadow-sm transition-all ${v.isActive ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-green-100 text-green-600 hover:bg-green-200'}`}>{v.isActive ? 'Ngưng' : 'Kích hoạt'}</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* MODAL THÊM / SỬA */}
                {isModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-xl font-black text-slate-800">{editingVoucher ? "Cập nhật Voucher" : "Tạo Voucher Mới"}</h2>
                                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
                            </div>
                            <form onSubmit={handleSave} className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                {/* Form y hệt như phần trước nhưng dùng formData state */}
                                <div className="grid grid-cols-2 gap-6 mb-6">
                                    {/* Công khai/Private */}
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Công khai voucher</label>
                                        <div className="flex gap-4">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    className="accent-green-600"
                                                    checked={formData.isPublic === true}
                                                    onChange={() => setFormData({ ...formData, isPublic: true })}
                                                />
                                                <span className="text-green-700 font-bold">Công khai cho tất cả user</span>
                                            </label>
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    className="accent-red-600"
                                                    checked={formData.isPublic === false}
                                                    onChange={() => setFormData({ ...formData, isPublic: false })}
                                                />
                                                <span className="text-red-700 font-bold">Chỉ admin biết (private)</span>
                                            </label>
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Giới hạn số tài khoản sử dụng</label>
                                        <input
                                            type="number"
                                            min={1}
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500"
                                            value={formData.maxAccounts ?? ''}
                                            onChange={e => setFormData({ ...formData, maxAccounts: e.target.value ? Number(e.target.value) : undefined })}
                                            placeholder="Không giới hạn nếu để trống"
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Tổng giá trị đơn hàng tối thiểu để áp dụng (VNĐ)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500"
                                            value={formData.minOrderValue ?? ''}
                                            onChange={e => setFormData({ ...formData, minOrderValue: e.target.value ? Number(e.target.value) : undefined })}
                                            placeholder="Nhập số tiền tối thiểu..."
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Loại đơn áp dụng</label>
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {orderTypesList.map(o => (
                                                <label key={o.value} className={`px-3 py-2 rounded-xl border cursor-pointer ${formData.orderTypes?.includes(o.value) ? 'bg-indigo-100 border-indigo-400 text-indigo-700 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                                    <input
                                                        type="checkbox"
                                                        className="mr-2 accent-indigo-600"
                                                        checked={formData.orderTypes?.includes(o.value) || false}
                                                        onChange={e => {
                                                            const selected = formData.orderTypes || [];
                                                            if (e.target.checked) {
                                                                setFormData({ ...formData, orderTypes: [...selected, o.value], allOrders: false });
                                                            } else {
                                                                setFormData({ ...formData, orderTypes: selected.filter(v => v !== o.value) });
                                                            }
                                                        }}
                                                    />
                                                    {o.label}
                                                </label>
                                            ))}
                                        </div>

                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Trạng thái hoạt động</label>
                                        <div className="flex gap-4">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    className="accent-green-600"
                                                    checked={formData.isActive === true}
                                                    onChange={() => setFormData({ ...formData, isActive: true })}
                                                />
                                                <span className="text-green-700 font-bold">Đang hoạt động</span>
                                            </label>
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    className="accent-red-600"
                                                    checked={formData.isActive === false}
                                                    onChange={() => setFormData({ ...formData, isActive: false })}
                                                />
                                                <span className="text-red-700 font-bold">Ngưng hoạt động</span>
                                            </label>
                                        </div>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Mã Voucher</label>
                                        <input
                                            type="text"
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 uppercase font-mono"
                                            value={formData.code}
                                            onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                            required
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Loại giảm giá</label>
                                        <select
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500"
                                            value={formData.discountType}
                                            onChange={e => setFormData({ ...formData, discountType: e.target.value as 'percent' | 'amount' })}
                                            required
                                        >
                                            <option value="percent">Giảm theo %</option>
                                            <option value="amount">Giảm số tiền</option>
                                        </select>
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Mức giảm ({formData.discountType === 'amount' ? 'VNĐ' : '%'})</label>
                                        <input
                                            type="number"
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500"
                                            value={formData.discountValue ?? ''}
                                            onChange={e => setFormData({ ...formData, discountValue: Number(e.target.value) })}
                                            required
                                            min={0}
                                        />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Ngày bắt đầu</label>
                                        <input type="date" className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm mb-2" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} />
                                        <input type="time" className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm" value={formData.startTime} onChange={e => setFormData({ ...formData, startTime: e.target.value })} />
                                    </div>
                                    <div className="col-span-1">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Ngày kết thúc</label>
                                        <input type="date" className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm mb-2" value={formData.endDate} onChange={e => setFormData({ ...formData, endDate: e.target.value })} />
                                        <input type="time" className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-sm" value={formData.endTime} onChange={e => setFormData({ ...formData, endTime: e.target.value })} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-6 mb-6">
                                    {/* Tiêu đề voucher */}
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Tiêu đề voucher</label>
                                        <input
                                            type="text"
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500"
                                            value={formData.title || ''}
                                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                                            placeholder="Nhập tiêu đề ngắn gọn cho voucher"
                                            required
                                        />
                                    </div>
                                    {/* Nội dung mô tả voucher */}
                                    <div className="col-span-2">
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Nội dung mô tả</label>
                                        <textarea
                                            className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 min-h-[60px]"
                                            value={formData.content || ''}
                                            onChange={e => setFormData({ ...formData, content: e.target.value })}
                                            placeholder="Nhập mô tả chi tiết về voucher, điều kiện, v.v."
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">
                                        {editingVoucher ? "Lưu thay đổi" : "Khởi tạo Voucher"}
                                    </button>
                                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-8 bg-slate-100 text-slate-500 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all">Hủy</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL XEM CHI TIẾT */}
                {viewingVoucher && (
                    <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all animate-in fade-in duration-200">
                        <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">

                            {/* Header với Gradient nhẹ */}
                            <div className="bg-gradient-to-r from-indigo-50 to-white px-8 pt-8 pb-4 flex flex-col items-center">
                                <div className="w-16 h-16 bg-white text-indigo-600 rounded-2xl shadow-sm flex items-center justify-center mb-4 border border-indigo-100">
                                    <Ticket size={32} />
                                </div>
                                <h3 className="text-2xl font-black text-slate-800">Chi tiết Voucher</h3>
                                <p className="text-slate-400 text-sm font-medium">Mã ID: {viewingVoucher.id}</p>
                            </div>

                            {/* Nội dung có thể cuộn nếu quá dài */}
                            <div className="flex-1 overflow-y-auto px-8 py-4 custom-scrollbar">
                                <div className="space-y-6">

                                    {/* Section: Thông tin chính */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-indigo-50/50 p-4 rounded-3xl border border-indigo-100/50">
                                            <p className="text-xs text-indigo-400 font-bold uppercase mb-1">Mã Code</p>
                                            <p className="text-xl font-black text-indigo-700 tracking-wider">{viewingVoucher.code}</p>
                                        </div>
                                        <div className="bg-emerald-50/50 p-4 rounded-3xl border border-emerald-100/50">
                                            <p className="text-xs text-emerald-400 font-bold uppercase mb-1">Mức giảm</p>
                                            <p className="text-xl font-black text-emerald-700">{viewingVoucher.discount}%</p>
                                        </div>
                                    </div>

                                    {/* Section: Điều kiện thời gian */}
                                    <div className="bg-slate-50 p-5 rounded-[2rem] space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-slate-500 text-sm font-semibold">Bắt đầu:</span>
                                            <span className="text-slate-800 font-bold text-sm">{viewingVoucher.startDate} - {viewingVoucher.startTime}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-slate-500 text-sm font-semibold">Kết thúc:</span>
                                            <span className="text-slate-800 font-bold text-sm text-red-500">{viewingVoucher.endDate} - {viewingVoucher.endTime}</span>
                                        </div>
                                        <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                                            <span className="text-slate-500 text-sm font-semibold">Trạng thái:</span>
                                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${viewingVoucher.isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                {viewingVoucher.isActive ? 'Đang chạy' : 'Ngừng'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Section: Phạm vi áp dụng */}
                                    <div className="space-y-4">
                                        <div>
                                            <h4 className="text-xs font-bold text-slate-400 uppercase ml-2 mb-2">Sản phẩm & Đơn hàng</h4>
                                            <div className="bg-white border border-slate-100 rounded-[1.5rem] p-4 shadow-sm space-y-3">
                                                <div className="text-sm">
                                                    <span className="text-slate-400 font-medium">Sản phẩm: </span>
                                                    <span className="text-slate-700 font-bold">
                                                        {(!viewingVoucher.selectedProducts || viewingVoucher.selectedProducts.length === 0)
                                                            ? 'Tất cả sản phẩm'
                                                            : viewingVoucher.selectedProducts.map((pid) => products.find(p => p._id === pid)?.name || pid).join(', ')}
                                                    </span>
                                                </div>
                                                <div className="text-sm">
                                                    <span className="text-slate-400 font-medium">Loại đơn: </span>
                                                    <span className="text-slate-700 font-bold">
                                                        {viewingVoucher.allOrders ? 'Tất cả các loại đơn hàng' : (orderTypesList.filter(o => viewingVoucher.orderTypes?.includes(o.value)).map(o => o.label).join(', ') || 'Không xác định')}
                                                    </span>
                                                </div>
                                                {viewingVoucher.allOrders && (
                                                    <div className="text-sm">
                                                        <span className="text-slate-400 font-medium">Tổng đơn tối thiểu: </span>
                                                        <span className="text-slate-700 font-bold">
                                                            {viewingVoucher.minOrderValue ? viewingVoucher.minOrderValue.toLocaleString('vi-VN') + ' VNĐ' : 'Không giới hạn'}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="text-sm">
                                                    <span className="text-slate-400 font-medium">Công khai: </span>
                                                    <span className="text-slate-700 font-bold">
                                                        {viewingVoucher.isPublic ? 'Công khai cho tất cả user' : 'Chỉ admin biết (private)'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-xs font-bold text-slate-400 uppercase ml-2 mb-2">Giới hạn sử dụng</h4>
                                            <div className="bg-white border border-slate-100 rounded-[1.5rem] p-4 shadow-sm">
                                                <div className="flex justify-between mb-3">
                                                    <span className="text-sm text-slate-400 font-medium">Số lượng tối đa:</span>
                                                    <span className="text-sm font-bold text-slate-700">{viewingVoucher.maxAccounts ? `${viewingVoucher.maxAccounts} người` : 'Vô hạn'}</span>
                                                </div>
                                                <div className="space-y-2">
                                                    <p className="text-xs text-slate-400 font-medium uppercase">Tài khoản đã dùng ({getUsedAccounts(viewingVoucher).length}):</p>
                                                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                                                        {getUsedAccounts(viewingVoucher).length > 0 ? (
                                                            getUsedAccounts(viewingVoucher).map((acc, idx) => (
                                                                <span key={acc + idx} className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-slate-200">
                                                                    {acc}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs italic text-slate-300">Chưa có ai sử dụng</span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-2">Số lượt dùng: <span className="font-bold text-indigo-700">{Array.isArray(viewingVoucher.usedAccounts) ? viewingVoucher.usedAccounts.length : 0}</span></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section: Tiêu đề và Nội dung voucher */}
                                    <div className="col-span-2 bg-slate-50 p-4 rounded-3xl border border-slate-100/50 mt-2">
                                        <p className="text-xs text-slate-400 font-bold uppercase mb-1">Tiêu đề</p>
                                        <p className="text-lg font-bold text-slate-800">{viewingVoucher.title}</p>
                                        <p className="text-xs text-slate-500 mt-1">{viewingVoucher.content}</p>
                                        <p className="text-xs text-slate-400 font-bold uppercase mt-4 mb-1">Tổng giá trị đơn hàng tối thiểu để áp dụng</p>
                                        <p className="text-base font-bold text-indigo-700">{viewingVoucher.minOrderValue ? viewingVoucher.minOrderValue.toLocaleString('vi-VN') + ' VNĐ' : 'Không giới hạn'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Footer chứa nút đóng */}
                            <div className="p-8 pt-4">
                                <button
                                    onClick={() => setViewingVoucher(null)}
                                    className="w-full py-4 bg-slate-900 text-white rounded-[1.5rem] font-bold hover:bg-indigo-600 active:scale-[0.98] transition-all shadow-lg shadow-slate-200"
                                >
                                    Đóng cửa sổ
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default VoucherManagement;