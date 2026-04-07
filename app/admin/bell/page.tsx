'use client';
import { useState, FormEvent, useEffect } from 'react';

interface Notification {
    _id: string;
    id?: number;
    title: string;
    content: string;
    link: string | null;
    recipientIds?: string[] | 'all';
    createdAt: string;
}

interface User {
    uid: string;
    email: string;
    displayName: string;
    label: string;
}

function Bell() {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [link, setLink] = useState('');
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(true);
    const [sendToAll, setSendToAll] = useState(true);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [showUserDropdown, setShowUserDropdown] = useState(false);
    const [searchUserInput, setSearchUserInput] = useState('');

    // Fetch notifications on mount
    useEffect(() => {
        fetchNotifications();
    }, []);

    // Fetch users when switching to select mode
    useEffect(() => {
        if (!sendToAll && users.length === 0) {
            fetchUsers();
        }
    }, [sendToAll, users.length]);

    const fetchNotifications = async () => {
        try {
            setLoadingNotifications(true);
            const response = await fetch('/api/notifications');
            const data = await response.json();

            if (data.success) {
                setNotifications(data.data);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
            setErrorMessage('Lỗi khi tải danh sách thông báo');
        } finally {
            setLoadingNotifications(false);
        }
    };

    const fetchUsers = async () => {
        try {
            setLoadingUsers(true);
            const response = await fetch('/api/users-list');
            const data = await response.json();

            if (data.success) {
                setUsers(data.data);
            }
        } catch (error) {
            console.error('Error fetching users:', error);
            setErrorMessage('Lỗi khi tải danh sách tài khoản');
        } finally {
            setLoadingUsers(false);
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMessage('');

        if (!title.trim() || !content.trim()) {
            setErrorMessage('Vui lòng nhập tiêu đề và nội dung');
            return;
        }

        if (!sendToAll && selectedUsers.length === 0) {
            setErrorMessage('Vui lòng chọn ít nhất một tài khoản nhận thông báo');
            return;
        }

        setLoading(true);

        try {
            const response = await fetch('/api/notifications', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: title.trim(),
                    content: content.trim(),
                    link: link.trim() || null,
                    sendToAll,
                    recipientIds: sendToAll ? undefined : selectedUsers,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setErrorMessage(data.error || 'Lỗi khi tạo thông báo');
                return;
            }

            setTitle('');
            setContent('');
            setLink('');
            setSelectedUsers([]);
            setSendToAll(true);
            setSuccessMessage('Thông báo đã được tạo thành công!');
            setTimeout(() => setSuccessMessage(''), 3000);

            // Refresh notifications list
            fetchNotifications();
        } catch (error) {
            console.error('Error creating notification:', error);
            setErrorMessage('Lỗi khi tạo thông báo');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn có chắc chắn muốn xóa thông báo này?')) {
            return;
        }

        try {
            const response = await fetch(`/api/notifications?id=${id}`, {
                method: 'DELETE',
            });

            const data = await response.json();

            if (!response.ok) {
                setErrorMessage(data.error || 'Lỗi khi xóa thông báo');
                return;
            }

            setSuccessMessage('Thông báo đã được xóa thành công!');
            setTimeout(() => setSuccessMessage(''), 3000);
            fetchNotifications();
        } catch (error) {
            console.error('Error deleting notification:', error);
            setErrorMessage('Lỗi khi xóa thông báo');
        }
    };

    const handleUserToggle = (uid: string) => {
        setSelectedUsers(prev =>
            prev.includes(uid)
                ? prev.filter(id => id !== uid)
                : [...prev, uid]
        );
    };

    const handleSelectAllUsers = () => {
        if (selectedUsers.length === users.length) {
            setSelectedUsers([]);
        } else {
            setSelectedUsers(users.map(u => u.uid));
        }
    };

    const filteredUsers = users.filter(user =>
        user.label.toLowerCase().includes(searchUserInput.toLowerCase())
    );

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold mb-6 text-gray-800">Quản lý Chuông</h1>

            {/* Form tạo thông báo */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h2 className="text-2xl font-semibold mb-4 text-gray-700">Tạo Thông Báo Mới</h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Tiêu đề */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Tiêu Đề <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Nhập tiêu đề thông báo"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            maxLength={100}
                            disabled={loading}
                        />
                        <p className="text-xs text-gray-500 mt-1">{title.length}/100 ký tự</p>
                    </div>

                    {/* Nội dung */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Nội Dung <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Nhập nội dung thông báo"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            rows={5}
                            maxLength={1000}
                            disabled={loading}
                        />
                        <p className="text-xs text-gray-500 mt-1">{content.length}/1000 ký tự</p>
                    </div>

                    {/* Link (tùy chọn) */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Link (Tùy chọn)
                        </label>
                        <input
                            type="url"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            placeholder="https://example.com"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            disabled={loading}
                        />
                        <p className="text-xs text-gray-500 mt-1">Để trống nếu không có link</p>
                    </div>

                    {/* Recipient Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                            Gửi tới <span className="text-red-500">*</span>
                        </label>

                        <div className="space-y-3">
                            {/* Send to All Option */}
                            <div className="flex items-center">
                                <input
                                    type="radio"
                                    id="send-to-all"
                                    name="recipient-type"
                                    checked={sendToAll}
                                    onChange={() => setSendToAll(true)}
                                    className="w-4 h-4 text-blue-600 cursor-pointer"
                                    disabled={loading}
                                />
                                <label htmlFor="send-to-all" className="ml-2 text-sm text-gray-700 cursor-pointer">
                                    🌍 Tất cả tài khoản ({users.length} người dùng)
                                </label>
                            </div>

                            {/* Select Specific Users Option */}
                            <div className="flex items-start">
                                <input
                                    type="radio"
                                    id="send-to-selected"
                                    name="recipient-type"
                                    checked={!sendToAll}
                                    onChange={() => setSendToAll(false)}
                                    className="w-4 h-4 text-blue-600 cursor-pointer mt-1"
                                    disabled={loading}
                                />
                                <label htmlFor="send-to-selected" className="ml-2 text-sm text-gray-700 cursor-pointer">
                                    👥 Chọn tài khoản cụ thể
                                </label>
                            </div>

                            {/* User Selection Dropdown */}
                            {!sendToAll && (
                                <div className="ml-6 space-y-2">
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setShowUserDropdown(!showUserDropdown)}
                                            disabled={loading || loadingUsers}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-left text-gray-800 hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed flex items-center justify-between"
                                        >
                                            <span>
                                                {selectedUsers.length === 0
                                                    ? 'Chọn tài khoản...'
                                                    : `${selectedUsers.length} tài khoản được chọn`}
                                            </span>
                                            <svg
                                                className={`w-4 h-4 transition ${showUserDropdown ? 'rotate-180' : ''}`}
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                            </svg>
                                        </button>

                                        {showUserDropdown && (
                                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto">
                                                {/* Search Input */}
                                                <div className="sticky top-0 bg-white p-2 border-b border-gray-200">
                                                    <input
                                                        type="text"
                                                        value={searchUserInput}
                                                        onChange={(e) => setSearchUserInput(e.target.value)}
                                                        placeholder="Tìm kiếm tài khoản..."
                                                        className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>

                                                {/* Select All / Deselect All */}
                                                <div className="px-3 py-2 border-b border-gray-200 hover:bg-gray-50">
                                                    <label className="flex items-center cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedUsers.length === users.length && users.length > 0}
                                                            onChange={handleSelectAllUsers}
                                                            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                                                        />
                                                        <span className="ml-2 text-sm font-medium text-gray-700">
                                                            {selectedUsers.length === users.length && users.length > 0
                                                                ? 'Bỏ chọn tất cả'
                                                                : 'Chọn tất cả'}
                                                        </span>
                                                    </label>
                                                </div>

                                                {/* User List */}
                                                {loadingUsers ? (
                                                    <div className="p-3 text-center text-gray-500 text-sm">
                                                        Đang tải danh sách tài khoản...
                                                    </div>
                                                ) : filteredUsers.length === 0 ? (
                                                    <div className="p-3 text-center text-gray-500 text-sm">
                                                        {searchUserInput ? 'Không tìm thấy tài khoản' : 'Không có tài khoản nào'}
                                                    </div>
                                                ) : (
                                                    filteredUsers.map((user) => (
                                                        <div
                                                            key={user.uid}
                                                            className="px-3 py-2 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                                                        >
                                                            <label className="flex items-center cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedUsers.includes(user.uid)}
                                                                    onChange={() => handleUserToggle(user.uid)}
                                                                    className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                                                                />
                                                                <span className="ml-2 text-sm text-gray-700">
                                                                    {user.label}
                                                                </span>
                                                            </label>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Selected Users Tags */}
                                    {selectedUsers.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {selectedUsers.slice(0, 3).map((uid) => {
                                                const user = users.find(u => u.uid === uid);
                                                return (
                                                    <span
                                                        key={uid}
                                                        className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                                                    >
                                                        {user?.displayName || uid}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUserToggle(uid)}
                                                            className="hover:text-blue-900"
                                                        >
                                                            ✕
                                                        </button>
                                                    </span>
                                                );
                                            })}
                                            {selectedUsers.length > 3 && (
                                                <span className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
                                                    +{selectedUsers.length - 3} khác
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Nút gửi */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                    >
                        {loading ? 'Đang tạo...' : 'Tạo Thông Báo'}
                    </button>
                </form>

                {/* Thông báo thành công */}
                {successMessage && (
                    <div className="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg">
                        {successMessage}
                    </div>
                )}

                {/* Thông báo lỗi */}
                {errorMessage && (
                    <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                        {errorMessage}
                    </div>
                )}
            </div>

            {/* Danh sách thông báo */}
            <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-semibold mb-4 text-gray-700">
                    Danh Sách Thông Báo ({notifications.length})
                </h2>

                {loadingNotifications ? (
                    <p className="text-gray-500 text-center py-8">Đang tải...</p>
                ) : notifications.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">Chưa có thông báo nào</p>
                ) : (
                    <div className="space-y-4">
                        {notifications.map((notif) => (
                            <div
                                key={notif._id}
                                className="border border-gray-300 rounded-lg p-4 hover:shadow-md transition"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-800">{notif.title}</h3>
                                        <p className="text-gray-600 mt-2 whitespace-pre-wrap">{notif.content}</p>

                                        {notif.link && (
                                            <a
                                                href={notif.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-500 hover:text-blue-700 underline mt-2 inline-block"
                                            >
                                                → {notif.link}
                                            </a>
                                        )}

                                        {/* Recipient Info */}
                                        <div className="mt-3 pt-3 border-t border-gray-200">
                                            <p className="text-xs text-gray-500">
                                                📧 Gửi tới:{' '}
                                                {notif.recipientIds === 'all' || !notif.recipientIds
                                                    ? '🌍 Tất cả tài khoản'
                                                    : `👥 ${Array.isArray(notif.recipientIds) ? notif.recipientIds.length : 0} tài khoản`}
                                            </p>
                                        </div>

                                        <p className="text-xs text-gray-400 mt-2">
                                            {new Date(notif.createdAt).toLocaleString('vi-VN')}
                                        </p>
                                    </div>

                                    <button
                                        onClick={() => handleDelete(notif._id)}
                                        className="ml-4 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-sm font-semibold transition"
                                    >
                                        Xóa
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
export default Bell;