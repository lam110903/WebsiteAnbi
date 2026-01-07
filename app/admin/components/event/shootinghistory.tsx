"use client";
import React, { useState, useEffect } from 'react';
import { Search, Calendar, Trophy, Users, TrendingUp, Coins, Eye, Trash2, Download, X } from 'lucide-react';

interface SpinRecord {
    id: string;
    userEmail: string;
    userName: string;
    prizeName: string;
    prizeCode?: string;
    spinTime: Date;
    currentBalance: number;
    totalRecharged: number;
    currentSpins: number;
    totalSpins: number;
    bonusReceived: number;
}

function ShootingHistory() {
    const [records, setRecords] = useState<SpinRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDate, setFilterDate] = useState('');
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<SpinRecord | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Load data from API
    useEffect(() => {
        const loadHistory = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/admin/spin-history');
                const data = await response.json();

                if (data.success && data.records) {
                    setRecords(data.records);
                } else {
                    console.error('Failed to load history:', data.message);
                    setRecords([]);
                }
            } catch (error) {
                console.error('Error loading history:', error);
                setRecords([]);
            } finally {
                setLoading(false);
            }
        };

        loadHistory();
    }, []);

    // View detail
    const handleViewDetail = (record: SpinRecord) => {
        setSelectedRecord(record);
        setShowDetailModal(true);
    };

    // Export to PDF
    const handleExportPDF = async (record: SpinRecord) => {
        // Sử dụng dynamic import để tránh lỗi SSR
        const { jsPDF } = await import('jspdf');

        // Tạo PDF document
        const doc = new jsPDF();

        // Thiết lập font
        doc.setFontSize(16);

        // Tiêu đề
        doc.text('PHIEU THUONG VONG QUAY MAY MAN', 105, 20, { align: 'center' });

        // Đường kẻ ngang
        doc.setLineWidth(0.5);
        doc.line(20, 25, 190, 25);

        // Thông tin người chơi
        doc.setFontSize(12);
        let yPos = 35;
        doc.text('Thong tin nguoi choi:', 20, yPos);

        yPos += 8;
        doc.setFontSize(10);
        doc.text(`Ten: ${record.userName || 'N/A'}`, 25, yPos);

        yPos += 6;
        doc.text(`Email: ${record.userEmail}`, 25, yPos);

        // Thông tin giải thưởng
        yPos += 12;
        doc.setFontSize(12);
        doc.text('Giai thuong:', 20, yPos);

        yPos += 8;
        doc.setFontSize(10);
        doc.text(`Ten: ${record.prizeName}`, 25, yPos);

        if (record.prizeCode) {
            yPos += 8;
            doc.setFontSize(11);
            doc.setFont('helvetica', 'bold');
            doc.text(`Ma san pham: ${record.prizeCode}`, 25, yPos);
            doc.setFont('helvetica', 'normal');
        }

        yPos += 8;
        doc.setFontSize(10);
        doc.text(`Thoi gian quay: ${new Date(record.spinTime).toLocaleString('vi-VN')}`, 25, yPos);

        // Thông tin tài khoản
        yPos += 12;
        doc.setFontSize(12);
        doc.text('Thong tin tai khoan:', 20, yPos);

        yPos += 8;
        doc.setFontSize(10);
        doc.text(`So du hien tai: ${record.currentBalance.toLocaleString()}d`, 25, yPos);

        yPos += 6;
        doc.text(`Da nap: ${record.totalRecharged.toLocaleString()}d`, 25, yPos);

        yPos += 6;
        doc.text(`Luot quay hien tai: ${Math.floor(record.currentBalance / 50)}`, 25, yPos);

        yPos += 6;
        doc.text(`Tong so lan da quay: ${record.totalSpins}`, 25, yPos);

        if (record.bonusReceived > 0) {
            yPos += 8;
            doc.setFontSize(11);
            doc.setTextColor(0, 128, 0);
            doc.text(`Tien thuong nhan duoc: +${record.bonusReceived.toLocaleString()}d`, 25, yPos);
            doc.setTextColor(0, 0, 0);
        }

        // Đường kẻ ngang cuối
        yPos += 12;
        doc.line(20, yPos, 190, yPos);

        // Footer
        yPos += 8;
        doc.setFontSize(10);
        doc.text('Anbi Lucky - He thong vong quay may man', 105, yPos, { align: 'center' });

        // Lưu PDF
        doc.save(`phieu-thuong-${record.id}.pdf`);
    };

    // Delete record
    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc muốn xóa bản ghi này?')) return;

        try {
            const response = await fetch(`/api/admin/spin-history?id=${id}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                setRecords(records.filter(r => r.id !== id));
                alert('Xóa thành công!');
            } else {
                alert('Lỗi khi xóa: ' + data.message);
            }
        } catch (error) {
            console.error('Error deleting record:', error);
            alert('Lỗi khi xóa bản ghi!');
        }
    };

    // Filter records
    const filteredRecords = records.filter(record => {
        const matchSearch = record.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
            record.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            record.prizeName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchDate = !filterDate ||
            new Date(record.spinTime).toISOString().split('T')[0] === filterDate;

        return matchSearch && matchDate;
    });

    // Pagination
    const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedRecords = filteredRecords.slice(startIndex, endIndex);

    // Reset to page 1 when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterDate]);

    return (
        <div className="p-4 md:p-6 lg:p-8 bg-gray-50 min-h-screen">
            <div className="max-w-[1600px] mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-3">
                                <Trophy className="text-orange-500" size={32} />
                                Lịch Sử Quay Thưởng
                            </h1>
                            <p className="text-sm text-gray-600 mt-1">
                                Theo dõi chi tiết lịch sử quay của người dùng
                            </p>
                        </div>

                        {/* Stats Summary */}
                        <div className="flex gap-4">
                            <div className="bg-blue-50 px-4 py-2 rounded-lg">
                                <p className="text-xs text-blue-600 font-semibold">Tổng lượt quay</p>
                                <p className="text-xl font-black text-blue-700">{records.reduce((sum, r) => sum + r.totalSpins, 0)}</p>
                            </div>
                            <div className="bg-green-50 px-4 py-2 rounded-lg">
                                <p className="text-xs text-green-600 font-semibold">Người chơi</p>
                                <p className="text-xl font-black text-green-700">{new Set(records.map(r => r.userEmail)).size}</p>
                            </div>
                        </div>
                    </div>

                    {/* Search and Filter */}
                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="Tìm theo email, tên hoặc giải thưởng..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
                            />
                        </div>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="date"
                                value={filterDate}
                                onChange={(e) => setFilterDate(e.target.value)}
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
                            />
                        </div>
                        {(searchTerm || filterDate) && (
                            <button
                                onClick={() => { setSearchTerm(''); setFilterDate(''); }}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    {loading ? (
                        <div className="p-12 text-center">
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-orange-500"></div>
                            <p className="mt-4 text-gray-600">Đang tải dữ liệu...</p>
                        </div>
                    ) : filteredRecords.length === 0 ? (
                        <div className="p-12 text-center">
                            <Trophy className="mx-auto text-gray-300" size={64} />
                            <p className="mt-4 text-gray-600 text-lg">Không tìm thấy dữ liệu</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-sm font-bold">
                                            <div className="flex items-center gap-2">
                                                <Users size={16} />
                                                Tài khoản
                                            </div>
                                        </th>
                                        <th className="px-4 py-3 text-left text-sm font-bold">
                                            <div className="flex items-center gap-2">
                                                <Trophy size={16} />
                                                Giải thưởng
                                            </div>
                                        </th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">Số dư hiện tại</th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">Đã nạp</th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">Lượt quay</th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">Đã quay</th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">
                                            <div className="flex items-center justify-center gap-1">
                                                <Coins size={16} />
                                                Thưởng thêm
                                            </div>
                                        </th>
                                        <th className="px-4 py-3 text-center text-sm font-bold">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {paginatedRecords.map((record) => (
                                        <tr key={record.id} className="hover:bg-orange-50 transition-colors">
                                            {/* Tài khoản */}
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 text-white rounded-full font-bold text-sm">
                                                        {record.userName.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-slate-800">{record.userName}</p>
                                                        <p className="text-xs text-gray-500">{record.userEmail}</p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Giải thưởng */}
                                            <td className="px-4 py-4">
                                                <div>
                                                    <p className="font-bold text-slate-800">{record.prizeName}</p>
                                                    {record.prizeCode && (
                                                        <p className="text-xs font-mono text-purple-600 bg-purple-50 inline-block px-2 py-1 rounded mt-1">
                                                            {record.prizeCode}
                                                        </p>
                                                    )}
                                                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                                        <Calendar size={12} />
                                                        {new Date(record.spinTime).toLocaleString('vi-VN')}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Số dư hiện tại */}
                                            <td className="px-4 py-4 text-center">
                                                <span className="font-bold text-green-600">
                                                    {record.currentBalance.toLocaleString()}đ
                                                </span>
                                            </td>

                                            {/* Đã nạp */}
                                            <td className="px-4 py-4 text-center">
                                                <span className="font-semibold text-blue-600">
                                                    {record.totalRecharged.toLocaleString()}đ
                                                </span>
                                            </td>

                                            {/* Lượt quay hiện tại */}
                                            <td className="px-4 py-4 text-center">
                                                <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 px-3 py-1 rounded-full font-bold text-sm">
                                                    <TrendingUp size={14} />
                                                    {Math.floor(record.currentBalance / 50)}
                                                </span>
                                            </td>

                                            {/* Đã quay */}
                                            <td className="px-4 py-4 text-center">
                                                <span className="font-semibold text-slate-600">
                                                    {record.totalSpins} lần
                                                </span>
                                            </td>

                                            {/* Thưởng thêm */}
                                            <td className="px-4 py-4 text-center">
                                                {record.bonusReceived > 0 ? (
                                                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold text-sm">
                                                        +{record.bonusReceived.toLocaleString()}đ
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">-</span>
                                                )}
                                            </td>

                                            {/* Thao tác */}
                                            <td className="px-4 py-4">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleViewDetail(record)}
                                                        className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleExportPDF(record)}
                                                        className="p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                                        title="Xuất PDF"
                                                    >
                                                        <Download size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(record.id)}
                                                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                                        title="Xóa"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {filteredRecords.length > 0 && (
                    <div className="mt-6 flex justify-between items-center bg-white rounded-lg px-6 py-4 shadow-sm">
                        <p className="text-sm text-gray-600">
                            Hiển thị <span className="font-bold">{startIndex + 1}-{Math.min(endIndex, filteredRecords.length)}</span> trong tổng số <span className="font-bold">{filteredRecords.length}</span> kết quả
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={currentPage === 1}
                            >
                                Trước
                            </button>
                            {[...Array(totalPages)].map((_, i) => {
                                const page = i + 1;
                                // Show first page, last page, current page and adjacent pages
                                if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                                    return (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`px-4 py-2 rounded-lg transition-colors font-semibold text-sm ${currentPage === page
                                                    ? 'bg-orange-500 text-white'
                                                    : 'border border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    );
                                } else if (page === currentPage - 2 || page === currentPage + 2) {
                                    return <span key={page} className="px-2 py-2">...</span>;
                                }
                                return null;
                            })}
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={currentPage === totalPages}
                            >
                                Sau
                            </button>
                        </div>
                    </div>
                )}

                {/* Detail Modal */}
                {showDetailModal && selectedRecord && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            {/* Header */}
                            <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-t-2xl text-white sticky top-0">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Trophy size={32} />
                                        <div>
                                            <h2 className="text-2xl font-black">Chi Tiết Phiếu Thưởng</h2>
                                            <p className="text-sm text-orange-100">ID: {selectedRecord.id}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowDetailModal(false)}
                                        className="p-2 hover:bg-white/20 rounded-full transition-colors"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="p-6 space-y-6">
                                {/* User Info */}
                                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <Users size={20} className="text-blue-600" />
                                        Thông Tin Người Chơi
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-sm text-slate-600 mb-1">Tên</p>
                                            <p className="font-bold text-slate-800">{selectedRecord.userName}</p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-slate-600 mb-1">Email</p>
                                            <p className="font-semibold text-blue-600 text-sm">{selectedRecord.userEmail}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Prize Info */}
                                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <Trophy size={20} className="text-purple-600" />
                                        Thông Tin Giải Thưởng
                                    </h3>
                                    <div className="space-y-3">
                                        <div>
                                            <p className="text-sm text-slate-600 mb-1">Tên giải thưởng</p>
                                            <p className="font-bold text-xl text-slate-800">{selectedRecord.prizeName}</p>
                                        </div>
                                        {selectedRecord.prizeCode && (
                                            <div>
                                                <p className="text-sm text-slate-600 mb-1">Mã sản phẩm</p>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-mono text-lg font-bold text-purple-600 bg-purple-200 px-4 py-2 rounded-lg inline-block">
                                                        {selectedRecord.prizeCode}
                                                    </p>
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(selectedRecord.prizeCode || '');
                                                            alert('Đã copy mã!');
                                                        }}
                                                        className="px-3 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors text-sm font-semibold"
                                                    >
                                                        Copy
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                        <div>
                                            <p className="text-sm text-slate-600 mb-1">Thời gian quay</p>
                                            <p className="font-semibold text-slate-800 flex items-center gap-2">
                                                <Calendar size={16} />
                                                {new Date(selectedRecord.spinTime).toLocaleString('vi-VN', {
                                                    dateStyle: 'full',
                                                    timeStyle: 'medium'
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Account Info */}
                                <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <Coins size={20} className="text-green-600" />
                                        Thông Tin Tài Khoản
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-white p-4 rounded-lg">
                                            <p className="text-sm text-slate-600 mb-1">Số dư hiện tại</p>
                                            <p className="font-bold text-xl text-green-600">{selectedRecord.currentBalance.toLocaleString()}đ</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg">
                                            <p className="text-sm text-slate-600 mb-1">Đã nạp</p>
                                            <p className="font-bold text-xl text-blue-600">{selectedRecord.totalRecharged.toLocaleString()}đ</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg">
                                            <p className="text-sm text-slate-600 mb-1">Lượt quay hiện tại</p>
                                            <p className="font-bold text-xl text-orange-600">{Math.floor(selectedRecord.currentBalance / 50)}</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg">
                                            <p className="text-sm text-slate-600 mb-1">Đã quay</p>
                                            <p className="font-bold text-xl text-slate-700">{selectedRecord.totalSpins} lần</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bonus Info */}
                                {selectedRecord.bonusReceived > 0 && (
                                    <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 rounded-xl border-2 border-yellow-300">
                                        <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
                                            🎁 Tiền Thưởng Đặc Biệt
                                        </h3>
                                        <p className="text-3xl font-black text-yellow-700">
                                            +{selectedRecord.bonusReceived.toLocaleString()}đ
                                        </p>
                                        <p className="text-sm text-slate-600 mt-1">Đã được cộng vào tài khoản</p>
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="p-6 bg-gray-50 rounded-b-2xl flex gap-3">
                                <button
                                    onClick={() => handleExportPDF(selectedRecord)}
                                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all font-bold shadow-lg"
                                >
                                    <Download size={20} />
                                    Xuất Phiếu Thưởng
                                </button>
                                <button
                                    onClick={() => setShowDetailModal(false)}
                                    className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors font-bold"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default ShootingHistory;