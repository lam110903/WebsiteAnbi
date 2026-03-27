'use client';
import { useState } from 'react';
import { X, Upload } from 'lucide-react';

interface JobApplicationFormProps {
    jobTitle: string;
    companyName: string;
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: { fullName: string; email: string; phoneNumber: string; cv: File | null; coverLetter: string }) => Promise<void>;
}

export default function JobApplicationForm({
    jobTitle,
    companyName,
    isOpen,
    onClose,
    onSubmit,
}: JobApplicationFormProps) {
    const [cvFile, setCvFile] = useState<File | null>(null);
    const [coverLetter, setCoverLetter] = useState('');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file type (PDF, DOC, DOCX)
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            if (!allowedTypes.includes(file.type)) {
                setError('Vui lòng chọn file PDF hoặc Word');
                setCvFile(null);
                return;
            }
            // Validate file size (5MB max)
            if (file.size > 5 * 1024 * 1024) {
                setError('File không được quá 5MB');
                setCvFile(null);
                return;
            }
            setCvFile(file);
            setError(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (!fullName.trim()) {
            setError('Vui lòng nhập họ và tên');
            return;
        }

        if (!email.trim()) {
            setError('Vui lòng nhập email');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Email không hợp lệ');
            return;
        }

        if (!phoneNumber.trim()) {
            setError('Vui lòng nhập số điện thoại');
            return;
        }

        // Phone validation (basic)
        if (!/^\d{10,}$/.test(phoneNumber.replace(/\D/g, ''))) {
            setError('Số điện thoại không hợp lệ');
            return;
        }

        if (!cvFile) {
            setError('Vui lòng tải lên CV của bạn');
            return;
        }

        if (!coverLetter.trim()) {
            setError('Vui lòng nhập thư giới thiệu');
            return;
        }

        try {
            setIsSubmitting(true);
            await onSubmit({ fullName, email, phoneNumber, cv: cvFile, coverLetter });
            // Reset form on success
            setFullName('');
            setEmail('');
            setPhoneNumber('');
            setCvFile(null);
            setCoverLetter('');
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Có lỗi xảy ra');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">Ứng tuyển vị trí</h2>
                        <p className="text-sm text-slate-600 mt-1">{jobTitle} - {companyName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 transition"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form Content */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Personal Information */}
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="full-name" className="block text-sm font-semibold text-slate-900 mb-2">
                                Họ và tên <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="full-name"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Nhập họ và tên của bạn"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-semibold text-slate-900 mb-2">
                                Email <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="example@gmail.com"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                            />
                        </div>

                        <div>
                            <label htmlFor="phone-number" className="block text-sm font-semibold text-slate-900 mb-2">
                                Số điện thoại <span className="text-red-600">*</span>
                            </label>
                            <input
                                id="phone-number"
                                type="tel"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                placeholder="0123456789"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                            />
                        </div>
                    </div>

                    {/* CV Upload */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-900 mb-2">
                            Tải lên CV / Sơ yếu lý lịch <span className="text-red-600">*</span>
                        </label>
                        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-orange-400 transition">
                            <input
                                type="file"
                                id="cv-upload"
                                onChange={handleFileChange}
                                accept=".pdf,.doc,.docx"
                                className="hidden"
                            />
                            <label
                                htmlFor="cv-upload"
                                className="flex flex-col items-center gap-2 cursor-pointer"
                            >
                                <Upload size={32} className="text-slate-400" />
                                <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                        {cvFile ? cvFile.name : 'Nhấp để chọn hoặc kéo thả file'}
                                    </p>
                                    <p className="text-xs text-slate-600 mt-1">
                                        PDF, DOC, DOCX (Tối đa 5MB)
                                    </p>
                                </div>
                            </label>
                        </div>
                        {cvFile && (
                            <div className="mt-2 flex items-center gap-2 text-green-600">
                                <span className="text-sm">✓ {cvFile.name}</span>
                                <button
                                    type="button"
                                    onClick={() => setCvFile(null)}
                                    className="text-xs text-red-600 hover:text-red-700"
                                >
                                    Xóa
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Cover Letter */}
                    <div>
                        <label htmlFor="cover-letter" className="block text-sm font-semibold text-slate-900 mb-2">
                            Thư giới thiệu <span className="text-red-600">*</span>
                        </label>
                        <textarea
                            id="cover-letter"
                            value={coverLetter}
                            onChange={(e) => setCoverLetter(e.target.value)}
                            placeholder="Viết thư giới thiệu của bạn. Hãy cho nhà tuyển dụng biết tại sao bạn phù hợp với vị trí này..."
                            rows={6}
                            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200 resize-none"
                        />
                        <p className="text-xs text-slate-600 mt-1">
                            {coverLetter.length}/1000 ký tự
                        </p>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-2 rounded-lg border border-slate-300 text-slate-900 font-semibold transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-semibold transition hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? 'Đang gửi...' : 'Gửi ứng tuyển'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
