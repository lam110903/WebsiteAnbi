'use client';
import { Download } from 'lucide-react';

interface ApplicationDetail {
    _id: string;
    jobId: string;
    userId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    coverLetter: string;
    cvFile: string | null;
    cvFileName: string | null;
    status: 'pending' | 'reviewed' | 'accepted' | 'rejected';
    createdAt: string;
    updatedAt: string;
}

interface ApplicationDetailModalProps {
    isOpen: boolean;
    application: ApplicationDetail | null;
    onClose: () => void;
}

export default function ApplicationDetailModal({ isOpen, application, onClose }: ApplicationDetailModalProps) {
    if (!isOpen || !application) return null;

    const downloadCV = () => {
        if (!application.cvFile) return;
        const byteCharacters = atob(application.cvFile);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = application.cvFileName || 'CV.pdf';
        link.click();
        URL.revokeObjectURL(link.href);
    };

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            pending: 'bg-yellow-100 text-yellow-700',
            reviewed: 'bg-blue-100 text-blue-700',
            accepted: 'bg-green-100 text-green-700',
            rejected: 'bg-red-100 text-red-700',
        };
        return colors[status] || colors.pending;
    };

    const getStatusLabel = (status: string) => {
        const labels: Record<string, string> = {
            pending: 'Đang chờ',
            reviewed: 'Đã xem',
            accepted: 'Chấp nhận',
            rejected: 'Từ chối',
        };
        return labels[status] || 'Chưa xác định';
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="rounded-2xl bg-white p-6 shadow-lg max-h-96 w-full max-w-2xl overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-slate-900">Hồ sơ ứng tuyển</h2>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-2xl font-bold"
                    >
                        ×
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Applicant Basic Info */}
                    <div className="border-b border-slate-200 pb-4">
                        <h3 className="text-lg font-semibold text-slate-900 mb-3">Thông tin ứng viên</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-600">Họ tên</p>
                                <p className="font-semibold text-slate-900">{application.fullName}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-600">Email</p>
                                <p className="font-semibold text-slate-900">{application.email}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-600">Số điện thoại</p>
                                <p className="font-semibold text-slate-900">{application.phoneNumber}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-600">Trạng thái</p>
                                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(application.status)}`}>
                                    {getStatusLabel(application.status)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Cover Letter */}
                    <div className="border-b border-slate-200 pb-4">
                        <h3 className="text-lg font-semibold text-slate-900 mb-3">Thư xin việc</h3>
                        <div className="rounded-lg bg-slate-50 p-4 text-slate-700 whitespace-pre-wrap">
                            {application.coverLetter}
                        </div>
                    </div>

                    {/* CV Section */}
                    {application.cvFile ? (
                        <div className="border-b border-slate-200 pb-4">
                            <h3 className="text-lg font-semibold text-slate-900 mb-3">CV ({application.cvFileName})</h3>
                            <div className="flex gap-3">
                                <button
                                    onClick={downloadCV}
                                    className="px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold hover:bg-blue-600 transition flex items-center gap-2"
                                >
                                    <Download size={16} />
                                    Tải
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-lg bg-slate-50 p-4 text-slate-600 text-center">
                            Ứng viên không gửi CV
                        </div>
                    )}

                    {/* Close Button */}
                    <div className="flex gap-3 pt-4">
                        <button
                            onClick={onClose}
                            className="flex-1 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
