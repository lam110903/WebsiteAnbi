'use client';

interface DeleteJobModalProps {
    isOpen: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function DeleteJobModal({ isOpen, onConfirm, onCancel }: DeleteJobModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="rounded-lg bg-white p-6 shadow-lg max-w-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-2">Xóa bài đăng</h3>
                <p className="text-slate-600 mb-6">
                    Bạn có chắc muốn xóa bài đăng này không? Hành động này không thể hoàn tác.
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                    >
                        Xóa
                    </button>
                </div>
            </div>
        </div>
    );
}
