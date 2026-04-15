'use client';
import { X, Upload } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';

interface Province {
    name: string;
    code: string;
}

export interface CreateJobFormData {
    title: string;
    description: string;
    salaryFrom: string;
    salaryTo: string;
    startTime: string;
    endTime: string;
    city: string;
    address: string;
    jobType: 'fulltime' | 'parttime';
    image?: string;
}

interface CreateJobModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit?: (data: CreateJobFormData) => Promise<void>;
}

const VIETNAMESE_CITIES: Province[] = [
    { name: 'TP. Hồ Chí Minh', code: 'hcm' },
    { name: 'Hà Nội', code: 'hn' },
    { name: 'Đà Nẵng', code: 'dn' },
    { name: 'Hải Phòng', code: 'hp' },
    { name: 'Cần Thơ', code: 'ct' },
    { name: 'Bình Dương', code: 'bd' },
    { name: 'Đồng Nai', code: 'dn2' },
    { name: 'Khánh Hòa', code: 'kh' },
    { name: 'Hà Tĩnh', code: 'ht' },
    { name: 'Nghệ An', code: 'na' },
    { name: 'Thanh Hóa', code: 'th' },
    { name: 'Thái Bình', code: 'tb' },
    { name: 'Hưng Yên', code: 'hy' },
    { name: 'Hà Nam', code: 'hn2' },
    { name: 'Nam Định', code: 'nd' },
    { name: 'Ninh Bình', code: 'nb' },
    { name: 'Bắc Ninh', code: 'bn' },
    { name: 'Bắc Giang', code: 'bg' },
    { name: 'Quảng Ninh', code: 'qn' },
    { name: 'Lạng Sơn', code: 'ls' },
    { name: 'Cao Bằng', code: 'cb' },
    { name: 'Tuyên Quang', code: 'tq' },
    { name: 'Hà Giang', code: 'hg' },
    { name: 'Yên Bái', code: 'yb' },
    { name: 'Sơn La', code: 'sl' },
    { name: 'Điện Biên', code: 'db' },
    { name: 'Lai Châu', code: 'lc' },
    { name: 'Lâm Đồng', code: 'ld' },
    { name: 'Đắk Lắk', code: 'dac' },
    { name: 'Đắk Nông', code: 'dacn' },
    { name: 'Gia Lai', code: 'gl' },
    { name: 'Kon Tum', code: 'kt' },
    { name: 'Phú Yên', code: 'py' },
    { name: 'Bình Định', code: 'binh' },
    { name: 'Quảng Bình', code: 'qb' },
    { name: 'Quảng Trị', code: 'qtr' },
    { name: 'Thừa Thiên Huế', code: 'tth' },
    { name: 'Quảng Nam', code: 'qnam' },
    { name: 'Quảng Ngãi', code: 'qng' },
    { name: 'Bình Thuận', code: 'bth' },
    { name: 'Bình Phước', code: 'bp' },
    { name: 'Tây Ninh', code: 'tn' },
    { name: 'Long An', code: 'la' },
    { name: 'Tiền Giang', code: 'tg' },
    { name: 'Bến Tre', code: 'bt2' },
    { name: 'Trà Vinh', code: 'tv' },
    { name: 'Vĩnh Long', code: 'vl' },
    { name: 'An Giang', code: 'ag' },
    { name: 'Kiên Giang', code: 'kg' },
    { name: 'Hậu Giang', code: 'hg2' },
    { name: 'Sóc Trăng', code: 'st' },
    { name: 'Bạc Liêu', code: 'bl' },
    { name: 'Cà Mau', code: 'cm' },
    { name: 'Remote', code: 'remote' },
];

