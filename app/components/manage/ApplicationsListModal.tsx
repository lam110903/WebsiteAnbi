'use client';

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

interface ApplicationsListModalProps {
    isOpen: boolean;
    jobTitle?: string;
    applications: ApplicationDetail[];
    isLoading: boolean;
    onClose: () => void;
    onSelectApplication: (application: ApplicationDetail) => void;
}

export default function ApplicationsListModal({
    isOpen,
    applications,
    isLoading,
    onClose,
    onSelectApplication
}: ApplicationsListModalProps) {
    if (!isOpen) return null;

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
                    <h2 className="text-2xl font-bold text-slate-900">
                        Hồ sơ ứng tuyển ({applications.length})
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 text-2xl font-bold"
                    >
                        ×
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-8">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-orange-500"></div>
                    </div>
                ) : applications.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-6 text-center text-slate-600">
                        <p>Chưa có ứng viên nào nộp hồ sơ</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {applications.map((application) => (
                            <div
                                key={application._id}
                                className="rounded-lg border border-slate-200 bg-slate-50 p-4 hover:border-orange-300 hover:shadow-sm transition cursor-pointer"
                                onClick={() => onSelectApplication(application)}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-slate-900">{application.fullName}</h3>
                                        <p className="text-sm text-slate-600">{application.email}</p>
                                        <p className="text-sm text-slate-600">{application.phoneNumber}</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(application.status)}`}>
                                            {getStatusLabel(application.status)}
                                        </span>
                                        <p className="text-xs text-slate-500">
                                            {new Date(application.createdAt).toLocaleDateString('vi-VN')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="mt-6 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
}
