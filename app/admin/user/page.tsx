"use client";
import { useEffect, useState, useMemo } from "react";
import Image from 'next/image';
import { Search, ChevronLeft, ChevronRight, User, Mail, Eye } from 'lucide-react';

// Định nghĩa kiểu dữ liệu User (giữ nguyên)
type User = {
    id: string;
    name: string;
    email: string;
    lastLogin: string; // Giả sử là chuỗi ngày/giờ
    createdAt?: string; // thời điểm đăng ký (ISO string)
    firstLogin?: string; // thời điểm lần đầu đăng nhập (ISO string)
    firstLoginAt?: string;
    registeredAt?: string;
    balance?: number; // Số dư hiện tại
    totalRecharged?: number; // Tổng đã nạp
    group?: string; // Nhóm khách hàng
    points?: number; // Điểm tích lũy
    trustLevel?: number; // Mức độ uy tín (0-100)
};

// Kiểu dữ liệu cho chi tiết cá nhân
type UserProfile = {
    displayName?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    gender?: string;
    address?: string;
    photoURL?: string;
};

// Số lượng người dùng trên mỗi trang
const ITEMS_PER_PAGE = 10;
const EXCLUDED_EMAIL_USER_IDS_STORAGE_KEY = 'admin-users-excluded-from-email-export';

