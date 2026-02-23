'use client';
import React, { useEffect, useState } from 'react';
import { getPaymentMethodLabel } from '@/lib/paymentMethodUtils';

interface Transaction {
    _id: string;
    userId: string;
    email: string;
    orderCode: string | number;
    amount: number;
    status: 'pending' | 'success' | 'failed';
    type: string;
    coin: number;
    createdAt: string;
    updatedAt: string;
}

function HistoryPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const fetchTransactions = async (pageNum: number = 1) => {
        try {
            setLoading(true);
            setError('');
            const params = new URLSearchParams();
            params.append('page', pageNum.toString());
            params.append('limit', '10');
            if (statusFilter) params.append('status', statusFilter);
            if (searchQuery) params.append('search', searchQuery);

            const url = `/api/admin/topup/history?${params.toString()}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.success) {
                setTransactions(data.data || []);
                setTotalPages(data.pagination.pages);
                setPage(pageNum);
            } else {
                setError(data.error || 'Không thể tải lịch sử giao dịch');
            }
        } catch (err) {
            setError('Lỗi khi tải lịch sử giao dịch');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTransactions(1);
    }, [statusFilter, searchQuery]);

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'success':
                return <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">✓ Thành công</span>;
            case 'pending':
                return <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">⏳ Đang xử lý</span>;
            case 'failed':
                return <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">✗ Thất bại</span>;
            default:
                return <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">{status}</span>;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const handleUpdateStatus = async (id: string, newStatus: string) => {
        try {
            const res = await fetch(`/api/admin/topup/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });
            if (res.ok) {
                fetchTransactions(page);
            }
        } catch (err) {
            console.error('Error updating status:', err);
        }
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            const res = await fetch(`/api/admin/topup/${deleteId}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                setShowDeleteModal(false);
                setDeleteId(null);
                fetchTransactions(page);
            }
        } catch (err) {
            console.error('Error deleting:', err);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteId(id);
        setShowDeleteModal(true);
    };

    return (
        <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Lịch sử nạp tiền tất cả người dùng</h2>

            {/* Search and Filter */}
            <div className="mb-6 space-y-4">
                {/* Search */}
                <div>
                    <label className="block text-gray-700 font-semibold mb-2">Tìm kiếm:</label>
                    <input
                        type="text"
                        placeholder="Tìm theo email, mã giao dịch, hoặc ID người dùng..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                {/* Status Filter */}
                <div>
                    <label className="block text-gray-700 font-semibold mb-2">Lọc theo trạng thái:</label>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">Tất cả</option>
                        <option value="success">Thành công</option>
                        <option value="pending">Đang xử lý</option>
                        <option value="failed">Thất bại</option>
                    </select>
                </div>
            </div>

            {/* Delete Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
                    <div className="bg-white rounded-lg shadow-lg p-6 min-w-[320px]">
                        <h2 className="text-lg font-semibold mb-4">Xác nhận xóa giao dịch</h2>
                        <p>Bạn có chắc chắn muốn xóa giao dịch này không?</p>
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

            {/* Loading */}
            {loading ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                    <p className="text-gray-600 mt-4">Đang tải lịch sử giao dịch...</p>
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                    <p className="text-red-700 font-semibold">{error}</p>
                </div>
            ) : transactions.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-gray-600 font-medium">Không có giao dịch nào</p>
                </div>
            ) : (
                <>
                    {/* Table */}
                    <div className="overflow-x-auto mb-6">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Email</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Mã giao dịch</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Số tiền</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Coin (1 VND = 1 coin)</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Phương thức</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Trạng thái</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Thời gian</th>
                                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {transactions.map((transaction) => (
                                    <tr key={transaction._id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-blue-600 font-medium">{transaction.email}</td>
                                        <td className="px-6 py-4 text-sm font-mono text-gray-900">{transaction.orderCode}</td>
                                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">{transaction.amount.toLocaleString()} VND</td>
                                        <td className="px-6 py-4 text-sm font-semibold text-blue-600">{transaction.coin.toLocaleString()} coin</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {getPaymentMethodLabel(transaction.type) || 'Không xác định'}
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(transaction.status)}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {formatDate(transaction.createdAt)}
                                        </td>
                                        <td className="px-6 py-4 text-sm space-x-2">
                                            {transaction.status !== 'success' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(transaction._id, 'success')}
                                                    className="px-3 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded font-semibold transition-colors"
                                                    title="Xác nhận nạp thành công"
                                                >
                                                    ✓
                                                </button>
                                            )}
                                            {transaction.status !== 'failed' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(transaction._id, 'failed')}
                                                    className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded font-semibold transition-colors"
                                                    title="Hủy giao dịch"
                                                >
                                                    ✗
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(transaction._id)}
                                                className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded font-semibold transition-colors"
                                                title="Xóa giao dịch"
                                            >
                                                🗑️
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center gap-2 items-center">
                            <button
                                onClick={() => fetchTransactions(page - 1)}
                                disabled={page === 1}
                                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                ← Trước
                            </button>
                            <span className="text-gray-700 font-semibold">
                                Trang {page} / {totalPages}
                            </span>
                            <button
                                onClick={() => fetchTransactions(page + 1)}
                                disabled={page === totalPages}
                                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Sau →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default HistoryPage;