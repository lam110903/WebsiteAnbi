'use client';
import React, { useEffect, useState } from 'react';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import SidebarUser from "../../components/ui/Slidebar user";
import { getPaymentMethodLabel } from '@/lib/paymentMethodUtils';

interface Transaction {
    _id: string;
    orderCode: string | number;
    amount: number;
    status: 'pending' | 'success' | 'failed';
    type: string;
    coin: number;
    createdAt: string;
    updatedAt: string;
}

function TransactionsPage() {
    const { user, loading: authLoading } = useFirebaseAuth();
    const userId = user?.uid;
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchTransactions = async (pageNum: number = 1) => {
        if (!userId) return;
        try {
            setLoading(true);
            setError('');
            const params = new URLSearchParams();
            params.append('userId', userId);
            params.append('page', pageNum.toString());
            params.append('limit', '10');
            if (searchQuery) params.append('search', searchQuery);

            const res = await fetch(`/api/topup/history?${params.toString()}`);
            const data = await res.json();
            if (data.success) {
                setTransactions(data.data || []);
                setTotalPages(data.pagination?.pages || 1);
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
        if (authLoading) {
            return;
        }

        if (!userId) {
            setError('Vui lòng đăng nhập để xem lịch sử giao dịch');
            setLoading(false);
            return;
        }

        fetchTransactions(1);
    }, [userId, authLoading, searchQuery]);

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

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Header />
            <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Sidebar */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-20">
                            <SidebarUser activeItem="topup" />
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="lg:col-span-3">
                        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">Lịch sử giao dịch</h1>
                            <p className="text-gray-600">Xem tất cả các giao dịch nạp tiền của bạn</p>
                        </div>

                        {/* Search */}
                        {!loading && !error && (
                            <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm theo mã giao dịch hoặc trạng thái..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        )}

                        {loading ? (
                            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                                <div className="inline-block">
                                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                                </div>
                                <p className="text-gray-600 mt-4">Đang tải lịch sử giao dịch...</p>
                            </div>
                        ) : error ? (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                                <p className="text-red-700 font-semibold">{error}</p>
                            </div>
                        ) : transactions.length === 0 ? (
                            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p className="text-gray-600 font-medium">Chưa có giao dịch nào</p>
                                <p className="text-gray-500 text-sm mt-2">Bắt đầu nạp tiền vào tài khoản để xem lịch sử giao dịch</p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 border-b border-gray-200">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Mã giao dịch</th>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Số tiền</th>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Coin nhận</th>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Phương thức</th>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Trạng thái</th>
                                                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Thời gian</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {transactions.map((transaction) => (
                                                <tr key={transaction._id} className="hover:bg-gray-50 transition-colors">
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
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Summary Card */}
                        {transactions.length > 0 && (
                            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-white rounded-xl shadow-sm p-6">
                                    <p className="text-gray-600 text-sm mb-2">Tổng giao dịch thành công</p>
                                    <p className="text-2xl font-bold text-green-600">
                                        {transactions.filter(t => t.status === 'success').length}
                                    </p>
                                </div>
                                <div className="bg-white rounded-xl shadow-sm p-6">
                                    <p className="text-gray-600 text-sm mb-2">Tổng số tiền nạp</p>
                                    <p className="text-2xl font-bold text-blue-600">
                                        {transactions.filter(t => t.status === 'success').reduce((sum, t) => sum + t.amount, 0).toLocaleString()} VND
                                    </p>
                                </div>
                                <div className="bg-white rounded-xl shadow-sm p-6">
                                    <p className="text-gray-600 text-sm mb-2">Tổng coin nhận được</p>
                                    <p className="text-2xl font-bold text-purple-600">
                                        {transactions.filter(t => t.status === 'success').reduce((sum, t) => sum + t.coin, 0).toLocaleString()} coin
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && transactions.length > 0 && (
                            <div className="mt-6 flex justify-center gap-2 items-center">
                                <button
                                    onClick={() => fetchTransactions(page - 1)}
                                    disabled={page === 1}
                                    className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
                                >
                                    ← Trước
                                </button>
                                <span className="text-gray-700 font-semibold px-4 py-2 bg-gray-100 rounded">
                                    Trang {page} / {totalPages}
                                </span>
                                <button
                                    onClick={() => fetchTransactions(page + 1)}
                                    disabled={page === totalPages}
                                    className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
                                >
                                    Sau →
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}

export default TransactionsPage;