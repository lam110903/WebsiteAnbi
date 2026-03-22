"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import SidebarUser from "../../components/ui/Slidebar user";
import { FaFilter, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";



const statusConfig: { [key: string]: { label: string; color: string } } = {
    pending: { label: 'Chờ xử lý', color: 'bg-yellow-100 text-yellow-700' },
    confirmed: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-700' },
    shipping: { label: 'Đang vận chuyển', color: 'bg-purple-100 text-purple-700' },
    delivered: { label: 'Đã giao hàng', color: 'bg-indigo-100 text-indigo-700' },
    paid: { label: 'Đã thanh toán', color: 'bg-green-100 text-green-700' },
    cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
};

interface OrderProduct {
    _id: string;
    name: string;
    quantity: number;
    price: number;
    category?: string;
}

interface SubmittedProduct {
    _id?: string;
    name?: string;
    title?: string;
    quantity?: number;
    price?: number;
    category?: string;
}

interface Order {
    _id: string;
    userId: string;
    date: string;
    products: OrderProduct[];
    total: number;
    status: string;
    discount?: number;
    finalTotal?: number;
    submittedProducts?: SubmittedProduct[];
    // san-pham-so single-product order shape
    productName?: string;
    productImage?: string;
    price?: number;
    quantity?: number;
    totalPrice?: number;
    discountAmount?: number;
    voucherCode?: string;
    voucherTitle?: string;
    voucher?: { code?: string; title?: string; discount?: number };
}

function OrdersPage() {
    const { user } = useFirebaseAuth();
    const router = useRouter();
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState({
        orderId: '',
        minPrice: '',
        maxPrice: '',
        fromDate: '',
        toDate: '',
        status: '', // Thêm trạng thái
    });
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    const itemsPerPage = 10;

    // Keep only orders that belong to the currently authenticated user.
    type UserLike = { uid?: string; id?: string; email?: string | null } | null;
    const filterOrdersForUser = useCallback((ordersArray: Order[] | undefined, userObj: UserLike) => {
        if (!userObj || !ordersArray) return [];
        const uid = String(userObj.uid ?? userObj?.id ?? '');
        const email = String(userObj.email ?? '').toLowerCase();

        const matchesUser = (orderRec: Record<string, unknown>) => {
            const userIdField: unknown = orderRec['userId'] ?? orderRec['user'] ?? orderRec['user_id'] ?? orderRec['customerId'] ?? orderRec['buyerId'] ?? orderRec['createdBy'];
            // check string ids
            if (typeof userIdField === 'string' && userIdField === uid) return true;
            // check object ids (Mongo style)
            if (typeof userIdField === 'object' && userIdField !== null) {
                const uRec = userIdField as Record<string, unknown>;
                if (uRec['_id'] && String(uRec['_id']) === uid) return true;
                if (uRec['id'] && String(uRec['id']) === uid) return true;
                if (uRec['uid'] && String(uRec['uid']) === uid) return true;
            }
            // try matching by various email fields if uid didn't match
            const emailFields = ['email', 'userEmail', 'buyerEmail', 'customerEmail', 'createdByEmail'];
            for (const f of emailFields) {
                const v = orderRec[f];
                if (typeof v === 'string' && email && v.toLowerCase() === email) return true;
            }
            // lastly, try some alternate id fields that might store the firebase uid
            const altIdFields = ['userUid', 'uid', 'buyerUid'];
            for (const f of altIdFields) {
                const v = orderRec[f];
                if (typeof v === 'string' && v === uid) return true;
            }
            return false;
        };

        return ordersArray.filter(o => {
            if (!o) return false;
            const rec = o as unknown as Record<string, unknown>;
            return matchesUser(rec);
        });
    }, []);
    useEffect(() => {
        if (!user) return;
        setLoading(true);
        user.getIdToken().then(async (token) => {
            try {
                const res = await fetch('/api/orders', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                if (!res.ok) {
                    throw new Error('Không thể lấy danh sách đơn hàng.');
                }
                let data;
                try {
                    data = await res.json();
                } catch {
                    throw new Error('Lỗi khi đọc dữ liệu đơn hàng.');
                }
                // Filter orders so the user only sees their own orders.
                const allOrders: Order[] = data.orders || [];
                const userOrders = filterOrdersForUser(allOrders, user);
                // If userOrders is empty but API returned orders, log some samples to help debugging
                if (allOrders.length > 0 && userOrders.length === 0) {
                    console.warn('No orders matched current user. Sample orders shapes:',
                        allOrders.slice(0, 5).map(o => {
                            try { return JSON.parse(JSON.stringify(o)); } catch { return o; }
                        })
                    );
                }
                setOrders(userOrders);
                // Log danh sách đơn hàng và userId để debug
                console.log('User:', user?.uid, 'email:', user?.email);
                console.log('All orders count:', allOrders.length, 'User orders count:', userOrders.length);
            } catch (error) {
                setOrders([]);
                let message = 'Đã xảy ra lỗi khi lấy đơn hàng.';
                if (typeof error === 'object' && error !== null && 'message' in error) {
                    message = String((error as { message?: string }).message) || message;
                }
                alert(message);
            } finally {
                setLoading(false);
            }
        });
    }, [user]);

    const parseOrderDate = (order: Order): Date | null => {
        try {
            const anyOrder = order as unknown as Record<string, unknown>;
            // common places (use bracket access + Record<string, unknown> to satisfy TypeScript)
            const candidates: unknown[] = [];
            const d1 = anyOrder['date'];
            const d2 = anyOrder['createdAt'];
            const d3 = anyOrder['created_at'];
            candidates.push(d1, d2, d3);
            if (typeof d1 === 'object' && d1 !== null) {
                const rec = d1 as Record<string, unknown>;
                const nested = rec['$date'] ?? rec['date'] ?? rec['$numberLong'];
                if (nested !== undefined) candidates.push(nested);
            }
            for (const c of candidates) {
                if (!c && c !== 0) continue;
                if (typeof c === 'number') {
                    const d = new Date(c);
                    if (!isNaN(d.getTime())) return d;
                }
                if (typeof c === 'string') {
                    const d = new Date(c);
                    if (!isNaN(d.getTime())) return d;
                }
                if (typeof c === 'object' && c !== null) {
                    // e.g. Mongo extended JSON { $date: '...' }
                    const rec2 = c as Record<string, unknown>;
                    const maybe = rec2['$date'] ?? rec2['date'] ?? rec2['$numberLong'];
                    if (maybe) {
                        const d = new Date(String(maybe));
                        if (!isNaN(d.getTime())) return d;
                    }
                }
            }
            // fallback: extract timestamp from ObjectId
            if (order._id && /^[0-9a-fA-F]{24}$/.test(order._id)) {
                const ts = parseInt(order._id.substring(0, 8), 16) * 1000;
                const d = new Date(ts);
                if (!isNaN(d.getTime())) return d;
            }
        } catch {
            // ignore
        }
        return null;
    };

    const formatOrderDate = (d?: Date | null) => {
        if (!d) return '-';
        const local = d.toLocaleString('vi-VN');
        const ms = d.getMilliseconds().toString().padStart(3, '0');
        return `${local}.${ms}`;
    };

    // Filter orders
    const filteredOrders = orders.filter(order => {
        const orderDate = parseOrderDate(order);
        if (filters.orderId && !order._id.toLowerCase().includes(filters.orderId.toLowerCase())) return false;
        if (filters.minPrice && order.total < Number(filters.minPrice)) return false;
        if (filters.maxPrice && order.total > Number(filters.maxPrice)) return false;
        if (filters.fromDate) {
            const from = new Date(filters.fromDate);
            if (!orderDate || orderDate < from) return false;
        }
        if (filters.toDate) {
            const to = new Date(filters.toDate + ' 23:59:59');
            if (!orderDate || orderDate > to) return false;
        }
        if (filters.status) {
            const filterKey = filters.status.trim().toLowerCase();
            const orderStatusRaw = (order.status || '').toString().trim();

            // Try to normalize the order status into a config key:
            // 1) if orderStatusRaw matches any key in statusConfig (case-insensitive)
            // 2) else if it matches any label in statusConfig (case-insensitive) -> use that key
            // 3) else fall back to the raw lowercased status
            const matchingKey = Object.keys(statusConfig).find(k => k.toLowerCase() === orderStatusRaw.toLowerCase());
            const matchingLabelKey = Object.entries(statusConfig).find(([, v]) => v.label.trim().toLowerCase() === orderStatusRaw.toLowerCase())?.[0];

            const normalizedKey = (matchingKey || matchingLabelKey || orderStatusRaw).toString().trim().toLowerCase();

            if (normalizedKey !== filterKey) return false;
        }
        return true;
    });

    // Pagination
    const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedOrders = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters({ ...filters, [e.target.name]: e.target.value });
        setCurrentPage(1);
    };

    const handleFilter = () => {
        setCurrentPage(1);
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    // Hiển thị mã đơn hàng ngắn gọn, dễ nhớ (ví dụ: 6 ký tự cuối, in hoa)
    const getShortOrderId = (id: string) => {
        if (!id) return '';
        return id.slice(-6).toUpperCase();
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <Header />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Sidebar */}
                    <div className="lg:w-64 flex-shrink-0">
                        <SidebarUser activeItem="orders" />
                    </div>

                    {/* Main Content */}
                    <div className="flex-1">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            {/* Title */}
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">Lịch sử đơn hàng</h1>
                            <p className="text-gray-500 mb-6">Hiển thị thông tin các sản phẩm bạn đã mua tại Anbi</p>

                            {/* Filters */}
                            <div className="flex flex-wrap gap-3 mb-6">
                                <input
                                    type="text"
                                    name="orderId"
                                    placeholder="Mã đơn hàng"
                                    value={filters.orderId}
                                    onChange={handleFilterChange}
                                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                                />
                                <input
                                    type="number"
                                    name="minPrice"
                                    placeholder="Số tiền từ"
                                    value={filters.minPrice}
                                    onChange={handleFilterChange}
                                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                                />
                                <input
                                    type="number"
                                    name="maxPrice"
                                    placeholder="Số tiền đến"
                                    value={filters.maxPrice}
                                    onChange={handleFilterChange}
                                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                                />
                                <div className="flex items-end gap-2">
                                    <div className="flex flex-col">
                                        <label className="text-xs text-gray-500 mb-1">Từ ngày</label>
                                        <input
                                            type="date"
                                            name="fromDate"
                                            value={filters.fromDate}
                                            onChange={handleFilterChange}
                                            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-xs text-gray-500 mb-1">Đến ngày</label>
                                        <input
                                            type="date"
                                            name="toDate"
                                            value={filters.toDate}
                                            onChange={handleFilterChange}
                                            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>
                                <select
                                    name="status"
                                    aria-label="Lọc trạng thái đơn hàng"
                                    value={filters.status}
                                    onChange={handleFilterChange}
                                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
                                >
                                    <option value="">Tất cả trạng thái</option>
                                    {Object.entries(statusConfig).map(([key, val]) => (
                                        <option key={key} value={key}>{val.label}</option>
                                    ))}
                                </select>
                                <button
                                    onClick={handleFilter}
                                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center gap-2 self-end"
                                >
                                    <FaFilter />
                                    Lọc
                                </button>
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200">
                                            <th className="text-left py-3 px-4 font-semibold text-gray-700">Thời gian đặt hàng</th>
                                            <th className="text-left py-3 px-4 font-semibold text-gray-700">Mã đơn hàng</th>
                                            <th className="text-left py-3 px-4 font-semibold text-gray-700">Sản phẩm</th>
                                            <th className="text-right py-3 px-4 font-semibold text-gray-700">Tổng tiền</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">Trạng thái</th>
                                            <th className="text-center py-3 px-4 font-semibold text-gray-700">Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? (
                                            <tr>
                                                <td colSpan={6} className="py-8 text-center text-gray-500">Đang tải...</td>
                                            </tr>
                                        ) : paginatedOrders.length > 0 ? (
                                            paginatedOrders.map((order) => {
                                                // detect MMO / digital orders (same logic used below)
                                                const productsForDetect: SubmittedProduct[] = (order.products && order.products.length > 0)
                                                    ? order.products
                                                    : (Array.isArray(order.submittedProducts) ? order.submittedProducts : []);
                                                const hasDigitalCategory = productsForDetect.some(p => !!p.category && String(p.category).toLowerCase().includes('san-pham'))
                                                    || productsForDetect.some(p => !!p.category && String(p.category).toLowerCase().includes('mmo'));
                                                const isDigital = Boolean(order.productName) || hasDigitalCategory;
                                                const detailPath = isDigital ? `/user/digital/${order._id}` : `/user/orders/${order._id}`;

                                                return (
                                                    <tr key={order._id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                                                        <td className="py-4 px-4 text-gray-600">{formatOrderDate(parseOrderDate(order))}</td>
                                                        <td className="py-4 px-4 text-blue-600 font-medium cursor-pointer underline" onClick={() => router.push(detailPath)}>{getShortOrderId(order._id)}</td>
                                                        <td className="py-4 px-4 text-gray-800">
                                                            {(() => {
                                                                const prodList: SubmittedProduct[] = (order.products && order.products.length > 0)
                                                                    ? order.products
                                                                    : (Array.isArray(order.submittedProducts) && order.submittedProducts.length > 0)
                                                                        ? order.submittedProducts
                                                                        : [];
                                                                if (prodList.length > 0) {
                                                                    return prodList.map((p: SubmittedProduct) => `${p.name || p.title || ''} (x${Number(p.quantity || 1)})`).join(', ');
                                                                }
                                                                // fallback for single-product MMO orders
                                                                if (order.productName) {
                                                                    return `${order.productName} (x${Number(order.quantity || 1)})`;
                                                                }
                                                                return '';
                                                            })()}
                                                        </td>
                                                        <td className="py-4 px-4 text-right text-gray-800 font-medium">
                                                            {/* Nếu có voucher, hiển thị tổng tiền đã trừ giảm giá và số tiền giảm */}
                                                            {(() => {
                                                                // compute a reliable total and discount
                                                                const productsForCalc: SubmittedProduct[] = (order.products && order.products.length > 0)
                                                                    ? order.products
                                                                    : (Array.isArray(order.submittedProducts) ? order.submittedProducts : []);
                                                                const computedFromProducts = productsForCalc.reduce((acc, p) => acc + (Number(p.price || 0) * Number(p.quantity || 0)), 0);
                                                                // Determine raw total using multiple possible fields
                                                                const rawTotal = (typeof order.total === 'number' && !isNaN(order.total))
                                                                    ? order.total
                                                                    : (typeof order.totalPrice === 'number' && !isNaN(order.totalPrice))
                                                                        ? order.totalPrice
                                                                        : (computedFromProducts || 0);
                                                                const finalTotal = typeof order.finalTotal === 'number' && !isNaN(order.finalTotal) ? order.finalTotal : undefined;

                                                                let discount = 0;
                                                                // check voucher/discount in several shapes
                                                                if (order.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
                                                                    discount = order.voucher.discount;
                                                                } else if (typeof order.discountAmount === 'number' && order.discountAmount > 0) {
                                                                    discount = order.discountAmount;
                                                                } else if (typeof order.discount === 'number' && order.discount > 0) {
                                                                    discount = order.discount;
                                                                } else if (typeof finalTotal === 'number' && finalTotal < rawTotal) {
                                                                    discount = rawTotal - finalTotal;
                                                                }

                                                                const displayTotal = typeof finalTotal === 'number' ? finalTotal : rawTotal;

                                                                if (discount > 0) {
                                                                    const original = rawTotal;
                                                                    return <>
                                                                        <span className="line-through text-gray-400 mr-1">{formatCurrency(original)}</span>
                                                                        <span className="text-red-600 font-bold">{formatCurrency(displayTotal)}</span>
                                                                        <div className="text-green-700 text-xs font-semibold">- {formatCurrency(discount)} (voucher)</div>
                                                                    </>;
                                                                }
                                                                return <span>{formatCurrency(displayTotal)}</span>;
                                                            })()}
                                                        </td>
                                                        <td className="py-4 px-4 text-center">
                                                            {(() => {
                                                                // detect MMO / digital orders
                                                                const productsForDetect: SubmittedProduct[] = (order.products && order.products.length > 0)
                                                                    ? order.products
                                                                    : (Array.isArray(order.submittedProducts) ? order.submittedProducts : []);
                                                                const hasDigitalCategory = productsForDetect.some(p => !!p.category && String(p.category).toLowerCase().includes('san-pham'))
                                                                    || productsForDetect.some(p => !!p.category && String(p.category).toLowerCase().includes('mmo'));
                                                                const isDigital = Boolean(order.productName) || hasDigitalCategory;
                                                                const label = isDigital ? 'Đã đặt hàng' : (statusConfig[order.status]?.label || order.status);
                                                                const color = isDigital ? 'bg-green-100 text-green-700' : (statusConfig[order.status]?.color || '');
                                                                return (
                                                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${color}`}>
                                                                        {label}
                                                                    </span>
                                                                );
                                                            })()}
                                                        </td>
                                                        <td className="py-4 px-4 text-center">
                                                            <button
                                                                className="px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg text-sm font-semibold transition"
                                                                onClick={() => router.push(detailPath)}
                                                            >
                                                                Xem chi tiết
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan={6} className="py-8 text-center text-gray-500">
                                                    Không có đơn hàng nào
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
                                    <p className="text-sm text-gray-500">
                                        Hiển thị {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredOrders.length)} trong tổng số {filteredOrders.length} đơn hàng
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                        >
                                            <FaChevronLeft className="w-4 h-4" />
                                        </button>
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                            <button
                                                key={page}
                                                onClick={() => setCurrentPage(page)}
                                                className={`w-10 h-10 rounded-lg font-medium transition ${currentPage === page
                                                    ? 'bg-blue-500 text-white'
                                                    : 'border border-gray-300 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {page}
                                            </button>
                                        ))}
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                            disabled={currentPage === totalPages}
                                            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                        >
                                            <FaChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default OrdersPage;