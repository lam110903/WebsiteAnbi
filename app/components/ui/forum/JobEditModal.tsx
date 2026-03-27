'use client';
import { X, Upload } from 'lucide-react';
import Image from 'next/image';
import { useState, ChangeEvent, FormEvent, useEffect } from 'react';

type JobType = 'full-time' | 'part-time' | 'internship' | 'other';
type JobCategory = 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';

interface JobDetail {
    _id: string;
    userId: string;
    companyName: string;
    companyLogo?: string;
    jobTitle: string;
    description: string;
    jobType: JobType;
    jobCategory: JobCategory;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    hiringQuantity: number;
    qualification: string;
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number;
    expiryDate: string;
    agreeTerms: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface JobEditFormData {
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
    hiringQuantity: number;
    qualification: string;
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number;
    agreeTerms: boolean;
}

interface JobEditModalProps {
    job: JobDetail;
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: JobEditFormData) => Promise<void>;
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

export default function JobEditModal({ job, isOpen, onClose, onSubmit }: JobEditModalProps) {
    const [formData, setFormData] = useState<JobEditFormData>({
        companyName: job.companyName,
        companyLogo: null,
        jobTitle: job.jobTitle,
        description: job.description,
        jobType: job.jobType,
        jobCategory: job.jobCategory,
        location: job.location,
        salaryFrom: job.salaryFrom,
        salaryTo: job.salaryTo,
        salaryType: job.salaryType,
        hiringQuantity: job.hiringQuantity,
        qualification: job.qualification,
        requirements: job.requirements,
        benefits: job.benefits,
        workingTime: job.workingTime,
        displayDuration: job.displayDuration,
        agreeTerms: job.agreeTerms,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(job.companyLogo || null);

    useEffect(() => {
        if (isOpen) {
            setFormData({
                companyName: job.companyName,
                companyLogo: null,
                jobTitle: job.jobTitle,
                description: job.description,
                jobType: job.jobType,
                jobCategory: job.jobCategory,
                location: job.location,
                salaryFrom: job.salaryFrom,
                salaryTo: job.salaryTo,
                salaryType: job.salaryType,
                hiringQuantity: job.hiringQuantity,
                qualification: job.qualification,
                requirements: job.requirements,
                benefits: job.benefits,
                workingTime: job.workingTime,
                displayDuration: job.displayDuration,
                agreeTerms: job.agreeTerms,
            });
            setLogoPreview(job.companyLogo || null);
            setError(null);
        }
    }, [job, isOpen]);

    const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            setFormData({
                ...formData,
                [name]: (e.target as HTMLInputElement).checked,
            });
        } else if (name === 'hiringQuantity' || name === 'displayDuration') {
            setFormData({
                ...formData,
                [name]: parseInt(value) || 0,
            });
        } else {
            setFormData({
                ...formData,
                [name]: value,
            });
        }
    };

    const handleLogoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData({ ...formData, companyLogo: file });
            const reader = new FileReader();
            reader.onload = (event) => {
                setLogoPreview(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAddRequirement = () => {
        setFormData({
            ...formData,
            requirements: [...formData.requirements, ''],
        });
    };

    const handleRemoveRequirement = (index: number) => {
        setFormData({
            ...formData,
            requirements: formData.requirements.filter((_, i) => i !== index),
        });
    };

    const handleRequirementChange = (index: number, value: string) => {
        const newRequirements = [...formData.requirements];
        newRequirements[index] = value;
        setFormData({
            ...formData,
            requirements: newRequirements,
        });
    };

    const validateForm = () => {
        if (!formData.companyName.trim()) {
            setError('Vui lòng nhập tên công ty');
            return false;
        }
        if (!formData.jobTitle.trim()) {
            setError('Vui lòng nhập tiêu đề công việc');
            return false;
        }
        if (!formData.description.trim()) {
            setError('Vui lòng nhập mô tả công việc');
            return false;
        }
        if (!formData.location) {
            setError('Vui lòng chọn địa điểm');
            return false;
        }
        if (formData.salaryType === 'range') {
            if (!formData.salaryFrom || !formData.salaryTo) {
                setError('Vui lòng nhập mức lương');
                return false;
            }
        }
        if (!formData.qualification.trim()) {
            setError('Vui lòng nhập bằng cấp');
            return false;
        }
        if (formData.requirements.length === 0 || formData.requirements.some((r) => !r.trim())) {
            setError('Vui lòng nhập ít nhất một yêu cầu công việc');
            return false;
        }
        if (!formData.agreeTerms) {
            setError('Vui lòng đồng ý với các nội dung là chính xác');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);
        try {
            await onSubmit(formData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Có lỗi xảy ra');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white p-6">
                    <h2 className="text-2xl font-bold text-slate-900">Chỉnh sửa bài đăng</h2>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6 p-6">
                    {error && (
                        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 border border-red-200">
                            {error}
                        </div>
                    )}

                    {/* Company Info */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-slate-900">Thông tin công ty</h3>
                        <input
                            type="text"
                            name="companyName"
                            placeholder="Tên công ty"
                            value={formData.companyName}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                        />

                        {/* Logo Upload */}
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">Logo công ty (tùy chọn)</label>
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="flex min-h-24 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-orange-400">
                                        <div className="text-center">
                                            <Upload size={24} className="mx-auto mb-2 text-slate-400" />
                                            <p className="text-sm font-medium text-slate-700">Chọn logo</p>
                                            <p className="text-xs text-slate-500">PNG, JPG, GIF</p>
                                        </div>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>

                                {logoPreview && (
                                    <div className="relative h-24 w-24">
                                        <Image
                                            src={logoPreview}
                                            alt="Logo preview"
                                            fill
                                            className="rounded-lg object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setFormData({ ...formData, companyLogo: null });
                                                setLogoPreview(null);
                                            }}
                                            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Job Info */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-slate-900">Thông tin công việc</h3>
                        <input
                            type="text"
                            name="jobTitle"
                            placeholder="Tiêu đề công việc"
                            value={formData.jobTitle}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                        />

                        <textarea
                            name="description"
                            placeholder="Mô tả công việc"
                            value={formData.description}
                            onChange={handleInputChange}
                            rows={4}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <select
                                name="jobType"
                                value={formData.jobType}
                                onChange={handleInputChange}
                                className="rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                            >
                                {Object.entries(jobTypeLabel).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>

                            <select
                                name="jobCategory"
                                value={formData.jobCategory}
                                onChange={handleInputChange}
                                className="rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                            >
                                {Object.entries(jobCategoryLabel).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <select
                            name="location"
                            value={formData.location}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                        >
                            <option value="">Chọn địa điểm</option>
                            {locationOptions.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Salary */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-slate-900">Mức lương</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <label className="flex items-center gap-2">
                                <input
                                    type="radio"
                                    name="salaryType"
                                    value="range"
                                    checked={formData.salaryType === 'range'}
                                    onChange={handleInputChange}
                                    className="h-4 w-4"
                                />
                                <span className="text-sm">Theo khoảng lương</span>
                            </label>
                            <label className="flex items-center gap-2">
                                <input
                                    type="radio"
                                    name="salaryType"
                                    value="agreement"
                                    checked={formData.salaryType === 'agreement'}
                                    onChange={handleInputChange}
                                    className="h-4 w-4"
                                />
                                <span className="text-sm">Thỏa thuận</span>
                            </label>
                        </div>

                        {formData.salaryType === 'range' && (
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    type="text"
                                    name="salaryFrom"
                                    placeholder="Lương từ"
                                    value={formData.salaryFrom}
                                    onChange={handleInputChange}
                                    className="rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                                />
                                <input
                                    type="text"
                                    name="salaryTo"
                                    placeholder="Lương đến"
                                    value={formData.salaryTo}
                                    onChange={handleInputChange}
                                    className="rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                                />
                            </div>
                        )}
                    </div>

                    {/* Hiring & Qualification */}
                    <div className="space-y-4">
                        <h3 className="font-semibold text-slate-900">Tuyển dụng & Yêu cầu</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Số lượng tuyển</label>
                                <input
                                    type="number"
                                    name="hiringQuantity"
                                    min="1"
                                    value={formData.hiringQuantity}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">Bằng cấp</label>
                                <input
                                    type="text"
                                    name="qualification"
                                    placeholder="VD: Thạc sĩ"
                                    value={formData.qualification}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Requirements */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-slate-900">Yêu cầu công việc</h3>
                            <button
                                type="button"
                                onClick={handleAddRequirement}
                                className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                            >
                                + Thêm
                            </button>
                        </div>
                        <div className="space-y-2">
                            {formData.requirements.map((req, index) => (
                                <div key={index} className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="Nhập yêu cầu"
                                        value={req}
                                        onChange={(e) => handleRequirementChange(index, e.target.value)}
                                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveRequirement(index)}
                                        className="rounded-lg bg-red-50 px-3 py-2 text-red-600 hover:bg-red-100"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Benefits & Working Time */}
                    <div className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">Quyền lợi</label>
                            <textarea
                                name="benefits"
                                placeholder="Nhập quyền lợi"
                                value={formData.benefits}
                                onChange={handleInputChange}
                                rows={3}
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">Thời gian làm việc</label>
                            <input
                                type="text"
                                name="workingTime"
                                placeholder="VD: 8:00 - 17:00"
                                value={formData.workingTime}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">Hiển thị trong (ngày)</label>
                            <input
                                type="number"
                                name="displayDuration"
                                min="1"
                                max="365"
                                value={formData.displayDuration}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-orange-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Terms */}
                    <label className="flex items-start gap-3">
                        <input
                            type="checkbox"
                            name="agreeTerms"
                            checked={formData.agreeTerms}
                            onChange={handleInputChange}
                            className="mt-1 h-4 w-4"
                        />
                        <span className="text-sm text-slate-700">
                            Tôi xác nhận rằng các nội dung trên là chính xác và đầy đủ
                        </span>
                    </label>

                    {/* Actions */}
                    <div className="flex gap-3 border-t border-slate-200 pt-6">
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
                            className="flex-1 rounded-lg bg-blue-500 px-4 py-2 font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50"
                        >
                            {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
