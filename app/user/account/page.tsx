'use client';
import React, { useEffect, useState } from "react";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import { User } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import SidebarUser from "../../components/ui/Slidebar user";

function AccountPage() {

    const { user, loading } = useFirebaseAuth();
    // State cho form cá nhân
    const [personal, setPersonal] = useState({
        displayName: '',
        phoneNumber: '',
        birthday: '',
        gender: '',
        address: '',
    });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    // Nếu cần lấy webUserMeta, hãy bật lại đoạn này và sử dụng biến
    // const [webUserMeta, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number } | null>(null);

    // Lấy thông tin cá nhân nếu đã có (có thể lấy từ API nếu cần)
    useEffect(() => {
        if (user) {
            // Lấy thông tin cá nhân từ API
            (async () => {
                try {
                    const res = await fetch(`/api/user/get-profile?uid=${user.uid}`);
                    if (res.ok) {
                        const data = await res.json();
                        setPersonal({
                            displayName: data.displayName || user.displayName || '',
                            phoneNumber: data.phoneNumber || user.phoneNumber || '',
                            birthday: data.birthday || '',
                            gender: data.gender || '',
                            address: data.address || '',
                        });
                    } else {
                        setPersonal({
                            displayName: user.displayName || '',
                            phoneNumber: user.phoneNumber || '',
                            birthday: '',
                            gender: '',
                            address: '',
                        });
                    }
                } catch {
                    setPersonal({
                        displayName: user.displayName || '',
                        phoneNumber: user.phoneNumber || '',
                        birthday: '',
                        gender: '',
                        address: '',
                    });
                }
            })();
        }
    }, [user]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header />
                <div className="max-w-4xl mx-auto p-6">
                    <div className="animate-pulse space-y-6">
                        <div className="h-8 w-48 bg-gray-200 rounded"></div>
                        <div className="bg-white rounded-xl p-6 space-y-4">
                            <div className="h-20 w-20 bg-gray-200 rounded-full"></div>
                            <div className="h-6 w-32 bg-gray-200 rounded"></div>
                            <div className="h-4 w-48 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header />
                <div className="max-w-4xl mx-auto p-6">
                    <div className="bg-white rounded-xl shadow-lg p-8 text-center">
                        <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-gray-800 mb-2">Chưa đăng nhập</h2>
                        <p className="text-gray-500">Vui lòng đăng nhập để xem thông tin tài khoản</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setPersonal(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            const res = await fetch('/api/user/update-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...personal, uid: user.uid }),
            });
            if (!res.ok) throw new Error('Lưu thất bại');
            // Lấy lại thông tin mới nhất từ API để cập nhật giao diện
            const getRes = await fetch(`/api/user/get-profile?uid=${user.uid}`);
            if (getRes.ok) {
                const data = await getRes.json();
                setPersonal({
                    displayName: data.displayName || '',
                    phoneNumber: data.phoneNumber || '',
                    birthday: data.birthday || '',
                    gender: data.gender || '',
                    address: data.address || '',
                });
            }
            setMessage('Lưu thành công!');
        } catch {
            setMessage('Có lỗi xảy ra, vui lòng thử lại.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <Header />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Sidebar */}
                    <div className="lg:w-64 flex-shrink-0">
                        <SidebarUser activeItem="account" />
                    </div>

                    {/* Main Content */}
                    <div className="flex-1">
                        {/* Tổng quan Section */}
                        {/* ...existing code... */}

                        {/* Cá nhân Section */}
                        <form className="bg-white rounded-lg shadow-md p-6" onSubmit={handleSubmit}>
                            <h2 className="text-xl font-bold text-gray-900 mb-6">Cá nhân</h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm text-gray-500 mb-2">Họ và tên</label>
                                    <input
                                        type="text"
                                        name="displayName"
                                        value={personal.displayName}
                                        onChange={handleChange}
                                        placeholder="Nhập họ và tên"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-500 mb-2">Số điện thoại</label>
                                    <input
                                        type="tel"
                                        name="phoneNumber"
                                        value={personal.phoneNumber}
                                        onChange={handleChange}
                                        placeholder="Nhập số điện thoại"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-500 mb-2">Ngày sinh</label>
                                    <input
                                        type="date"
                                        name="birthday"
                                        value={personal.birthday}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-500 mb-2">Giới tính</label>
                                    <select
                                        name="gender"
                                        value={personal.gender}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Chọn giới tính</option>
                                        <option value="male">Nam</option>
                                        <option value="female">Nữ</option>
                                        <option value="other">Khác</option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm text-gray-500 mb-2">Địa chỉ</label>
                                    <input
                                        type="text"
                                        name="address"
                                        value={personal.address}
                                        onChange={handleChange}
                                        placeholder="Nhập địa chỉ"
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="mt-6 flex flex-col items-end gap-2">
                                {message && (
                                    <span className={message.includes('thành công') ? 'text-green-600' : 'text-red-600'}>{message}</span>
                                )}
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-medium disabled:opacity-60"
                                    disabled={saving}
                                >
                                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}
export default AccountPage;
