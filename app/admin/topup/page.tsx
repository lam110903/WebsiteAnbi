'use client';
import React, { useState } from 'react';
import HistoryPage from '../components/transactions/history';

interface Topup {
    _id?: string;
    amount: number;
    serial: string;
    code: string;
    createdAt?: string;
    status?: string;
    userId?: string;
    email?: string;
}
function TopupPage() {
    const [topups, setTopups] = useState<Topup[]>([]);
    const [loading, setLoading] = useState(true);
    // Lưu trạng thái đã sao chép cho từng trường (serial/code) theo id
    const [copied, setCopied] = useState<{ [key: string]: 'serial' | 'code' | null }>({});
    // Modal xác nhận xóa
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // Đưa fetchTopups ra ngoài để có thể gọi lại sau thao tác
    const fetchTopups = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/topup');
            const data = await res.json();
            setTopups(data.topups || []);
        } catch {
            setTopups([]);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchTopups();
    }, []);

    // Hàm sao chép clipboard và hiển thị trạng thái
    const copyToClipboard = (id: string, type: 'serial' | 'code', text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(prev => ({ ...prev, [id]: type }));
        setTimeout(() => {
            setCopied(prev => ({ ...prev, [id]: null }));
        }, 1500);
    };

    // Hàm xử lý xác nhận trạng thái
    const handleUpdateStatus = async (id: string, status: string) => {
        await fetch(`/api/admin/topup/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        // Nếu xác nhận nạp thành công thì gửi email
        if (status === 'success') {
            try {
                await fetch(`/api/admin/topup/${id}/send-email`, { method: 'POST' });
            } catch {
                // Có thể log lỗi hoặc hiển thị thông báo nếu cần
            }
        }
        // Sau khi cập nhật trạng thái, reload lại danh sách từ server
        fetchTopups();
    };


    // Hàm gọi API xóa
    const confirmDelete = async () => {
        if (!deleteId) return;
        await fetch(`/api/admin/topup/${deleteId}`, { method: 'DELETE' });
        setShowDeleteModal(false);
        setDeleteId(null);
        fetchTopups();
    };

    // Khi nhấn nút xóa
    const handleDelete = (id: string) => {
        setDeleteId(id);
        setShowDeleteModal(true);
    };

    return (
        <div className="max-w-5xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Danh sách thẻ Viettel đã gửi</h1>
            {/* Modal xác nhận xóa */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                    <div className="bg-white rounded-lg shadow-lg p-6 min-w-[320px]">
                        <h2 className="text-lg font-semibold mb-4">Xác nhận xóa thẻ</h2>
                        <p>Bạn có chắc chắn muốn xóa thẻ này không?</p>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800"
                                onClick={() => { setShowDeleteModal(false); setDeleteId(null); }}
                            >
                                Hủy
                            </button>
                            <button
                                className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white font-semibold"
                                onClick={confirmDelete}
                            >
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {loading ? (
                <div>Đang tải...</div>
            ) : topups.length === 0 ? (
                <div>Không có dữ liệu.</div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full border border-gray-200 rounded-xl text-sm">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="p-2 border">Gmail đã gửi</th>
                                <th className="p-2 border">Mệnh giá thẻ</th>
                                <th className="p-2 border">Số tiền nhận</th>
                                <th className="p-2 border">Mã serial</th>
                                <th className="p-2 border">Mã thẻ</th>
                                <th className="p-2 border">Ngày gửi</th>
                                <th className="p-2 border">Trạng thái</th>
                                <th className="p-2 border">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topups.map((item, idx) => (
                                <tr key={item._id || idx} className="odd:bg-white even:bg-gray-50">
                                    <td className="p-2 border text-xs text-blue-700">{item.email && item.email.trim() !== '' ? item.email : 'Không có gmail'}</td>
                                    <td className="p-2 border text-right">{Number(item.amount).toLocaleString()}đ</td>
                                    <td className="p-2 border text-right">{(Number(item.amount) * 0.7).toLocaleString()}đ</td>
                                    <td className="p-2 border">
                                        {item.serial}
                                        <button
                                            className="ml-2 text-blue-600 hover:underline"
                                            title="Sao chép"
                                            onClick={() => copyToClipboard(item._id || String(idx), 'serial', item.serial)}
                                            disabled={copied[item._id || String(idx)] === 'serial'}
                                        >
                                            {copied[item._id || String(idx)] === 'serial' ? 'Đã sao chép' : 'Sao chép'}
                                        </button>
                                    </td>
                                    <td className="p-2 border">
                                        {item.code}
                                        <button
                                            className="ml-2 text-blue-600 hover:underline"
                                            title="Sao chép"
                                            onClick={() => copyToClipboard(item._id || String(idx), 'code', item.code)}
                                            disabled={copied[item._id || String(idx)] === 'code'}
                                        >
                                            {copied[item._id || String(idx)] === 'code' ? 'Đã sao chép' : 'Sao chép'}
                                        </button>
                                    </td>
                                    <td className="p-2 border text-center">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</td>
                                    <td className="p-2 border text-center">
                                        {item.status === 'success' && <span className="text-green-600 font-semibold">Đã nạp</span>}
                                        {item.status === 'failed' && <span className="text-red-600 font-semibold">Thẻ lỗi</span>}
                                        {!item.status || item.status === 'pending' ? <span className="text-yellow-600 font-semibold">Chờ xử lý</span> : null}
                                    </td>
                                    <td className="p-2 border text-center space-x-1">
                                        <button className="px-2 py-1 bg-green-100 hover:bg-green-200 rounded text-green-700 font-semibold" onClick={() => handleUpdateStatus(item._id!, 'success')}>Xác nhận nạp</button>
                                        <button className="px-2 py-1 bg-red-100 hover:bg-red-200 rounded text-red-700 font-semibold" onClick={() => handleUpdateStatus(item._id!, 'failed')}>Thẻ lỗi</button>
                                        <button className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700 font-semibold" onClick={() => handleDelete(item._id!)}>Xóa</button>
                                    </td>
                                </tr>

                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <div className="mt-8">
                <HistoryPage />
            </div>


        </div>

    );
}
export default TopupPage;