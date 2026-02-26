
"use client";
// Định nghĩa interface Order dùng cho toàn file
interface Order {
    _id: string;
    userId: string;
    date?: string;
    total?: number;
    status?: string;
    fullName?: string;
    info?: { name?: string };
    discount?: number;
    finalTotal?: number;
}

import React, { useState, useEffect } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

interface StatsState {
    today: { revenue: number; profit: number; success: number; canceled: number };
    week: { revenue: number; profit: number; success: number; canceled: number };
    month: { revenue: number; profit: number; success: number; canceled: number };
    total: { revenue: number; profit: number; success: number; canceled: number };
    paidCount: number;
    deliveredCount: number;
    loading: boolean;
    error: string;
}

function OrderStatistical() {
    const [stats, setStats] = useState<StatsState>({
        today: { revenue: 0, profit: 0, success: 0, canceled: 0 },
        week: { revenue: 0, profit: 0, success: 0, canceled: 0 },
        month: { revenue: 0, profit: 0, success: 0, canceled: 0 },
        total: { revenue: 0, profit: 0, success: 0, canceled: 0 },
        paidCount: 0,
        deliveredCount: 0,
        loading: true,
        error: '',
    });

    // Chuẩn bị dữ liệu cho biểu đồ
    const chartData = [
        { name: 'Hôm nay', revenue: stats.today.revenue, profit: stats.today.profit },
        { name: 'Tuần', revenue: stats.week.revenue, profit: stats.week.profit },
        { name: 'Tháng', revenue: stats.month.revenue, profit: stats.month.profit },
        { name: 'Tổng', revenue: stats.total.revenue, profit: stats.total.profit },
    ];


    // Khai báo orders trước khi sử dụng
    const [orders, setOrders] = useState<Order[]>([]);

    // Lọc đơn thành công (đã thanh toán hoặc đã giao hàng) và đã hủy (dùng cho pieDataOrders và bảng)
    const isPaid = (status?: string) => status === 'paid' || status === 'Đã thanh toán';
    const isDelivered = (status?: string) => status === 'delivered' || status === 'Đã giao hàng';
    const deliveredOrders = orders.filter(o => isPaid(o.status) || isDelivered(o.status));
    const isCanceled = (status?: string) => status === 'canceled' || status === 'cancelled' || status === 'Đã hủy';
    const canceledOrders = orders.filter(o => isCanceled(o.status));

    // Pie chart thực tế dựa trên số lượng đơn hàng thực tế
    const pieDataOrders = [
        { name: 'Đơn đã hủy', value: canceledOrders.length },
        { name: 'Đơn thành công', value: deliveredOrders.length },
    ];
    const COLORS = ['#FF6384', '#36A2EB'];
    interface Order {
        _id: string;
        userId: string;
        date?: string;
        total?: number;
        status?: string;
        fullName?: string;
        info?: { name?: string };
    }
    // ...existing code...

    useEffect(() => {
        async function fetchStats() {
            setStats(s => ({ ...s, loading: true, error: '' }));
            try {
                const res = await fetch('/api/orders?all=true', { credentials: 'include' });
                if (res.status === 401 || res.status === 403) {
                    console.warn('orders?all=true not allowed for current user:', res.status);
                    setOrders([]);
                } else if (!res.ok) {
                    const text = await res.text();
                    console.error('orders?all=true error:', res.status, text);
                    // don't throw so other stats still load
                    setOrders([]);
                } else {
                    const data = await res.json();
                    setOrders(data.orders || []);
                }
            } catch (e) {
                console.error('orders?all=true fetch error:', e);
                setOrders([]);
            }
            try {
                const res = await fetch('/api/orders/hardware/statistics', { credentials: 'include' });
                if (!res.ok) {
                    const text = await res.text();
                    console.error('hardware/statistics error:', res.status, text);
                    throw new Error(`Lỗi lấy dữ liệu: ${res.status}`);
                }
                const data = await res.json();
                setStats({
                    today: data.today,
                    week: data.week,
                    month: data.month,
                    total: data.total,
                    paidCount: data.paidCount,
                    deliveredCount: data.deliveredCount,
                    loading: false,
                    error: '',
                });
            } catch (e: unknown) {
                let errorMsg = 'Lỗi không xác định';
                if (e && typeof e === 'object' && 'message' in e && typeof (e as { message?: string }).message === 'string') {
                    errorMsg = (e as { message: string }).message;
                }
                console.error('hardware/statistics fetch error:', e);
                setStats(s => ({ ...s, loading: false, error: errorMsg }));
            }
        }
        fetchStats();
    }, []);

    // ...existing code...

    return (
        <div className="p-6 max-w-5xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">Thống kê đơn hàng phần cứng</h1>
            {stats.loading ? (
                <div>Đang tải dữ liệu...</div>
            ) : stats.error ? (
                <div className="text-red-500">{stats.error}</div>
            ) : (
                <>
                    <div className="mb-4">
                        <div>Đơn đã thanh toán: <span className="font-bold text-green-600">{stats.paidCount ?? 0}</span></div>
                        <div>Đơn đã giao hàng: <span className="font-bold text-blue-600">{stats.deliveredCount ?? 0}</span></div>
                    </div>
                    <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <h2 className="font-bold mb-2">Biểu đồ doanh thu & lợi nhuận</h2>
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Line type="monotone" dataKey="revenue" stroke="#4ade80" name="Doanh thu" />
                                    <Line type="monotone" dataKey="profit" stroke="#60a5fa" name="Lợi nhuận" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div>
                            <h2 className="font-bold mb-2">Tỉ lệ đơn đã hủy (theo số lượng đơn thực tế)</h2>
                            <div className="mb-2 flex gap-4">
                                <span>Đơn thành công: <span className="font-bold text-green-700">{deliveredOrders.length}</span></span>
                                <span>Đơn đã hủy: <span className="font-bold text-red-500">{canceledOrders.length}</span></span>
                            </div>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={pieDataOrders}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        label
                                    >
                                        {pieDataOrders.map((entry, index) => (
                                            <Cell key={`cell-orders-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <StatCard title="Hôm nay" data={stats.today} />
                        <StatCard title="Tuần này" data={stats.week} />
                        <StatCard title="Tháng này" data={stats.month} />
                        <StatCard title="Tổng cộng" data={stats.total} />
                    </div>
                    <div className="mb-8">
                        <h2 className="text-lg font-bold mb-2 text-green-700">Danh sách đơn thành công</h2>
                        <OrderTable orders={deliveredOrders} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold mb-2 text-red-600">Danh sách đơn đã hủy</h2>
                        <OrderTable orders={canceledOrders} />
                    </div>
                </>
            )}
        </div>
    );
}

function OrderTable({ orders }: { orders: Order[] }) {
    if (!orders.length) return <div className="text-gray-500">Không có đơn nào.</div>;
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full border text-sm bg-white">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="p-2 border">Mã ĐH</th>
                        <th className="p-2 border">Khách hàng</th>
                        <th className="p-2 border">Ngày đặt</th>
                        <th className="p-2 border">Tổng tiền</th>
                        <th className="p-2 border">Trạng thái</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => {
                        // Hiển thị tổng tiền đã trừ voucher nếu có
                        const discount = order.discount ?? 0;
                        const totalAfterVoucher = typeof order.finalTotal === 'number'
                            ? order.finalTotal
                            : typeof order.total === 'number'
                                ? order.total - discount
                                : 0;
                        return (
                            <tr key={order._id} className="hover:bg-gray-50">
                                <td className="p-2 border font-mono">{order._id.slice(-6).toUpperCase()}</td>
                                <td className="p-2 border">{order.fullName || order.info?.name || order.userId}</td>
                                <td className="p-2 border">{order.date ? new Date(order.date).toLocaleString('vi-VN') : ''}</td>
                                <td className="p-2 border text-right">{totalAfterVoucher.toLocaleString('vi-VN')}₫</td>
                                <td className="p-2 border font-bold">{order.status}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function StatCard({ title, data }: { title: string, data: { revenue: number, profit: number, success: number, canceled: number } }) {
    return (
        <div className="bg-white rounded-xl shadow p-5 flex flex-col gap-2 border border-gray-100">
            <h2 className="text-lg font-semibold mb-2">{title}</h2>
            <div className="flex flex-col gap-1 text-sm">
                <div>Doanh thu: <span className="font-bold text-green-600">{data.revenue.toLocaleString('vi-VN')}₫</span></div>
                <div>Lợi nhuận: <span className="font-bold text-blue-600">{data.profit.toLocaleString('vi-VN')}₫</span></div>
                <div>Đơn thành công: <span className="font-bold text-green-700">{data.success}</span></div>
                <div>Đơn đã hủy: <span className="font-bold text-red-500">{data.canceled}</span></div>
            </div>
        </div>
    );
}

export default OrderStatistical;