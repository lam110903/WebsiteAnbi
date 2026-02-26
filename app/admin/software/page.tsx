"use client";

import { ImageIcon, Plus, Trash, Edit, X, Upload, Layers, Monitor, Search, ChevronRight, LayoutGrid, DollarSign, Check } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import RichTextEditor from '@/app/components/ui/RichTextEditor';

// --- Types ---
type Field = { id: string; name: string; description?: string };
type Software = { id: string; name: string; description?: string; fieldId?: string | null; imageData?: string | null; price?: number };
// API shapes
type ApiField = { _id: string; name: string; description?: string };
type ApiSoftware = { _id: string; name: string; description?: string; field?: { _id?: string } | string | null; imageData?: string; price?: number };

const SoftwarePage = () => {
    // --- States ---
    const [fields, setFields] = useState<Field[]>([]);
    const [softwares, setSoftwares] = useState<Software[]>([]);
    const [activeTab, setActiveTab] = useState<string>('all');

    // Form States
    const [fieldName, setFieldName] = useState('');
    const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
    const [editingFieldName, setEditingFieldName] = useState('');
    const [swName, setSwName] = useState('');
    const [swDesc, setSwDesc] = useState('');
    const [swPrice, setSwPrice] = useState<number | ''>('');
    const [swImage, setSwImage] = useState<string | null>(null);
    const [selectedField, setSelectedField] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // --- Fetch Data ---
    const fetchData = useCallback(async () => {
        // fetch data from API
        try {
            const [fieldsRes, swRes] = await Promise.all([
                fetch('/api/admin/software/fields'),
                fetch('/api/admin/software')
            ]);

            const fieldsData = await fieldsRes.json();
            const swData = await swRes.json();

            const mappedFields = (fieldsData as ApiField[]).map((f: ApiField) => ({ id: f._id, name: f.name, description: f.description }));
            setFields(mappedFields);

            setSoftwares((swData as ApiSoftware[]).map((s: ApiSoftware) => ({
                id: s._id,
                name: s.name,
                description: s.description,
                fieldId: (s.field && typeof s.field === 'object') ? (s.field as { _id?: string })._id : (s.field as string) || null,
                imageData: s.imageData,
                price: typeof s.price === 'number' ? s.price : 0
            })));

            if (mappedFields.length > 0 && !selectedField) setSelectedField(mappedFields[0].id);
        } catch (err) {
            console.error("Fetch error:", err);
        }
    }, [selectedField]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // --- Handlers ---
    const handleSaveSoftware = async () => {
        if (!swName.trim() || !selectedField) return;
        try {
            const body = {
                id: editingId || undefined,
                name: swName,
                description: swDesc,
                fieldId: selectedField,
                imageData: swImage,
                price: Number(swPrice) || 0
            };
            await fetch('/api/admin/software', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            fetchData();
            resetForm();
        } catch (err) { console.error(err); }
    };

    const resetForm = () => {
        setSwName(''); setSwDesc(''); setSwImage(null); setSwPrice('');
        setEditingId(null); setIsFormOpen(false);
    };

    const startEdit = (sw: Software) => {
        setEditingId(sw.id); setSwName(sw.name); setSwDesc(sw.description || '');
        setSwImage(sw.imageData || null); setSelectedField(sw.fieldId || '');
        setSwPrice(sw.price || ''); setIsFormOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const filteredSoftwares = softwares.filter(s => {
        const matchesTab = activeTab === 'all' ? true : s.fieldId === activeTab;
        const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesTab && matchesSearch;
    });

    return (
        <div className="min-h-screen bg-[#f8fafc] p-4 md:p-10">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* --- HEADER --- */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Quản lý Kho Phần Mềm</h1>
                        <p className="text-slate-500 mt-1">Hệ thống lưu trữ và phân phối giải pháp công nghệ.</p>
                    </div>
                    <button
                        onClick={() => { if (editingId) resetForm(); else setIsFormOpen(prev => !prev); }}
                        className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg hover:scale-[1.02] active:scale-95 ${isFormOpen ? "bg-white text-slate-600 border border-slate-200" : "bg-indigo-600 text-white shadow-indigo-200"
                            }`}
                    >
                        {isFormOpen ? <X size={20} /> : <Plus size={20} />}
                        {isFormOpen ? "Đóng trình soạn thảo" : "Thêm phần mềm mới"}
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                    {/* --- LEFT COLUMN: Settings & Stats --- */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* Stats Card */}
                        <div className="bg-white p-6 rounded-[24px] shadow-sm border border-slate-100 flex items-center gap-5">
                            <div className="h-14 w-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                <Monitor size={28} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Tổng sản phẩm</p>
                                <h3 className="text-3xl font-black text-slate-800">{softwares.length}</h3>
                            </div>
                        </div>

                        {/* Category Management */}
                        <div className="bg-white p-6 rounded-[24px] shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
                                <Layers size={20} className="text-indigo-500" /> Danh mục lĩnh vực
                            </h3>
                            <div className="relative mb-4">
                                <input
                                    value={fieldName}
                                    onChange={e => setFieldName(e.target.value)}
                                    placeholder="Thêm lĩnh vực mới..."
                                    className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-4 pr-12 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
                                />
                                <button
                                    onClick={async () => {
                                        if (!fieldName) return;
                                        await fetch('/api/admin/software/fields', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fieldName }) });
                                        setFieldName(''); fetchData();
                                    }}
                                    className="absolute right-2 top-2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                                >
                                    <Plus size={18} />
                                </button>
                            </div>

                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {fields.map(f => (
                                    <div key={f.id} className="group flex items-center justify-between p-3 rounded-xl border border-transparent hover:border-slate-100 hover:bg-slate-50 transition-all">
                                        <div className="flex items-center gap-3">
                                            <div className="h-2 w-2 rounded-full bg-indigo-400"></div>
                                            {editingFieldId === f.id ? (
                                                <input
                                                    value={editingFieldName}
                                                    onChange={e => setEditingFieldName(e.target.value)}
                                                    className="text-sm font-medium text-slate-600 bg-transparent border-b border-slate-200 px-2 py-1 outline-none"
                                                />
                                            ) : (
                                                <span className="text-sm font-medium text-slate-600">{f.name}</span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {editingFieldId === f.id ? (
                                                <>
                                                    <button
                                                        onClick={async () => {
                                                            if (!editingFieldName.trim()) return;
                                                            try {
                                                                const res = await fetch('/api/admin/software/fields', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: f.id, name: editingFieldName }) });
                                                                const data = await res.json();
                                                                if (res.ok) {
                                                                    const updatedId = data._id || f.id;
                                                                    setFields(prev => prev.map(it => it.id === updatedId ? { id: updatedId, name: data.name || editingFieldName, description: data.description || it.description } : it));
                                                                    setEditingFieldId(null);
                                                                    setEditingFieldName('');
                                                                } else {
                                                                    console.error('Failed to update field', data);
                                                                }
                                                            } catch (err) { console.error(err); }
                                                        }}
                                                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                        title="Lưu"
                                                    >
                                                        <Check size={14} />
                                                    </button>
                                                    <button onClick={() => { setEditingFieldId(null); setEditingFieldName(''); }} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-all" title="Hủy">
                                                        <X size={14} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button onClick={() => { setEditingFieldId(f.id); setEditingFieldName(f.name); }} className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Sửa tên">
                                                        <Edit size={14} />
                                                    </button>
                                                    <button
                                                        onClick={async () => { if (confirm('Xóa lĩnh vực?')) { await fetch(`/api/admin/software/fields/${f.id}`, { method: 'DELETE' }); fetchData(); } }}
                                                        className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                        title="Xóa"
                                                    >
                                                        <Trash size={14} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* --- RIGHT COLUMN: Main Interface --- */}
                    <div className="lg:col-span-8 space-y-6">

                        {/* 1. Form Section */}
                        {isFormOpen && (
                            <div className="bg-white rounded-[24px] shadow-xl shadow-slate-200/50 border border-indigo-50 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                                <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                                    <h3 className="text-lg font-bold text-slate-800">
                                        {editingId ? 'Chỉnh sửa sản phẩm' : 'Đăng ký sản phẩm mới'}
                                    </h3>
                                    <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full uppercase">Software Info</span>
                                </div>

                                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-5">
                                        <div>
                                            <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Thông tin cơ bản</label>
                                            <input value={swName} onChange={e => setSwName(e.target.value)} placeholder="Tên phần mềm..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none" />
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Lĩnh vực</label>
                                                <select value={selectedField} onChange={e => setSelectedField(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none">
                                                    {fields.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Giá (VNĐ)</label>
                                                <input type="number" value={swPrice} onChange={e => setSwPrice(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Mô tả chi tiết</label>
                                            <div className="rounded-xl overflow-hidden border border-slate-200">
                                                <RichTextEditor value={swDesc} onChange={setSwDesc} />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-2 block">Hình ảnh đại diện</label>
                                        <div className="h-full max-h-[380px] relative group border-2 border-dashed border-slate-200 rounded-[24px] bg-slate-50/50 flex flex-col items-center justify-center transition-all hover:bg-slate-50 hover:border-indigo-300">
                                            {swImage ? (
                                                <div className="relative w-full h-full p-4">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img src={swImage} alt="Preview" className="w-full h-full object-contain drop-shadow-md" />
                                                    <button onClick={() => setSwImage(null)} className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform">
                                                        <Trash size={16} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <label className="cursor-pointer flex flex-col items-center p-10">
                                                    <div className="h-16 w-16 bg-white rounded-2xl shadow-sm flex items-center justify-center text-slate-400 mb-4 group-hover:text-indigo-500 transition-colors">
                                                        <Upload size={32} />
                                                    </div>
                                                    <p className="text-sm font-semibold text-slate-600">Click để tải ảnh</p>
                                                    <p className="text-xs text-slate-400 mt-1">Hoặc dán hình ảnh từ Clipboard</p>
                                                    <input type="file" className="hidden" accept="image/*" onChange={e => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            const r = new FileReader();
                                                            r.onload = () => setSwImage(r.result as string);
                                                            r.readAsDataURL(file);
                                                        }
                                                    }} />
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex justify-end gap-3">
                                    <button onClick={resetForm} className="px-6 py-2.5 font-bold text-slate-500 hover:text-slate-700 transition-colors">Hủy bỏ</button>
                                    <button onClick={handleSaveSoftware} className="px-10 py-2.5 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">
                                        {editingId ? 'Cập nhật ngay' : 'Thêm vào kho'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 2. List Control Section */}
                        <div className="bg-white p-4 rounded-[20px] shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center">
                            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar">
                                {['all', ...fields.map(f => f.id)].map((tabId) => (
                                    <button
                                        key={tabId}
                                        onClick={() => setActiveTab(tabId)}
                                        className={`px-5 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${activeTab === tabId
                                            ? 'bg-slate-900 text-white shadow-md'
                                            : 'text-slate-500 hover:bg-slate-100'
                                            }`}
                                    >
                                        {tabId === 'all' ? 'Tất cả sản phẩm' : fields.find(f => f.id === tabId)?.name}
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full md:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    placeholder="Tìm tên sản phẩm..."
                                    className="w-full bg-slate-50 border-none rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* 3. Table Section */}
                        <div className="bg-white rounded-[24px] shadow-sm border border-slate-100 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/50 border-b border-slate-100">
                                            <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-widest">Sản phẩm</th>
                                            <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-widest">Lĩnh vực</th>
                                            <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-widest">Giá niêm yết</th>
                                            <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-widest text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {filteredSoftwares.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-20 text-center">
                                                    <div className="flex flex-col items-center opacity-40">
                                                        <LayoutGrid size={48} className="mb-2" />
                                                        <p className="font-medium">Chưa có dữ liệu phần mềm</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredSoftwares.map(s => (
                                                <tr key={s.id} className="group hover:bg-slate-50/80 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-4">
                                                            <div className="h-14 w-14 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200">
                                                                {s.imageData ? (
                                                                    // eslint-disable-next-line @next/next/no-img-element
                                                                    <img src={s.imageData} alt={s.name || 'thumbnail'} className="w-full h-full object-cover" />
                                                                ) : <div className="w-full h-full flex items-center justify-center text-slate-300"><ImageIcon size={20} /></div>}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <h4 className="font-bold text-slate-800 truncate">{s.name}</h4>
                                                                <p className="text-xs text-slate-400 line-clamp-1">ID: {s.id.slice(-6)}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-3 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold shadow-sm">
                                                            {fields.find(f => f.id === s.fieldId)?.name || 'Khác'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-1 text-indigo-600 font-black">
                                                            <DollarSign size={14} />
                                                            {s.price ? s.price.toLocaleString('vi-VN') : '---'}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => startEdit(s)}
                                                                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                                title="Sửa"
                                                            >
                                                                <Edit size={18} />
                                                            </button>
                                                            <button
                                                                onClick={async () => { if (confirm('Bạn muốn xóa phần mềm này?')) { await fetch(`/api/admin/software/${s.id}`, { method: 'DELETE' }); fetchData(); } }}
                                                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                                                title="Xóa"
                                                            >
                                                                <Trash size={18} />
                                                            </button>
                                                            <div className="w-px h-4 bg-slate-200 mx-1"></div>
                                                            <a href={`/servicess/design-software/${s.id}`} target="_blank" className="p-2 text-slate-400 hover:text-slate-900 transition-all">
                                                                <ChevronRight size={20} />
                                                            </a>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SoftwarePage;