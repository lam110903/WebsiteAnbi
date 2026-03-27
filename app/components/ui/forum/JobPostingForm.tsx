'use client';
import { X, Upload } from 'lucide-react';
import { useState, ChangeEvent, FormEvent } from 'react';

type JobType = 'full-time' | 'part-time' | 'internship' | 'other';
type JobCategory = 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';

export interface JobPostingFormData {
    userId?: string; // ID của người đăng
    companyName: string;
    companyLogo: File | null;
    jobTitle: string;
    description: string;
    jobType: JobType;
    jobCategory: JobCategory;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    hiringQuantity: number; // Số lượng tuyển
    qualification: string; // Bằng cấp
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number; // Số ngày bài được hiển thị
    expiryDate: string; // Ngày hết hạn (ISO string)
    agreeTerms: boolean; // Đồng ý với các nội dung là chính xác
}

interface JobPostingFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: JobPostingFormData) => Promise<void>;
}

const jobTypeLabel: Record<JobType, string> = {
    'full-time': 'Toàn thời gian',
    'part-time': 'Bán thời gian',
    internship: 'Thực tập',
    other: 'Khác',
};

const jobCategoryLabel: Record<JobCategory, string> = {
    seo: 'SEO',
    ads: 'Quảng cáo',
    development: 'Lập trình',
    design: 'Thiết kế',
    marketing: 'Marketing',
    sales: 'Bán hàng',
    accounting: 'Kế toán',
    hr: 'Nhân sự',
    support: 'CSKH / Vận hành',
    content: 'Content / Copywriting',
    video: 'Video / Multimedia',
    ecommerce: 'E-commerce',
    business: 'Kinh doanh / Quản lý',
    other: 'Khác',
};

const calculateExpiryDate = (days: number): string => {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + days);
    return expiryDate.toISOString();
};

const locationOptions = [
    'TP.HCM',
    'Hà Nội',
    'Đà Nẵng',
    'Cần Thơ',
    'Bình Dương',
    'Đồng Nai',
    'Lâm Đồng',
    'Quảng Nam',
    'Hải Phòng',
    'Quảng Ninh',
    'Vĩnh Phúc',
    'Hà Tĩnh',
    'Nghệ An',
    'Thanh Hóa',
    'Phú Thọ',
    'Hòa Bình',
    'Ninh Bình',
    'Hải Dương',
];

