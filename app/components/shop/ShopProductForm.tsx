import React, { useState } from 'react';
import Image from 'next/image';

interface ShopProductFormProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (data: ShopProductFormData) => void;
    submitting?: boolean;
}

export interface ShopProductFormData {
    name: string;
    description: string;
    images?: File[];
    category: string;
    price: string;
    videoUrl?: string;
    agreeTerms?: boolean;
}

const categories = [
    { value: '', label: 'Chọn danh mục' },
    { value: 'tool', label: 'Tool' },
    { value: 'service', label: 'Dịch vụ' },
    { value: 'software', label: 'Phần mềm' },
    { value: 'account', label: 'Tài khoản' },
    { value: 'course', label: 'Khóa học' },
    { value: 'other', label: 'Khác' },
];

const ShopProductForm: React.FC<ShopProductFormProps> = ({ open, onClose, onSubmit, submitting = false }) => {
    const [form, setForm] = useState<ShopProductFormData>({
        name: '',
        description: '',
        images: [],
        category: '',
        price: '',
        videoUrl: '',
        agreeTerms: false,
    });
    const [previews, setPreviews] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);

    if (!open) return null;

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const target = e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
        const { name, value, type, checked } = target as HTMLInputElement;
        if (name === 'image' && 'files' in target && target.files && target.files.length > 0) {
            const files = Array.from(target.files).slice(0, 2 - (form.images?.length || 0));
            const newImages = [...(form.images || []), ...files].slice(0, 2);
            setForm((f) => ({ ...f, images: newImages }));
            setPreviews((prev) => [
                ...prev,
                ...files.map((file) => URL.createObjectURL(file))
            ].slice(0, 2));
        } else if (type === 'checkbox') {
            setForm((f) => ({ ...f, [name]: checked }));
        } else {
            setForm((f) => ({ ...f, [name]: value }));
        }
    };

    const handleRemoveImage = (idx: number) => {
        setForm((f) => ({ ...f, images: (f.images || []).filter((_, i) => i !== idx) }));
        setPreviews((prev) => prev.filter((_, i) => i !== idx));
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim() || !form.category || !form.price.trim()) {
            setError('Vui lòng nhập đầy đủ tên, danh mục và giá bán!');
            return;
        }
        if (!form.agreeTerms) {
            setError('Bạn phải đồng ý với các điều khoản!');
            return;
        }
        setError(null);
        onSubmit(form);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 overflow-auto">
            <div className="bg-white rounded-xl shadow-lg w-full max-w-2xl p-6 relative animate-fadeIn mx-2 my-8">
                <button onClick={onClose} className="absolute top-3 right-3 text-slate-400 hover:text-orange-500 text-xl font-bold">×</button>
                <h2 className="text-xl font-bold text-orange-600 mb-4">Thêm sản phẩm mới</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <div>
                        <label className="block font-semibold mb-1">Tên sản phẩm <span className="text-red-500">*</span></label>
                        <input name="name" value={form.name} onChange={handleChange} className="w-full border border-orange-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Danh mục <span className="text-red-500">*</span></label>
                        <select name="category" value={form.category} onChange={handleChange} className="w-full border border-orange-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400">
                            {categories.map((cat) => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block font-semibold mb-1">Mô tả</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows={3}
                            className="w-full border border-orange-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
                            placeholder="Nhập mô tả sản phẩm, có thể dán nội dung..."
                        />
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Giá bán <span className="text-red-500">*</span></label>
                        <input name="price" value={form.price} onChange={handleChange} type="number" min={0} className="w-full border border-orange-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Hình ảnh (tối đa 2)</label>
                        {(form.images?.length || 0) < 2 && (
                            <input
                                name="image"
                                type="file"
                                accept="image/*"
                                onChange={handleChange}
                                className="w-full"
                                multiple={true}
                                disabled={(form.images?.length || 0) >= 2}
                            />
                        )}
                        <div className="flex gap-3 mt-2">
                            {previews.map((src, idx) => (
                                <div key={idx} className="relative h-24 w-24 rounded-lg overflow-hidden border flex items-center">
                                    <Image
                                        src={src}
                                        alt={`preview-${idx}`}
                                        fill
                                        className="object-cover rounded-lg"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveImage(idx)}
                                        className="absolute top-1 right-1 bg-white/80 hover:bg-orange-500 hover:text-white text-orange-500 rounded-full p-1 shadow"
                                        title="Xóa ảnh"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block font-semibold mb-1">Link video (nếu có)</label>
                        <input name="videoUrl" value={form.videoUrl} onChange={handleChange} className="w-full border border-orange-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400" />
                    </div>
                    {error && <div className="md:col-span-2 text-red-500 text-sm">{error}</div>}
                    <div className="md:col-span-2 flex items-center mb-2">
                        <input
                            type="checkbox"
                            name="agreeTerms"
                            id="agreeTerms"
                            checked={!!form.agreeTerms}
                            onChange={handleChange}
                            className="mr-2 accent-orange-500"
                        />
                        <label htmlFor="agreeTerms" className="text-sm select-none">
                            Tôi đồng ý với <a href="/terms" target="_blank" className="text-orange-600 underline hover:text-orange-800">các điều khoản sử dụng</a> của website
                        </label>
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">Hủy</button>
                        <button
                            type="submit"
                            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${form.agreeTerms && !submitting ? 'bg-orange-500 text-white hover:bg-orange-600' : 'bg-gray-300 text-gray-400 cursor-not-allowed'}`}
                            disabled={!form.agreeTerms || submitting}
                        >
                            {submitting ? 'Đang lưu...' : 'Lưu sản phẩm'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ShopProductForm;
