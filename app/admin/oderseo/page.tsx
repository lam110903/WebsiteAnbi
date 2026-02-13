'use client';
import React, { useState, useEffect } from 'react';
import {
    Search,
    Download,
    Eye,
    Trash2,
    Loader
} from 'lucide-react';

interface SEOOrder {
    _id?: string;
    id?: string;
    fullName: string;
    email: string;
    phone: string;
    company?: string;
    website?: string;
    message?: string;
    packageName: string;
    packagePrice: string;
    status?: 'pending' | 'completed' | 'cancelled';
    createdAt: string;
    expiryDate?: string;
}

function OderSEOPage() {
    const [orders, setOrders] = useState<SEOOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [selectedOrder, setSelectedOrder] = useState<SEOOrder | null>(null);
    const [showDetail, setShowDetail] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Fetch SEO package registrations from database
    const fetchOrders = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/service-packages', {
                method: 'GET',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': 'no-cache'
                }
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(
                    errorData.error ||
                    `Lỗi ${res.status}: ${res.statusText || 'Không thể lấy dữ liệu đăng ký gói SEO'}`
                );
            }

            const data = await res.json();
            console.log('✅ API Response:', data);

            // Handle multiple response formats
            let registrations: Record<string, unknown>[] = [];
            if (Array.isArray(data)) {
                registrations = data;
            } else if (data.success && data.data && Array.isArray(data.data)) {
                registrations = data.data;
            } else if (data.data && Array.isArray(data.data)) {
                registrations = data.data;
            } else if (data.registrations && Array.isArray(data.registrations)) {
                registrations = data.registrations;
            }

            if (registrations.length > 0) {
                // Transform database records to match UI expectations
                const transformedOrders = registrations.map((reg: Record<string, unknown>) => {
                    const status = (
                        (typeof reg.status === 'string' &&
                            ['pending', 'completed', 'cancelled'].includes(reg.status))
                            ? reg.status
                            : 'pending'
                    ) as 'pending' | 'completed' | 'cancelled';

                    return {
                        _id: String(reg._id || reg.id || ''),
                        id: String(reg._id || reg.id || ''),
                        fullName: String(reg.fullName || ''),
                        email: String(reg.email || ''),
                        phone: String(reg.phone || ''),
                        company: String(reg.company || ''),
                        website: String(reg.website || ''),
                        message: String(reg.message || ''),
                        packageName: String(reg.packageName || ''),
                        packagePrice: String(reg.packagePrice || ''),
                        status,
                        createdAt: String(reg.createdAt || new Date().toISOString()),
                        expiryDate: reg.expiryDate ? String(reg.expiryDate) : undefined
                    };
                });

                setOrders(transformedOrders);
                console.log(`✅ Đã tải ${transformedOrders.length} bản ghi từ database`);
                setError('');
            } else {
                console.log('ℹ️ Không có dữ liệu từ API');
                setOrders([]);
            }
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Không xác định';
            console.error('❌ Error fetching SEO registrations:', errorMsg);
            setError(`Lỗi: ${errorMsg}. Sử dụng dữ liệu mẫu.`);
            // Fallback to mock data
            setOrders(mockSEOOrders);
        } finally {
            if (showLoading) setLoading(false);
            setIsRefreshing(false);
        }
    };

    // Fetch on component mount
    useEffect(() => {
        fetchOrders();
    }, []);

    // Refresh data handler
    const handleRefresh = async () => {
        setIsRefreshing(true);
        await fetchOrders(false);
    };

    // Update status handler
    const handleStatusUpdate = async (orderId: string, newStatus: 'pending' | 'completed' | 'cancelled') => {
        try {
            const res = await fetch(`/api/service-packages/${orderId}`, {
                method: 'PATCH',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus })
            });

            if (res.ok) {
                const result = await res.json();
                // Update local state
                setOrders(orders.map(o =>
                    (o._id || o.id) === orderId
                        ? { ...o, status: newStatus }
                        : o
                ));
                if (selectedOrder && (selectedOrder._id || selectedOrder.id) === orderId) {
                    setSelectedOrder({ ...selectedOrder, status: newStatus });
                }
                alert('✅ ' + (result.message || 'Cập nhật trạng thái thành công'));
                console.log('✅ Updated order status:', orderId, newStatus);
            } else {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || `Lỗi ${res.status} khi cập nhật`);
            }
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Không xác định';
            console.log('❌ Error updating order status:', errorMsg);
            alert('❌ ' + errorMsg);
        }
    };

    // Delete order handler
    const handleDelete = async (orderId: string) => {
        if (!orderId) {
            alert('❌ Không thể xóa: ID không hợp lệ');
            return;
        }

        if (!confirm('🗑️ Bạn có chắc muốn xóa đơn hàng này? Hành động này không thể hoàn tác.')) {
            return;
        }

        try {
            const res = await fetch(`/api/service-packages/${orderId}`, {
                method: 'DELETE',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (res.ok) {
                const result = await res.json();
                setOrders(orders.filter(o => (o._id || o.id) !== orderId));
                alert('✅ ' + (result.message || 'Xóa đơn hàng thành công'));
                console.log('✅ Deleted order:', orderId);
            } else {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || `Lỗi ${res.status} khi xóa`);
            }
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : 'Không xác định';
            console.log('❌ Error deleting order:', errorMsg);
            alert('❌ ' + errorMsg);
        }
    };

    // Filter and search
    const filteredOrders = orders.filter(order => {
        const matchesSearch =
            order.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.packageName?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = filterStatus === 'all' || order.status === filterStatus;

        return matchesSearch && matchesStatus;
    });



    const formatCurrency = (amount: number | string) => {
        if (typeof amount === 'string') {
            return amount;
        }
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN');
    };

    return (
        <div className="w-full bg-gray-50 min-h-screen p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8 flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            Quản Lý Đơn Hàng SEO
                        </h1>
                        <p className="text-gray-600">
                            Theo dõi và quản lý các đơn đăng ký gói SEO của người dùng
                        </p>
                    </div>
                    <button
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Làm mới dữ liệu"
                    >
                        <svg
                            className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                        </svg>
                        {isRefreshing ? 'Đang tải...' : 'Làm mới'}
                    </button>
                </div>

                {/* Stats Section */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow p-4">
                        <p className="text-gray-600 text-sm font-medium">Tổng đơn hàng</p>
                        <p className="text-2xl font-bold text-gray-900">{orders.length}</p>
                    </div>
                    <div className="bg-white rounded-lg shadow p-4">
                        <p className="text-gray-600 text-sm font-medium">Đã xử lý</p>
                        <p className="text-2xl font-bold text-green-600">
                            {orders.filter(o => o.status === 'completed').length}
                        </p>
                    </div>
                    <div className="bg-white rounded-lg shadow p-4">
                        <p className="text-gray-600 text-sm font-medium">Chờ xử lý</p>
                        <p className="text-2xl font-bold text-yellow-600">
                            {orders.filter(o => o.status === 'pending').length}
                        </p>
                    </div>
                    <div className="bg-white rounded-lg shadow p-4">
                        <p className="text-gray-600 text-sm font-medium">Tổng doanh thu</p>
                        <p className="text-2xl font-bold text-blue-600">
                            {formatCurrency(orders.reduce((sum, o) => {
                                const price = typeof o.packagePrice === 'string' ?
                                    parseInt(o.packagePrice.replace(/[^0-9]/g, '')) || 0 : 0;
                                return sum + price;
                            }, 0))}
                        </p>
                    </div>
                </div>

                {/* Filters & Search */}
                <div className="bg-white rounded-lg shadow p-4 mb-6">
                    {error && (
                        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <p className="text-sm text-yellow-800">
                                ⚠️ {error} (Hiển thị dữ liệu mẫu)
                            </p>
                        </div>
                    )}
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm theo tên, email, số điện thoại hoặc gói..."
                                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <select
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="pending">Đang xử lý</option>
                            <option value="completed">Đã xử lý</option>
                            <option value="cancelled">Đã hủy</option>
                        </select>
                        <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition" title="Xuất dữ liệu">
                            <Download size={20} />
                            Xuất
                        </button>
                    </div>
                    <div className="mt-3 text-sm text-gray-600">
                        <p>📊 Tổng: <span className="font-semibold">{filteredOrders.length}</span> / {orders.length} bản ghi</p>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader size={32} className="text-blue-600 animate-spin" />
                        </div>
                    ) : error ? (
                        <div className="p-6 text-center text-red-600">
                            {error}
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="p-6 text-center text-gray-500">
                            Không tìm thấy đơn hàng SEO nào
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Tên người dùng / Email
                                        </th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Số điện thoại
                                        </th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Gói dịch vụ
                                        </th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Giá
                                        </th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Ngày đăng ký
                                        </th>
                                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                                            Trạng thái
                                        </th>
                                        <th className="px-6 py-3 text-center text-sm font-semibold text-gray-900">
                                            Hành động
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOrders.map((order, index) => (
                                        <tr
                                            key={order._id || order.id}
                                            className={`border-b border-gray-200 hover:bg-gray-50 transition ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                                }`}
                                        >
                                            <td className="px-6 py-4">
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {order.fullName || 'Không xác định'}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        {order.email || 'N/A'}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-gray-900 font-medium">
                                                    {order.phone || 'N/A'}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-gray-900 font-medium">
                                                    {order.packageName}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="font-semibold text-blue-600">
                                                    {formatCurrency(order.packagePrice)}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-gray-900">
                                                    {formatDate(order.createdAt)}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                                    order.status === 'completed' ? 'bg-green-100 text-green-800' :
                                                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                                            'bg-gray-100 text-gray-800'
                                                    }`}>
                                                    {order.status === 'pending' ? 'Đang xử lý' :
                                                        order.status === 'completed' ? 'Đã xử lý' :
                                                            order.status === 'cancelled' ? 'Đã hủy' :
                                                                'Không xác định'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => {
                                                            setSelectedOrder(order);
                                                            setShowDetail(true);
                                                        }}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(order._id || order.id || '')}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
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

                {/* Detail Modal */}
                {showDetail && selectedOrder && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-96 overflow-y-auto">
                            <div className="p-6">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                                    Chi tiết đăng ký gói SEO
                                </h2>

                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Họ tên</p>
                                        <p className="text-gray-900">{selectedOrder.fullName}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Email</p>
                                        <p className="text-gray-900">{selectedOrder.email}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Số điện thoại</p>
                                        <p className="text-gray-900">{selectedOrder.phone}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Gói dịch vụ</p>
                                        <p className="text-gray-900">{selectedOrder.packageName}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Giá</p>
                                        <p className="font-semibold text-blue-600">
                                            {formatCurrency(selectedOrder.packagePrice)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600 font-medium">Ngày đăng ký</p>
                                        <p className="text-gray-900">{formatDate(selectedOrder.createdAt)}</p>
                                    </div>
                                    {selectedOrder.company && (
                                        <div>
                                            <p className="text-sm text-gray-600 font-medium">Công ty / Cơ quan</p>
                                            <p className="text-gray-900">{selectedOrder.company}</p>
                                        </div>
                                    )}
                                    {selectedOrder.website && (
                                        <div>
                                            <p className="text-sm text-gray-600 font-medium">Website</p>
                                            <p className="text-gray-900">
                                                <a href={selectedOrder.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                    {selectedOrder.website}
                                                </a>
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {selectedOrder.message && (
                                    <div className="mb-6">
                                        <p className="text-sm text-gray-600 font-medium mb-2">Ghi chú / Yêu cầu</p>
                                        <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedOrder.message}</p>
                                    </div>
                                )}

                                {/* Status Update Section */}
                                <div className="mb-6 border-t pt-6">
                                    <p className="text-sm text-gray-600 font-medium mb-3">Cập nhật trạng thái:</p>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => handleStatusUpdate(selectedOrder._id || selectedOrder.id || '', 'pending')}
                                            className={`px-4 py-2 rounded-lg font-medium transition ${selectedOrder.status === 'pending'
                                                ? 'bg-yellow-500 text-white'
                                                : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                                                }`}
                                        >
                                            Đang xử lý
                                        </button>
                                        <button
                                            onClick={() => handleStatusUpdate(selectedOrder._id || selectedOrder.id || '', 'completed')}
                                            className={`px-4 py-2 rounded-lg font-medium transition ${selectedOrder.status === 'completed'
                                                ? 'bg-green-500 text-white'
                                                : 'bg-green-100 text-green-800 hover:bg-green-200'
                                                }`}
                                        >
                                            Đã xử lý
                                        </button>
                                        <button
                                            onClick={() => handleStatusUpdate(selectedOrder._id || selectedOrder.id || '', 'cancelled')}
                                            className={`px-4 py-2 rounded-lg font-medium transition ${selectedOrder.status === 'cancelled'
                                                ? 'bg-red-500 text-white'
                                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                                                }`}
                                        >
                                            Đã hủy
                                        </button>
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => setShowDetail(false)}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900 hover:bg-gray-50 transition"
                                    >
                                        Đóng
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Mock data for demonstration
const mockSEOOrders: SEOOrder[] = [
    {
        _id: '1',
        fullName: 'Nguyễn Văn A',
        email: 'nguyenvana@example.com',
        phone: '0901234567',
        company: 'Công ty ABC',
        website: 'https://abc.com',
        message: 'Muốn tối ưu hóa SEO cho trang web',
        packageName: 'Gói SEO Basic',
        packagePrice: '5,000,000 VND',
        status: 'pending',
        createdAt: '2024-01-15'
    },
    {
        _id: '2',
        fullName: 'Trần Thị B',
        email: 'tranthib@example.com',
        phone: '0902345678',
        company: 'Công ty XYZ',
        website: 'https://xyz.com',
        message: 'Cần tăng thứ hạng Google',
        packageName: 'Gói SEO Professional',
        packagePrice: '10,000,000 VND',
        status: 'pending',
        createdAt: '2024-02-01'
    },
    {
        _id: '3',
        fullName: 'Lê Văn C',
        email: 'levanc@example.com',
        phone: '0903456789',
        company: 'Công ty DEF',
        website: 'https://def.com',
        message: 'Dịch vụ SEO toàn diện cho website thương mại điện tử',
        packageName: 'Gói SEO Enterprise',
        packagePrice: 'Liên hệ',
        status: 'pending',
        createdAt: '2024-02-10'
    },
    {
        _id: '4',
        fullName: 'Phạm Văn D',
        email: 'phamvand@example.com',
        phone: '0904567890',
        company: 'Công ty GHI',
        website: 'https://ghi.com',
        message: 'Cần tối ưu hóa từ khóa cụ thể',
        packageName: 'Gói SEO Basic',
        packagePrice: '5,000,000 VND',
        status: 'pending',
        createdAt: '2023-11-15'
    },
    {
        _id: '5',
        fullName: 'Hoàng Thị E',
        email: 'hoangthe@example.com',
        phone: '0905678901',
        company: 'Công ty JKL',
        website: 'https://jkl.com',
        message: 'Muốn nâng cao trực tiếp doanh số bán hàng',
        packageName: 'Gói SEO Professional',
        packagePrice: '10,000,000 VND',
        status: 'pending',
        createdAt: '2024-01-20'
    }
];

export default OderSEOPage;