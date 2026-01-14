"use client";

import React, { useEffect, useState } from "react";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell
} from "recharts";
import { TrendingUp, TrendingDown, Users, MousePointerClick, Calendar } from "lucide-react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b"];
type DailyData = {
    name: string;
    visits: number;
    change: string;
    devices: string[];
};

type MonthlyData = {
    name: string;
    total: number;
};
function AccessPage() {
    const [totalMonth, setTotalMonth] = useState(0);
    const [today, setToday] = useState(0);
    const [growth, setGrowth] = useState(0);
    const [todayGrowth, setTodayGrowth] = useState(0);
    const [dailyData, setDailyData] = useState<DailyData[]>([]);
    const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);

    useEffect(() => {
        // Lấy dữ liệu tổng truy cập, truy cập hôm nay, tăng trưởng, dữ liệu daily, monthly
        fetch('/api/view/statistics')
            .then(res => res.json())
            .then(data => {
                setTotalMonth(data.totalMonth || 0);
                setToday(data.today || 0);
                setGrowth(data.growth || 0);
                setTodayGrowth(data.todayGrowth || 0);
                setDailyData(data.dailyData || []);
                setMonthlyData(data.monthlyData || []);
            });
    }, []);

    return (
        <div className="p-6 bg-gray-50 min-h-screen font-sans">
            <h1 className="text-2xl font-bold mb-6 text-gray-800">Quản Lý Truy Cập Hệ Thống</h1>

            {/* 1. Thẻ thống kê nhanh */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center">
                        <p className="text-sm font-medium text-gray-500">Tổng truy cập tháng này</p>
                        <Users className="text-blue-500" size={20} />
                    </div>
                    <p className="text-3xl font-bold mt-2 text-gray-900">{totalMonth.toLocaleString()}</p>
                    <div className={`flex items-center mt-2 text-green-600 text-sm font-semibold`}>
                        <TrendingUp size={16} className="mr-1" />
                        <span>{growth}% so với tháng trước</span>
                    </div>
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center">
                        <p className="text-sm font-medium text-gray-500">Lượt truy cập hôm nay</p>
                        <MousePointerClick className="text-purple-500" size={20} />
                    </div>
                    <p className="text-3xl font-bold mt-2 text-gray-900">{today.toLocaleString()}</p>
                    <div className={`flex items-center mt-2 ${todayGrowth >= 0 ? 'text-green-600' : 'text-red-500'} text-sm font-semibold`}>
                        {todayGrowth >= 0 ? <TrendingUp size={16} className="mr-1" /> : <TrendingDown size={16} className="mr-1" />}
                        <span>{todayGrowth}% so với hôm qua</span>
                    </div>
                </div>
            </div>

            {/* 2. Phần Biểu đồ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Biểu đồ đường */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold mb-4 text-gray-700">Xu hướng truy cập 7 ngày</h2>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={[...dailyData].reverse()}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Line type="monotone" dataKey="visits" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Biểu đồ cột */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold mb-4 text-gray-700">So sánh giữa các tháng</h2>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} />
                                <Bar dataKey="total" radius={[6, 6, 0, 0]} barSize={40}>
                                    {monthlyData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* 3. Phần Danh sách chi tiết ngày (Bảng dữ liệu) */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-700">Chi tiết lượt truy cập theo ngày</h2>
                    <button className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
                        <Calendar size={16} /> Xem toàn bộ lịch sử
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50">
                                <th className="p-4 font-semibold text-gray-600 border-b">Ngày</th>
                                <th className="p-4 font-semibold text-gray-600 border-b">Số lượt truy cập</th>
                                <th className="p-4 font-semibold text-gray-600 border-b">Thiết bị</th>
                                <th className="p-4 font-semibold text-gray-600 border-b">Tăng trưởng (%)</th>
                                <th className="p-4 font-semibold text-gray-600 border-b text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dailyData.map((day, index) => (
                                <tr key={index} className="hover:bg-gray-50 transition-colors border-b last:border-none">
                                    <td className="p-4 text-gray-700 font-medium">{day.name}</td>
                                    <td className="p-4 text-gray-700 font-bold">{day.visits?.toLocaleString()}</td>
                                    <td className="p-4">
                                        {Array.isArray(day.devices) ? day.devices.join(", ") : ""}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${day.change?.startsWith('+') ? 'bg-green-100 text-green-700' :
                                            day.change === '0%' ? 'bg-gray-100 text-gray-600' : 'bg-red-100 text-red-700'
                                            }`}>
                                            {day.change}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right">
                                        <button className="text-blue-500 hover:text-blue-700 text-sm font-medium">Chi tiết</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            </div>
        </div>
    );
}

export default AccessPage;