export default function JobPostingForm({ isOpen, onClose, onSubmit }: JobPostingFormProps) {
    const [formData, setFormData] = useState<JobPostingFormData>({
        companyName: '',
        companyLogo: null,
        jobTitle: '',
        description: '',
        jobType: 'full-time',
        jobCategory: 'development',
        location: '',
        salaryFrom: '',
        salaryTo: '',
        salaryType: 'range',
        hiringQuantity: 1,
        qualification: '',
        requirements: [''],
        benefits: '',
        workingTime: '',
        displayDuration: 30,
        expiryDate: calculateExpiryDate(30),
        agreeTerms: false,
    });

    const [logoPreview, setLogoPreview] = useState<string>('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setErrors((prev) => ({
                    ...prev,
                    companyLogo: 'Vui lòng chọn file ảnh',
                }));
                return;
            }

            if (!file.type.startsWith('image/')) {
                setErrors((prev) => ({
                    ...prev,
                    companyLogo: 'Vui lòng chọn file ảnh',
                }));
                return;
            }

            setFormData((prev) => ({ ...prev, companyLogo: file }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);

            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.companyLogo;
                return newErrors;
            });
        }
    };

    const handleInputChange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value, type } = e.target;

        // Xử lý checkbox
        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData((prev) => ({ ...prev, [name]: checked }));
        }
        // Xử lý thay đổi display duration
        else if (name === 'displayDuration') {
            const days = parseInt(value, 10) || 0;
            setFormData((prev) => ({
                ...prev,
                displayDuration: days,
                expiryDate: calculateExpiryDate(Math.max(1, days)), // Đảm bảo ít nhất 1 ngày
            }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }

        // Clear error when user starts typing
        if (errors[name]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleRequirementChange = (index: number, value: string) => {
        setFormData((prev) => {
            const newRequirements = [...prev.requirements];
            newRequirements[index] = value;
            return { ...prev, requirements: newRequirements };
        });
    };

    const addRequirement = () => {
        setFormData((prev) => ({
            ...prev,
            requirements: [...prev.requirements, ''],
        }));
    };

    const removeRequirement = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            requirements: prev.requirements.filter((_, i) => i !== index),
        }));
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.companyName.trim()) {
            newErrors.companyName = 'Tên công ty là bắt buộc';
        }

        if (!formData.jobTitle.trim()) {
            newErrors.jobTitle = 'Tên công việc là bắt buộc';
        }

        if (!formData.description.trim()) {
            newErrors.description = 'Mô tả công việc là bắt buộc';
        }

        if (!formData.location) {
            newErrors.location = 'Vui lòng chọn địa điểm';
        }

        if (formData.salaryType === 'range') {
            if (!formData.salaryFrom.trim()) {
                newErrors.salaryFrom = 'Vui lòng nhập mức lương từ';
            }
            if (!formData.salaryTo.trim()) {
                newErrors.salaryTo = 'Vui lòng nhập mức lương đến';
            }
        }

        if (formData.requirements.filter((r) => r.trim()).length === 0) {
            newErrors.requirements = 'Vui lòng thêm ít nhất một yêu cầu';
        }

        if (!formData.workingTime.trim()) {
            newErrors.workingTime = 'Thời gian làm việc là bắt buộc';
        }

        if (!formData.hiringQuantity || formData.hiringQuantity < 1) {
            newErrors.hiringQuantity = 'Số lượng tuyển phải tối thiểu 1 người';
        }

        if (!formData.qualification.trim()) {
            newErrors.qualification = 'Vui lòng nhập bằng cấp yêu cầu';
        }

        if (!formData.displayDuration || formData.displayDuration < 1 || formData.displayDuration > 365) {
            newErrors.displayDuration = 'Thời gian hiển thị phải từ 1 đến 365 ngày';
        }

        if (!formData.agreeTerms) {
            newErrors.agreeTerms = 'Vui lòng xác nhận nội dung tin đăng là chính xác';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);
        try {
            await onSubmit(formData);
            // Reset form after successful submission
            setFormData({
                companyName: '',
                companyLogo: null,
                jobTitle: '',
                description: '',
                jobType: 'full-time',
                jobCategory: 'development',
                location: '',
                salaryFrom: '',
                salaryTo: '',
                salaryType: 'range',
                hiringQuantity: 1,
                qualification: '',
                requirements: [''],
                benefits: '',
                workingTime: '',
                displayDuration: 30,
                expiryDate: calculateExpiryDate(30),
                agreeTerms: false,
            });
            setLogoPreview('');
            onClose();
        } catch (error) {
            console.error('Error submitting form:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="sticky top-0 border-b border-slate-200 bg-white p-6 flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-slate-900">Đăng tin tuyển dụng</h2>
                    <button
                        onClick={onClose}
                        className="rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 p-2"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Company Name */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Tên công ty hoặc tên thương hiệu  <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="companyName"
                            value={formData.companyName}
                            onChange={handleInputChange}
                            placeholder="Nhập tên công ty"
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                        />
                        {errors.companyName && (
                            <p className="mt-1 text-sm text-red-600">{errors.companyName}</p>
                        )}
                    </div>

                    {/* Company Logo */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Logo công ty
                        </label>
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="flex items-center justify-center w-full px-4 py-6 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-orange-500 transition">
                                    <div className="flex flex-col items-center gap-2">
                                        <Upload size={24} className="text-slate-400" />
                                        <span className="text-sm font-medium text-slate-600">
                                            Chọn ảnh
                                        </span>
                                    </div>
                                    <input
                                        type="file"
                                        name="companyLogo"
                                        onChange={handleLogoChange}
                                        accept="image/*"
                                        className="hidden"
                                    />
                                </label>
                                {errors.companyLogo && (
                                    <p className="mt-1 text-sm text-red-600">{errors.companyLogo}</p>
                                )}
                            </div>
                            {logoPreview && (
                                <div className="flex-1">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={logoPreview}
                                        alt="Logo preview"
                                        className="h-40 w-40 object-cover rounded-lg border border-slate-200"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Job Title */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Tên công việc <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="jobTitle"
                            value={formData.jobTitle}
                            onChange={handleInputChange}
                            placeholder="VD: SEO Specialist, Developer..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                        />
                        {errors.jobTitle && (
                            <p className="mt-1 text-sm text-red-600">{errors.jobTitle}</p>
                        )}
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Mô tả công việc <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleInputChange}
                            placeholder="Mô tả chi tiết về công việc..."
                            rows={4}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition resize-none"
                        />
                        {errors.description && (
                            <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                        )}
                    </div>

                    {/* Job Type and Category */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-900 mb-2">
                                Hình thức làm việc <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="jobType"
                                value={formData.jobType}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                            >
                                {(Object.keys(jobTypeLabel) as JobType[]).map((type) => (
                                    <option key={type} value={type}>
                                        {jobTypeLabel[type]}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-900 mb-2">
                                Ngành nghề <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="jobCategory"
                                value={formData.jobCategory}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                            >
                                {(Object.keys(jobCategoryLabel) as JobCategory[]).map((category) => (
                                    <option key={category} value={category}>
                                        {jobCategoryLabel[category]}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Location */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Địa điểm <span className="text-red-500">*</span>
                        </label>
                        <select
                            name="location"
                            value={formData.location}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                        >
                            <option value="">Chọn địa điểm</option>
                            {locationOptions.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
                                </option>
                            ))}
                        </select>
                        {errors.location && (
                            <p className="mt-1 text-sm text-red-600">{errors.location}</p>
                        )}
                    </div>

                    {/* Salary */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Lương <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-2 mb-3">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="salaryType"
                                    value="range"
                                    checked={formData.salaryType === 'range'}
                                    onChange={handleInputChange}
                                    className="w-4 h-4"
                                />
                                <span className="text-sm text-slate-700">Khoảng lương</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="salaryType"
                                    value="agreement"
                                    checked={formData.salaryType === 'agreement'}
                                    onChange={handleInputChange}
                                    className="w-4 h-4"
                                />
                                <span className="text-sm text-slate-700">Thỏa thuận</span>
                            </label>
                        </div>

                        {formData.salaryType === 'range' && (
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <input
                                        type="text"
                                        name="salaryFrom"
                                        value={formData.salaryFrom}
                                        onChange={handleInputChange}
                                        placeholder="Từ (VD: 10 triệu)"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                                    />
                                    {errors.salaryFrom && (
                                        <p className="mt-1 text-sm text-red-600">{errors.salaryFrom}</p>
                                    )}
                                </div>
                                <div>
                                    <input
                                        type="text"
                                        name="salaryTo"
                                        value={formData.salaryTo}
                                        onChange={handleInputChange}
                                        placeholder="Đến (VD: 20 triệu)"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                                    />
                                    {errors.salaryTo && (
                                        <p className="mt-1 text-sm text-red-600">{errors.salaryTo}</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Requirements */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Yêu cầu <span className="text-red-500">*</span>
                        </label>
                        <div className="space-y-2">
                            {formData.requirements.map((requirement, index) => (
                                <div key={index} className="flex gap-2">
                                    <span className="text-slate-400 pt-2.5">•</span>
                                    <input
                                        type="text"
                                        value={requirement}
                                        onChange={(e) =>
                                            handleRequirementChange(index, e.target.value)
                                        }
                                        placeholder={`Yêu cầu ${index + 1}`}
                                        className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                                    />
                                    {formData.requirements.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeRequirement(index)}
                                            className="text-red-500 hover:text-red-700 p-2"
                                        >
                                            <X size={20} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={addRequirement}
                            className="mt-2 text-sm font-medium text-orange-600 hover:text-orange-700"
                        >
                            + Thêm yêu cầu
                        </button>
                        {errors.requirements && (
                            <p className="mt-1 text-sm text-red-600">{errors.requirements}</p>
                        )}
                    </div>

                    {/* Benefits */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Quyền lợi (nếu có)
                        </label>
                        <textarea
                            name="benefits"
                            value={formData.benefits}
                            onChange={handleInputChange}
                            placeholder="Mô tả các quyền lợi..."
                            rows={3}
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition resize-none"
                        />
                    </div>

                    {/* Working Time */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Thời gian làm việc <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            name="workingTime"
                            value={formData.workingTime}
                            onChange={handleInputChange}
                            placeholder="VD: 8:00 - 17:00, Thứ 2 - Thứ 6"
                            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                        />
                        {errors.workingTime && (
                            <p className="mt-1 text-sm text-red-600">{errors.workingTime}</p>
                        )}
                    </div>

                    {/* Hiring Quantity & Qualification */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-900 mb-2">
                                Số lượng tuyển <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                name="hiringQuantity"
                                value={formData.hiringQuantity}
                                onChange={handleInputChange}
                                min="1"
                                placeholder="Nhập số lượng"
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                            />
                            {errors.hiringQuantity && (
                                <p className="mt-1 text-sm text-red-600">{errors.hiringQuantity}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-slate-900 mb-2">
                                Bằng cấp <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="qualification"
                                value={formData.qualification}
                                onChange={handleInputChange}
                                placeholder="VD: Đại học, Cao đẳng"
                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                            />
                            {errors.qualification && (
                                <p className="mt-1 text-sm text-red-600">{errors.qualification}</p>
                            )}
                        </div>
                    </div>

                    {/* Display Duration */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Thời gian hiển thị bài đăng (ngày) <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <input
                                    type="number"
                                    name="displayDuration"
                                    value={formData.displayDuration}
                                    onChange={handleInputChange}
                                    min="1"
                                    max="365"
                                    placeholder="Nhập số ngày (1-365)"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition"
                                />
                                {errors.displayDuration && (
                                    <p className="mt-1 text-sm text-red-600">{errors.displayDuration}</p>
                                )}
                            </div>
                            <div>
                                <div className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-700">
                                    <p className="font-medium text-slate-600">Hết hạn:</p>
                                    <p className="text-slate-900 font-semibold">
                                        {new Date(formData.expiryDate).toLocaleDateString('vi-VN', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit',
                                        })}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">
                            ℹ️ Bài đăng sẽ tự động được xóa sau khi hết thời gian hiển thị
                        </p>
                    </div>

                    {/* Terms & Conditions */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex gap-3">
                            <input
                                type="checkbox"
                                id="agreeTerms"
                                name="agreeTerms"
                                checked={formData.agreeTerms}
                                onChange={handleInputChange}
                                className="w-5 h-5 text-orange-500 border-slate-300 rounded cursor-pointer mt-1 shrink-0"
                            />
                            <label htmlFor="agreeTerms" className="flex-1 cursor-pointer">
                                <p className="text-sm font-semibold text-slate-900">
                                    Tôi xác nhận tất cả thông tin trên là chính xác
                                </p>
                                <p className="text-xs text-slate-600 mt-1">
                                    Tôi đồng ý rằng các nội dung tin đăng là đúng sự thật, không chứa thông tin giả mạo, lừa đảo hoặc vi phạm quy định. Tôi chịu trách nhiệm pháp lý về toàn bộ nội dung đăng tải.
                                </p>
                            </label>
                        </div>
                        {errors.agreeTerms && (
                            <p className="mt-2 text-sm text-red-600 flex items-start gap-2">
                                <span className="shrink-0">⚠️</span>
                                <span>{errors.agreeTerms}</span>
                            </p>
                        )}
                    </div>

                    {/* Submit Button */}
                    <div className="flex gap-3 pt-4 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-900 hover:bg-slate-50 transition"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 rounded-lg bg-orange-500 px-4 py-2.5 font-semibold text-white hover:bg-orange-600 disabled:bg-orange-400 transition"
                        >
                            {isSubmitting ? 'Đang đăng...' : 'Đăng tin'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