export default function CreateJobModal({ isOpen, onClose, onSubmit }: CreateJobModalProps) {
    const [formData, setFormData] = useState<CreateJobFormData>({
        title: '',
        description: '',
        salaryFrom: '',
        salaryTo: '',
        startTime: '',
        endTime: '',
        city: '',
        address: '',
        jobType: 'fulltime',
    });

    const [imagePreview, setImagePreview] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string>('');

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
                setFormData((prev) => ({
                    ...prev,
                    image: reader.result as string,
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (!formData.title.trim()) {
            setError('Vui lòng nhập tên công việc');
            return;
        }
        if (!formData.salaryFrom || !formData.salaryTo) {
            setError('Vui lòng nhập khoảng lương');
            return;
        }
        if (!formData.city) {
            setError('Vui lòng chọn thành phố/tỉnh');
            return;
        }
        if (!formData.address.trim()) {
            setError('Vui lòng nhập địa chỉ cụ thể');
            return;
        }
        if (!formData.startTime || !formData.endTime) {
            setError('Vui lòng nhập giờ bắt đầu và kết thúc');
            return;
        }

        setIsSubmitting(true);
        try {
            if (onSubmit) {
                await onSubmit(formData);
            }
            // Reset form after successful submission
            setFormData({
                title: '',
                description: '',
                salaryFrom: '',
                salaryTo: '',
                startTime: '',
                endTime: '',
                city: '',
                address: '',
                jobType: 'fulltime',
            });
            setImagePreview('');
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Có lỗi xảy ra');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between border-b pb-4">
                    <h2 className="text-2xl font-bold text-slate-900">Đăng công việc cần tuyển</h2>
                    <button
                        onClick={onClose}
                        className="text-slate-500 hover:text-slate-700"
                        aria-label="Close"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Job Title */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Tên công việc <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleInputChange}
                            placeholder="VD: Giao hàng hộ, đi chợ giúp, Dọn dẹp nhà cửa..."
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Mô tả công việc (Tùy chọn)
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleInputChange}
                            placeholder="Mô tả chi tiết về công việc, yêu cầu, quyền lợi..."
                            rows={4}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        />
                    </div>

                    {/* Image Upload */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Ảnh công việc (Tùy chọn)
                        </label>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-6 cursor-pointer hover:border-red-500 hover:bg-red-50 transition">
                                    <Upload size={20} className="text-slate-400" />
                                    <span className="text-sm text-slate-600">Chọn ảnh</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                            {imagePreview && (
                                <div className="relative w-24 h-24">
                                    <Image
                                        src={imagePreview}
                                        alt="Preview"
                                        fill
                                        className="rounded-lg object-cover"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Salary Range */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Lương từ <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                name="salaryFrom"
                                value={formData.salaryFrom}
                                onChange={handleInputChange}
                                placeholder="VD: 15"
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Lương đến <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                name="salaryTo"
                                value={formData.salaryTo}
                                onChange={handleInputChange}
                                placeholder="VD: 25"
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                        </div>
                    </div>

                    {/* Time Range */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Giờ bắt đầu <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="time"
                                name="startTime"
                                value={formData.startTime}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Giờ kết thúc <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="time"
                                name="endTime"
                                value={formData.endTime}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                            />
                        </div>
                    </div>

                    {/* City/Province */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Thành phố / Tỉnh <span className="text-red-500">*</span>
                        </label>
                        <select
                            name="city"
                            value={formData.city}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        >
                            <option value="">-- Chọn thành phố/tỉnh --</option>
                            {VIETNAMESE_CITIES.map((city) => (
                                <option key={city.code} value={city.code}>
                                    {city.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Address */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Địa chỉ cụ thể <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="address"
                            value={formData.address}
                            onChange={handleInputChange}
                            placeholder="VD: 123 Nguyễn Huệ, Quận 1"
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                        />
                    </div>

                    {/* Job Type */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            Loại công việc <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="jobType"
                                    value="fulltime"
                                    checked={formData.jobType === 'fulltime'}
                                    onChange={handleInputChange}
                                    className="w-4 h-4 text-red-500"
                                />
                                <span className="text-sm text-slate-700">Toàn thời gian</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="jobType"
                                    value="parttime"
                                    checked={formData.jobType === 'parttime'}
                                    onChange={handleInputChange}
                                    className="w-4 h-4 text-red-500"
                                />
                                <span className="text-sm text-slate-700">Bán thời gian</span>
                            </label>
                        </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 rounded-lg bg-red-500 px-4 py-2 font-semibold text-white transition hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? 'Đang tạo...' : 'Đăng công việc'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