export default function UserPage() {
    // 1. STATE QUẢN LÝ DỮ LIỆU
    const [allUsers, setAllUsers] = useState<User[]>([]); // Toàn bộ dữ liệu user
    const [topUpTarget, setTopUpTarget] = useState<(User & { isDeduct?: boolean }) | null>(null);
    const [selectedUser, setSelectedUser] = useState<User | null>(null); // User được chọn xem chi tiết
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState(""); // State cho ô tìm kiếm
    const [currentPage, setCurrentPage] = useState(1); // State cho trang hiện tại
    const [sortByRecent, setSortByRecent] = useState(false);
    const [sortByNewRegistered, setSortByNewRegistered] = useState(false);
    const [excludedEmailUserIds, setExcludedEmailUserIds] = useState<Set<string>>(new Set());
    const [excludedEmailSettingsLoaded, setExcludedEmailSettingsLoaded] = useState(false);

    useEffect(() => {
        try {
            const storedIds = window.localStorage.getItem(EXCLUDED_EMAIL_USER_IDS_STORAGE_KEY);
            if (storedIds) {
                const parsedIds: unknown = JSON.parse(storedIds);
                if (!Array.isArray(parsedIds) || !parsedIds.every((id): id is string => typeof id === 'string')) {
                    throw new Error('Saved email exclusion list is invalid');
                }
                setExcludedEmailUserIds(new Set(parsedIds));
            }
        } catch (error) {
            console.error('Error loading email exclusion list:', error);
            alert('Không thể tải danh sách tài khoản đã loại khỏi Export emails');
        } finally {
            setExcludedEmailSettingsLoaded(true);
        }
    }, []);

    useEffect(() => {
        if (!excludedEmailSettingsLoaded) return;

        try {
            window.localStorage.setItem(
                EXCLUDED_EMAIL_USER_IDS_STORAGE_KEY,
                JSON.stringify(Array.from(excludedEmailUserIds))
            );
        } catch (error) {
            console.error('Error saving email exclusion list:', error);
            alert('Không thể lưu lựa chọn tài khoản loại khỏi Export emails');
        }
    }, [excludedEmailSettingsLoaded, excludedEmailUserIds]);

    // 2. FETCH DỮ LIỆU
    useEffect(() => {
        // Giả lập hàm fetch (bạn có thể thay bằng fetch thực tế từ '/api/users')
        const fetchUsers = async () => {
            setLoading(true);
            try {
                const res = await fetch("/api/admin/users/list");
                if (!res.ok) throw new Error("Failed to fetch users");
                const data = await res.json();
                // data.users expected as merged users with id (uid), name, email, lastLogin, balance, totalRecharged, group, points
                setAllUsers(data.users || []);
            } catch (error) {
                console.error("Error fetching users:", error);
                setAllUsers([]); // Đặt về mảng rỗng nếu có lỗi
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    // 3. LOGIC TÌM KIẾM & PHÂN TRANG (sử dụng useMemo để tối ưu hiệu suất)
    const filteredUsers = useMemo(() => {
        const lowerCaseSearch = searchTerm.toLowerCase();

        let list = allUsers.filter(user =>
            user.name.toLowerCase().includes(lowerCaseSearch) ||
            user.email.toLowerCase().includes(lowerCaseSearch)
        );

        if (sortByRecent) {
            list = list.slice().sort((a, b) => {
                const ta = a.lastLogin ? new Date(a.lastLogin).getTime() : 0;
                const tb = b.lastLogin ? new Date(b.lastLogin).getTime() : 0;
                return tb - ta;
            });
        }

        if (sortByNewRegistered) {
            list = list.slice().sort((a, b) => {
                const getFirst = (u: User) => {
                    const v = u.firstLogin ?? u.firstLoginAt ?? u.createdAt ?? u.registeredAt;
                    return v ? new Date(v).getTime() : 0;
                };
                const ta = getFirst(a);
                const tb = getFirst(b);
                return tb - ta;
            });
        }

        return list;
    }, [allUsers, searchTerm, sortByRecent, sortByNewRegistered]);

    // Tính toán tổng số trang
    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);

    // Dữ liệu người dùng cho trang hiện tại
    const currentUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        return filteredUsers.slice(startIndex, endIndex);
    }, [filteredUsers, currentPage]);

    // Đặt lại về trang 1 khi thay đổi tìm kiếm
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    // 4. HÀM XỬ LÝ PHÂN TRANG
    const goToPage = (page: number) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    const exportEmails = () => {
        try {
            const emails = filteredUsers
                .filter(user => !excludedEmailUserIds.has(user.id))
                .map(user => user.email)
                .filter(Boolean);
            if (emails.length === 0) {
                alert('Không có email nào được chọn để xuất');
                return;
            }

            // top-down (first entry -> first line)
            const content = emails.join('\n');
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `emails_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export emails failed', err);
            alert('Xuất email thất bại');
        }
    };

    const Pagination = () => {
        const renderPageNumbers = () => {
            const pages = [];
            const maxPagesToShow = 5;
            let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
            const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

            if (endPage - startPage + 1 < maxPagesToShow) {
                startPage = Math.max(1, endPage - maxPagesToShow + 1);
            }

            for (let i = startPage; i <= endPage; i++) {
                pages.push(
                    <button
                        key={i}
                        onClick={() => goToPage(i)}
                        className={`
                            px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200
                            ${i === currentPage
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/50'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                            }
                        `}
                    >
                        {i}
                    </button>
                );
            }
            return pages;
        };

        if (totalPages <= 1) return null;

        return (
            <div className="flex items-center justify-between mt-6 p-4 bg-white rounded-xl shadow-lg border border-gray-100">
                <p className="text-sm text-gray-600">
                    Hiển thị <span className="font-semibold">{currentUsers.length}</span> trên <span className="font-semibold">{filteredUsers.length}</span> người dùng
                </p>

                <div className="flex items-center space-x-2">
                    <button
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="p-2 border rounded-full text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        aria-label="Trang trước"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <div className="flex space-x-1">
                        {renderPageNumbers()}
                    </div>

                    <button
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="p-2 border rounded-full text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        aria-label="Trang sau"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>
        );
    };

    // HÀM NẠP/TRỪ TIỀN (client-side, gọi API admin backend)
    const handleTopUp = async (userId: string, amount: number, isDeduct: boolean = false) => {
        if (amount === 0) return;

        try {
            const finalAmount = isDeduct ? -Math.abs(amount) : Math.abs(amount);

            // Gọi API nạp/trừ tiền (tùy backend, endpoint có thể khác)
            const res = await fetch('/api/admin/users/topup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, amount: finalAmount }),
            });

            if (!res.ok) throw new Error('Transaction failed');
            await res.json();

            // Cập nhật giao diện (optimistic) -- backend nên trả về user cập nhật
            setAllUsers(prev => prev.map(u => {
                if (u.id === userId) {
                    const newBalance = (u.balance || 0) + finalAmount;
                    const newTotal = isDeduct ? (u.totalRecharged || 0) : (u.totalRecharged || 0) + finalAmount;
                    return { ...u, balance: newBalance, totalRecharged: newTotal };
                }
                return u;
            }));

            setTopUpTarget(null);
        } catch (error) {
            console.error('Transaction error:', error);
            alert(isDeduct ? 'Trừ tiền thất bại. Vui lòng thử lại.' : 'Nạp tiền thất bại. Vui lòng thử lại.');
        }
    };

    // Tăng/giảm điểm
    const [pointTarget, setPointTarget] = useState<(User & { isDeduct?: boolean }) | null>(null);
    const handleChangePoints = async (userId: string, amount: number, isDeduct: boolean = false) => {
        if (amount === 0) return;
        try {
            const finalAmount = isDeduct ? -Math.abs(amount) : Math.abs(amount);
            const res = await fetch('/api/admin/users/points', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, amount: finalAmount }),
            });
            if (!res.ok) throw new Error('Transaction failed');
            await res.json();
            setAllUsers(prev => prev.map(u => {
                if (u.id === userId) {
                    const newPoints = (u.points || 0) + finalAmount;
                    return { ...u, points: newPoints };
                }
                return u;
            }));
            setPointTarget(null);
        } catch (error) {
            console.error('Point transaction error:', error);
            alert(isDeduct ? 'Trừ điểm thất bại. Vui lòng thử lại.' : 'Cộng điểm thất bại. Vui lòng thử lại.');
        }
    };

    // Thay đổi nhóm khách hàng
    const [changingGroupId, setChangingGroupId] = useState<string | null>(null);
    const [changingTrustId, setChangingTrustId] = useState<string | null>(null);
    const handleChangeGroup = async (userId: string, group: string) => {
        setChangingGroupId(userId);
        try {
            const res = await fetch('/api/admin/users/setgroup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, group }),
            });
            if (!res.ok) throw new Error('Failed to update group');
            // optimistic update
            setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, group } : u));
        } catch (err) {
            console.error('Change group error', err);
            alert('Cập nhật nhóm thất bại');
        } finally {
            setChangingGroupId(null);
        }
    };

    const handleChangeTrustLevel = async (userId: string, delta: number) => {
        if (delta === 0) return;

        setChangingTrustId(userId);
        try {
            const res = await fetch('/api/admin/users/trust', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, delta }),
            });

            if (!res.ok) throw new Error('Failed to update trust level');
            const data = await res.json();
            const updatedTrustLevel = typeof data?.trustLevel === 'number' ? data.trustLevel : null;

            setAllUsers(prev =>
                prev.map(u => {
                    if (u.id !== userId) return u;
                    const current = typeof u.trustLevel === 'number' ? u.trustLevel : 100;
                    const next = updatedTrustLevel ?? Math.max(0, Math.min(100, current + delta));
                    return { ...u, trustLevel: next };
                })
            );
        } catch (err) {
            console.error('Change trust level error', err);
            alert('Cập nhật mức độ uy tín thất bại');
        } finally {
            setChangingTrustId(null);
        }
    };


    // 5. RENDERING
    return (
        <div className="p-4 sm:p-8 bg-gray-50 min-h-screen">
            <div className="max-w-6xl mx-auto">
                {/* TIÊU ĐỀ & TÌM KIẾM */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 p-6 bg-white rounded-2xl shadow-xl">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-4 sm:mb-0 flex items-center gap-3">
                        <User size={30} className="text-blue-600" />
                        Quản lý Người dùng ({allUsers.length})
                    </h2>

                    {/* Ô TÌM KIẾM */}
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo Tên hoặc Email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full py-3 pl-10 pr-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200 shadow-sm"
                        />
                    </div>
                    <div className="mt-3 sm:mt-0 sm:ml-4 flex items-center gap-3">
                        <label className="text-sm text-gray-600">Sắp xếp:</label>
                        <button
                            onClick={() => { setSortByRecent(s => !s); if (sortByNewRegistered) setSortByNewRegistered(false); }}
                            className={`px-3 py-1 rounded-lg text-sm font-medium transition ${sortByRecent ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}
                        >
                            Mới đăng nhập
                        </button>
                        <button
                            onClick={() => { setSortByNewRegistered(s => !s); if (sortByRecent) setSortByRecent(false); }}
                            className={`px-3 py-1 rounded-lg text-sm font-medium transition ${sortByNewRegistered ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}
                        >
                            Mới đăng ký
                        </button>
                        <button
                            onClick={() => exportEmails()}
                            disabled={!excludedEmailSettingsLoaded}
                            className="px-3 py-1 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                            title="Tải danh sách email người dùng hiện tại xuống file .txt"
                        >
                            Export emails
                        </button>
                    </div>
                </div>

                {/* HIỂN THỊ KHI ĐANG TẢI */}
                {loading && (
                    <div className="text-center py-20 text-lg text-gray-500">
                        <div className="animate-spin inline-block w-8 h-8 border-4 border-t-4 border-blue-600 border-t-transparent rounded-full mr-2"></div>
                        Đang tải dữ liệu người dùng...
                    </div>
                )}

                {/* HIỂN THỊ KHI KHÔNG CÓ DỮ LIỆU */}
                {!loading && allUsers.length === 0 && (
                    <div className="text-center py-20 text-lg text-gray-500 border border-gray-200 bg-white rounded-xl shadow-lg">
                        Không có người dùng nào được tìm thấy.
                    </div>
                )}

                {/* HIỂN THỊ KHI KHÔNG TÌM THẤY KẾT QUẢ */}
                {!loading && allUsers.length > 0 && filteredUsers.length === 0 && (
                    <div className="text-center py-20 text-lg text-gray-500 border border-gray-200 bg-white rounded-xl shadow-lg">
                        Không tìm thấy người dùng khớp với từ khóa <b>&quot;{searchTerm}&quot;</b>.
                    </div>
                )}

                {/* BẢNG DỮ LIỆU */}
                {!loading && currentUsers.length > 0 && (
                    <div className="overflow-x-auto bg-white rounded-2xl shadow-xl border border-gray-100">
                        <table className="min-w-full divide-y divide-gray-200">
                            {/* HEADER BẢNG */}
                            <thead className="bg-blue-50/70">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-16 rounded-tl-2xl">#</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        <div className="flex items-center gap-1"><User size={14} /> Tên</div>
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        <div className="flex items-center gap-1"><Mail size={14} /> Email</div>
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        Số dư hiện tại
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        Đã nạp
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        Nhóm
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        Điểm
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        Mức độ uy tín
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider rounded-tr-2xl">
                                        Thao tác
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider rounded-tr-2xl">
                                        Bỏ qua Export
                                    </th>
                                    <th className="hidden" />
                                </tr>
                            </thead>

                            {/* BODY BẢNG */}
                            <tbody className="bg-white divide-y divide-gray-100">
                                {currentUsers.map((user, idx) => (
                                    <tr key={user.id} className="hover:bg-blue-50 transition duration-150">
                                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${excludedEmailUserIds.has(user.id) ? 'text-red-600' : 'text-gray-500'}`}>
                                            {(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                                            {user.name}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {user.email}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {typeof user.balance === 'number' ? user.balance.toLocaleString() + ' đ' : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {typeof user.totalRecharged === 'number' ? user.totalRecharged.toLocaleString() + ' đ' : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            <select
                                                value={user.group || ''}
                                                onChange={(e) => handleChangeGroup(user.id, e.target.value)}
                                                className="px-2 py-1 border rounded-lg bg-white"
                                            >
                                                <option value="">- Chọn nhóm -</option>
                                                <option value="Member">Member</option>
                                                <option value="Member Plus">Member Plus</option>
                                                <option value="VIP Member">VIP Member</option>
                                            </select>
                                            {changingGroupId === user.id && (
                                                <span className="ml-2 text-xs text-gray-500">Đang cập nhật...</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            <div className="flex items-center gap-1">
                                                {typeof user.points === 'number' ? user.points : '-'}
                                                <button
                                                    onClick={() => setPointTarget(user)}
                                                    className="ml-2 px-2 py-0.5 bg-green-500 text-white rounded hover:bg-green-600 text-xs"
                                                    title="Cộng điểm"
                                                >+ Điểm</button>
                                                <button
                                                    onClick={() => setPointTarget({ ...user, isDeduct: true })}
                                                    className="ml-1 px-2 py-0.5 bg-red-500 text-white rounded hover:bg-red-600 text-xs"
                                                    title="Trừ điểm"
                                                >- Điểm</button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            <div className="min-w-45">
                                                {(() => {
                                                    const trustLevel = typeof user.trustLevel === 'number' ? user.trustLevel : 100;
                                                    const textColor = trustLevel < 50 ? 'text-red-700' : trustLevel <= 60 ? 'text-amber-700' : 'text-emerald-700';
                                                    const progressBg = trustLevel < 50 ? 'bg-red-100' : trustLevel <= 60 ? 'bg-amber-100' : 'bg-emerald-100';
                                                    const progressColor = trustLevel < 50 ? 'bg-red-500' : trustLevel <= 60 ? 'bg-amber-500' : 'bg-emerald-500';

                                                    return (
                                                        <>
                                                            <div className="mb-2 flex items-center justify-between text-xs">
                                                                <span className={`font-semibold ${textColor}`}>{trustLevel}%</span>
                                                                {changingTrustId === user.id && <span className="text-gray-500">Đang cập nhật...</span>}
                                                            </div>
                                                            <div className={`mb-2 h-2.5 w-full overflow-hidden rounded-full ${progressBg}`}>
                                                                <div
                                                                    className={`h-full rounded-full transition-all ${progressColor}`}
                                                                    style={{ width: `${trustLevel}%` }}
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <button
                                                                    onClick={() => handleChangeTrustLevel(user.id, -10)}
                                                                    disabled={changingTrustId === user.id || trustLevel <= 0}
                                                                    className="rounded bg-red-500 px-2 py-0.5 text-xs text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    title="Giảm 10% uy tín"
                                                                >
                                                                    -10
                                                                </button>
                                                                <button
                                                                    onClick={() => handleChangeTrustLevel(user.id, 10)}
                                                                    disabled={changingTrustId === user.id || trustLevel >= 100}
                                                                    className="rounded bg-green-500 px-2 py-0.5 text-xs text-white transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    title="Tăng 10% uy tín"
                                                                >
                                                                    +10
                                                                </button>
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => setSelectedUser(user)}
                                                    className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition inline-flex items-center gap-1"
                                                    title="Xem chi tiết"
                                                >
                                                    <Eye size={14} />
                                                    Chi tiết
                                                </button>
                                                <button
                                                    onClick={() => setTopUpTarget(user)}
                                                    className="px-3 py-1 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition"
                                                >
                                                    Nạp tiền
                                                </button>
                                                <button
                                                    onClick={() => setTopUpTarget({ ...user, isDeduct: true })}
                                                    className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition"
                                                >
                                                    Trừ tiền
                                                </button>
                                                <div className="text-xs text-gray-400">{user.lastLogin}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <input
                                                type="checkbox"
                                                checked={excludedEmailUserIds.has(user.id)}
                                                disabled={!excludedEmailSettingsLoaded}
                                                onChange={() => setExcludedEmailUserIds(prev => {
                                                    const next = new Set(prev);
                                                    if (next.has(user.id)) {
                                                        next.delete(user.id);
                                                    } else {
                                                        next.add(user.id);
                                                    }
                                                    return next;
                                                })}
                                                aria-label={`Loại ${user.email} khỏi Export emails`}
                                                title="Tích để loại email này khỏi file Export emails"
                                                className="h-4 w-4 cursor-pointer accent-blue-600"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* MODAL CỘNG/TRỪ ĐIỂM */}
                {pointTarget && (
                    <PointModal
                        user={pointTarget}
                        onClose={() => setPointTarget(null)}
                        onConfirm={(amount) => handleChangePoints(pointTarget.id, amount, pointTarget.isDeduct)}
                        isDeduct={pointTarget.isDeduct}
                    />
                )}

                {/* TOP-UP MODAL */}
                {topUpTarget && (
                    <TopUpModal
                        user={topUpTarget}
                        onClose={() => setTopUpTarget(null)}
                        onConfirm={(amount) => handleTopUp(topUpTarget.id, amount, topUpTarget.isDeduct)}
                        isDeduct={topUpTarget.isDeduct}
                    />
                )}

                {/* USER DETAIL MODAL */}
                {selectedUser && (
                    <UserDetailModal
                        user={selectedUser}
                        onClose={() => setSelectedUser(null)}
                    />
                )}

                {/* PHÂN TRANG */}
                {!loading && filteredUsers.length > ITEMS_PER_PAGE && <Pagination />}

            </div>
        </div>
    );
}

// Component Modal cho nạp/trừ tiền (client-side)
function TopUpModal({
    user,
    onClose,
    onConfirm,
    isDeduct = false,
}: {
    user: User;
    onClose: () => void;
    onConfirm: (amount: number) => void;
    isDeduct?: boolean;
}) {
    const [amount, setAmount] = useState<number>(0);
    const [processing, setProcessing] = useState(false);

    const submit = async () => {
        if (amount <= 0) return alert('Vui lòng nhập số tiền hợp lệ');
        if (isDeduct && amount > (user.balance || 0)) {
            return alert('Số tiền trừ không được vượt quá số dư hiện tại');
        }
        setProcessing(true);
        try {
            await onConfirm(amount);
        } catch (e) {
            console.error(e);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6 z-10">
                <h3 className="text-lg font-semibold mb-2">
                    {isDeduct ? 'Trừ tiền cho: ' : 'Nạp tiền cho: '}{user.name}
                </h3>
                <p className="text-sm text-gray-500 mb-4">Số dư hiện tại: {typeof user.balance === 'number' ? user.balance.toLocaleString() + ' đ' : '-'}</p>

                <label className="block text-sm font-medium text-gray-700">Số tiền (VNĐ)</label>
                <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="mt-2 w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min={0}
                />

                {isDeduct && (
                    <p className="mt-2 text-xs text-red-600">
                        Số dư sau khi trừ: {typeof user.balance === 'number' ? ((user.balance || 0) - amount).toLocaleString() + ' đ' : '-'}
                    </p>
                )}

                <div className="mt-4 flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg border">Hủy</button>
                    <button
                        onClick={submit}
                        disabled={processing}
                        className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${isDeduct ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                            }`}
                    >
                        {processing ? 'Đang xử lý...' : (isDeduct ? 'Xác nhận trừ' : 'Xác nhận nạp')}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Component Modal xem chi tiết user
function UserDetailModal({
    user,
    onClose,
}: {
    user: User;
    onClose: () => void;
}) {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                const res = await fetch(`/api/user/${user.id}/profile`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.profile) {
                        setProfile(data.profile);
                    }
                }
            } catch (err) {
                console.error('Failed to fetch user profile:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [user.id]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 p-6 z-10 max-h-[80vh] overflow-y-auto">
                <h3 className="text-2xl font-bold mb-6 text-gray-900">Chi tiết người dùng</h3>

                {loading ? (
                    <div className="text-center py-8 text-gray-500">
                        <div className="animate-spin inline-block w-6 h-6 border-4 border-t-4 border-blue-600 border-t-transparent rounded-full"></div>
                        <p className="mt-2">Đang tải thông tin...</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Thông tin cơ bản */}
                        <div className="bg-blue-50 rounded-lg p-4">
                            <h4 className="font-bold text-lg text-gray-900 mb-4">Thông tin tài khoản</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Email</label>
                                    <p className="font-medium text-gray-900">{user.email}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Tên đăng nhập</label>
                                    <p className="font-medium text-gray-900">{user.name}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Nhóm khách hàng</label>
                                    <p className="font-medium text-gray-900">{user.group || '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Điểm tích lũy</label>
                                    <p className="font-medium text-gray-900">{user.points || 0}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Số dư hiện tại</label>
                                    <p className="font-medium text-green-600">{typeof user.balance === 'number' ? user.balance.toLocaleString() + ' đ' : '-'}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Tổng đã nạp</label>
                                    <p className="font-medium text-blue-600">{typeof user.totalRecharged === 'number' ? user.totalRecharged.toLocaleString() + ' đ' : '-'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Thông tin cá nhân */}
                        {profile && (
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h4 className="font-bold text-lg text-gray-900 mb-4">Thông tin cá nhân</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm text-gray-500">Họ và tên</label>
                                        <p className="font-medium text-gray-900">{profile.displayName || '-'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-500">Số điện thoại</label>
                                        <p className="font-medium text-gray-900">{profile.phoneNumber || '-'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-500">Ngày sinh</label>
                                        <p className="font-medium text-gray-900">{profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('vi-VN') : '-'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-500">Giới tính</label>
                                        <p className="font-medium text-gray-900">
                                            {profile.gender ? (profile.gender === 'male' ? 'Nam' : profile.gender === 'female' ? 'Nữ' : 'Khác') : '-'}
                                        </p>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="text-sm text-gray-500">Địa chỉ</label>
                                        <p className="font-medium text-gray-900">{profile.address || '-'}</p>
                                    </div>
                                </div>

                                {/* Avatar */}
                                {profile.photoURL && (
                                    <div className="mt-4">
                                        <label className="text-sm text-gray-500">Ảnh đại diện</label>
                                        <div className="mt-2">
                                            <Image
                                                src={profile.photoURL}
                                                alt="Avatar"
                                                width={96}
                                                height={96}
                                                className="w-24 h-24 rounded-full object-cover border-2 border-gray-300"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className="mt-6 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 transition"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
}

// Modal cộng/trừ điểm (client-side)
function PointModal({
    user,
    onClose,
    onConfirm,
    isDeduct = false,
}: {
    user: User;
    onClose: () => void;
    onConfirm: (amount: number) => void;
    isDeduct?: boolean;
}) {
    const [amount, setAmount] = useState<number>(0);
    const [processing, setProcessing] = useState(false);

    const submit = async () => {
        if (amount <= 0) return alert('Vui lòng nhập số điểm hợp lệ');
        if (isDeduct && amount > (user.points || 0)) {
            return alert('Số điểm trừ không được vượt quá điểm hiện tại');
        }
        setProcessing(true);
        try {
            await onConfirm(amount);
        } catch (e) {
            console.error(e);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>
            <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6 z-10">
                <h3 className="text-lg font-semibold mb-2">
                    {isDeduct ? 'Trừ điểm cho: ' : 'Cộng điểm cho: '}{user.name}
                </h3>
                <p className="text-sm text-gray-500 mb-4">Điểm hiện tại: {typeof user.points === 'number' ? user.points : '-'}</p>

                <label className="block text-sm font-medium text-gray-700">Số điểm</label>
                <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="mt-2 w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    min={0}
                />

                {isDeduct && (
                    <p className="mt-2 text-xs text-red-600">
                        Điểm sau khi trừ: {typeof user.points === 'number' ? ((user.points || 0) - amount) : '-'}
                    </p>
                )}

                <div className="mt-4 flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg border">Hủy</button>
                    <button
                        onClick={submit}
                        disabled={processing}
                        className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${isDeduct ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                    >
                        {processing ? 'Đang xử lý...' : (isDeduct ? 'Xác nhận trừ' : 'Xác nhận cộng')}
                    </button>
                </div>
            </div>
        </div>
    );
}