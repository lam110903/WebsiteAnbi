'use client';
import React, { useEffect, useState, useCallback } from "react";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import { User, BadgeQuestionMark, Award, TrendingUp, Users, Zap, Crown, CheckCircle, X } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import SidebarUser from "../../components/ui/Slidebar user";
import Image from 'next/image';
import { useRouter } from 'next/navigation';

function AccountPage() {
    const { user, loading } = useFirebaseAuth();
    const [webUserMeta, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number } | null>(null);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const router = useRouter();

    // Personal info state
    const [displayName, setDisplayName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [gender, setGender] = useState('');
    const [address, setAddress] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

    // Field validation errors
    const [errors, setErrors] = useState<{
        displayName?: string;
        phoneNumber?: string;
        dateOfBirth?: string;
        gender?: string;
        address?: string;
    }>({});

    // Rank modal state
    const [showRankModal, setShowRankModal] = useState(false);

    // Validation functions
    const validateDisplayName = (value: string) => {
        if (!value || value.trim() === '') {
            return 'Họ và tên không được để trống';
        }
        if (value.trim().length < 2) {
            return 'Họ và tên phải có ít nhất 2 ký tự';
        }
        if (value.trim().length > 50) {
            return 'Họ và tên không được vượt quá 50 ký tự';
        }
        return '';
    };

    const validatePhoneNumber = (value: string) => {
        if (!value) return '';
        const phoneRegex = /^(0)[0-9]{9}$/;
        if (!phoneRegex.test(value.replace(/\s/g, ''))) {
            return 'Số điện thoại phải bắt đầu với 0 và có 10 chữ số';
        }
        return '';
    };

    const validateDateOfBirth = (value: string) => {
        if (!value) return '';
        const birthDate = new Date(value);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        if (birthDate > today) {
            return 'Ngày sinh không được trong tương lai';
        }
        if (age < 18) {
            return 'Bạn phải từ 18 tuổi trở lên';
        }
        if (age > 120) {
            return 'Ngày sinh không hợp lệ';
        }
        return '';
    };

    const validateGender = (value: string) => {
        if (!value) {
            return 'Vui lòng chọn giới tính';
        }
        return '';
    };

    const validateAddress = (value: string) => {
        if (!value || value.trim() === '') {
            return 'Địa chỉ không được để trống';
        }
        if (value.trim().length < 5) {
            return 'Địa chỉ phải có ít nhất 5 ký tự';
        }
        if (value.trim().length > 200) {
            return 'Địa chỉ không được vượt quá 200 ký tự';
        }
        return '';
    };

    // Update errors when fields change
    const handleDisplayNameChange = (value: string) => {
        setDisplayName(value);
        setErrors(prev => ({
            ...prev,
            displayName: validateDisplayName(value)
        }));
    };

    const handlePhoneNumberChange = (value: string) => {
        setPhoneNumber(value);
        setErrors(prev => ({
            ...prev,
            phoneNumber: validatePhoneNumber(value)
        }));
    };

    const handleDateOfBirthChange = (value: string) => {
        setDateOfBirth(value);
        setErrors(prev => ({
            ...prev,
            dateOfBirth: validateDateOfBirth(value)
        }));
    };

    const handleGenderChange = (value: string) => {
        setGender(value);
        setErrors(prev => ({
            ...prev,
            gender: validateGender(value)
        }));
    };

    const handleAddressChange = (value: string) => {
        setAddress(value);
        setErrors(prev => ({
            ...prev,
            address: validateAddress(value)
        }));
    };

    // Check if form is valid
    const isFormValid = () => {
        return (
            displayName.trim() !== '' &&
            !errors.displayName &&
            !errors.phoneNumber &&
            !errors.dateOfBirth &&
            !errors.gender &&
            !errors.address
        );
    };

    // Function to reload user data from database
    const reloadUserData = async () => {
        if (!user) return;
        try {
            const res = await fetch(`/api/user/${user.uid}/profile`);
            if (res.ok) {
                const data = await res.json();
                if (data.success && data.profile) {
                    setDisplayName(data.profile.displayName || '');
                    setPhoneNumber(data.profile.phoneNumber || '');
                    setDateOfBirth(data.profile.dateOfBirth || '');
                    setGender(data.profile.gender || '');
                    setAddress(data.profile.address || '');
                }
            }
        } catch (e) {
            console.error('Failed to reload profile', e);
        }
    };

    // Function to load avatar from database
    const loadAvatarFromDatabase = useCallback(async () => {
        if (!user) return;
        try {
            console.log('Loading avatar from database for uid:', user.uid);
            const res = await fetch(`/api/user/${user.uid}?t=${Date.now()}`, {
                method: 'GET',
                cache: 'no-store',
            });
            const data = await res.json();
            console.log('Avatar load response:', data);
            if (data.success && data.photoURL && data.photoURL.trim() !== '') {
                console.log('Setting avatar URL:', data.photoURL);
                setAvatarUrl(data.photoURL);
            } else {
                console.log('No valid photoURL in response, current state:', { photoURL: data.photoURL, success: data.success });
            }
        } catch (err) {
            console.error('Failed to load avatar from database:', err);
        }
    }, [user]);

    useEffect(() => {
        if (user?.photoURL) setAvatarUrl(user.photoURL);
        if (user?.displayName) setDisplayName(user.displayName);
        if (user?.phoneNumber) setPhoneNumber(user.phoneNumber);
        // Load avatar from database on mount
        loadAvatarFromDatabase();
    }, [user, loadAvatarFromDatabase]);

    // Load existing personal info from database
    useEffect(() => {
        if (!user) return;
        (async () => {
            try {
                const res = await fetch(`/api/user/${user.uid}/profile`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.profile) {
                        setDisplayName(data.profile.displayName || user.displayName || '');
                        setPhoneNumber(data.profile.phoneNumber || user.phoneNumber || '');
                        setDateOfBirth(data.profile.dateOfBirth || '');
                        setGender(data.profile.gender || '');
                        setAddress(data.profile.address || '');
                    }
                }
            } catch (e) {
                console.error('Failed to load profile', e);
            }
        })();
    }, [user]);

    // Function để fetch dữ liệu user từ server
    const fetchWebUserMeta = useCallback(async () => {
        if (!user) return;
        try {
            const res = await fetch(`/api/admin/users/list?t=${Date.now()}`, {
                cache: 'no-store',
            });
            if (!res.ok) return;
            const data = await res.json();
            const match = (data.users || []).find((u: { id: string }) => u.id === user.uid);
            if (match) {
                setWebUserMeta({
                    balance: typeof match.balance === 'number' ? match.balance : 0,
                    totalRecharged: typeof match.totalRecharged === 'number' ? match.totalRecharged : 0,
                    group: match.group || 'Member',
                    points: typeof match.points === 'number' ? match.points : 0,
                });
            } else {
                setWebUserMeta({ balance: 0, totalRecharged: 0, group: 'Member', points: 0 });
            }
        } catch (e) {
            console.error('Failed to fetch web user meta', e);
        }
    }, [user]);

    // Load initial data và setup polling để cập nhật realtime
    useEffect(() => {
        if (!user) return;

        // Load immediately
        fetchWebUserMeta();

        // Setup polling mỗi 5 giây để cập nhật dữ liệu từ admin
        const interval = setInterval(() => {
            fetchWebUserMeta();
        }, 5000);

        return () => clearInterval(interval);
    }, [user, fetchWebUserMeta]);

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
                        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900">Tổng quan</h2>
                                <div className="relative flex items-center group">
                                    {/* Phần chữ chú thích (Tooltip) */}
                                    <span className="absolute right-full mr-2 whitespace-nowrap bg-gray-800 text-white text-xs px-2 py-1 rounded 
                   opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                        Xem thông tin hạng
                                    </span>

                                    {/* Button chính */}
                                    <button
                                        onClick={() => router.push('/user/inforrank')}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition"
                                    >
                                        <BadgeQuestionMark size={20} className="text-gray-500" />
                                    </button>
                                </div>
                            </div>

                            {/* User Info Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Tên đăng nhập</p>
                                    <p className="font-medium text-gray-900">{user.displayName || user.email?.split('@')[0] || 'Chưa cập nhật'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Email</p>
                                    <p className="font-medium text-gray-900">{user.email}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Họ và tên</p>
                                    <p className="font-medium text-gray-900">{user.displayName || 'Chưa cập nhật'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Nhóm khách hàng</p>
                                    <p className="font-medium text-gray-900">{webUserMeta ? webUserMeta.group : 'Member'}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Số dư</p>
                                    <p className="font-medium text-gray-900">{webUserMeta ? webUserMeta.balance.toLocaleString() + 'đ' : '0đ'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Đã tích lũy</p>
                                    <p className="font-medium text-gray-900">{webUserMeta ? webUserMeta.totalRecharged.toLocaleString() + 'đ' : '0đ'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Điểm tích lũy</p>
                                    <p className="font-medium text-gray-900">{webUserMeta ? webUserMeta.points : 0}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500 mb-1">Ngày tham gia</p>
                                    <p className="font-medium text-gray-900">
                                        {user.metadata?.creationTime
                                            ? new Date(user.metadata.creationTime).toLocaleString('vi-VN')
                                            : 'Không xác định'
                                        }
                                    </p>
                                </div>
                            </div>

                            {/* Avatar Section - Display Only */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pt-6 border-t border-gray-200">
                                <div className="relative">
                                    {avatarUrl ? (
                                        <Image
                                            src={avatarUrl}
                                            alt={user.displayName || 'User'}
                                            width={100}
                                            height={100}
                                            className="w-24 h-24 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center">
                                            <User size={40} className="text-gray-400" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <h3 className="text-sm font-medium text-gray-700">Ảnh đại diện của bạn</h3>
                                </div>
                            </div>
                        </div>

                        {/* Cá nhân Section */}
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-bold text-gray-900 mb-6">Cá nhân</h2>
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                                <div className="flex items-start gap-3">
                                    <div className="text-blue-500 text-lg">⚠️</div>
                                    <div>
                                        <h3 className="font-semibold text-blue-700 mb-1">
                                            Lưu ý quan trọng
                                        </h3>
                                        <p className="text-sm text-gray-700 leading-6">
                                            Vui lòng cập nhật đầy đủ và chính xác thông tin cá nhân để đảm bảo sử dụng dịch vụ hiệu quả và chính xác.
                                            Thông tin của bạn sẽ được bảo mật theo chính sách của hệ thống.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <form
                                onSubmit={async (e) => {
                                    e.preventDefault();
                                    setSaveError(null);
                                    setSaveSuccess(null);
                                    setIsSaving(true);

                                    try {
                                        // Validate before submit
                                        if (!displayName || displayName.trim() === '') {
                                            setSaveError('Họ và tên không được để trống');
                                            setIsSaving(false);
                                            return;
                                        }

                                        console.log('Submitting profile update:', {
                                            displayName,
                                            phoneNumber,
                                            dateOfBirth,
                                            gender,
                                            address,
                                            uid: user.uid,
                                        });

                                        const token = await user.getIdToken()
                                        console.log('Token obtained, user.uid:', user.uid)

                                        const res = await fetch(`/api/user/${user.uid}/profile`, {
                                            method: 'PUT',
                                            headers: {
                                                'Content-Type': 'application/json',
                                                'Authorization': `Bearer ${token}`
                                            },
                                            body: JSON.stringify({
                                                displayName,
                                                phoneNumber,
                                                dateOfBirth,
                                                gender,
                                                address,
                                            }),
                                        });

                                        const data = await res.json();
                                        console.log('Response from profile update:', { status: res.status, data });

                                        if (!data.success) {
                                            setSaveError(data.error || 'Lỗi lưu thông tin');
                                            return;
                                        }

                                        setSaveSuccess('Thông tin đã được lưu thành công!');
                                        // Reload data from database
                                        await reloadUserData();
                                        setTimeout(() => setSaveSuccess(null), 3000);
                                    } catch (err) {
                                        console.error('Error saving profile:', err);
                                        setSaveError('Lỗi không xác định khi lưu thông tin');
                                    } finally {
                                        setIsSaving(false);
                                    }
                                }}
                                className="space-y-6"
                            >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-2">Họ và tên <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            value={displayName}
                                            onChange={(e) => handleDisplayNameChange(e.target.value)}
                                            placeholder="Nhập họ và tên"
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.displayName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                }`}
                                        />
                                        {errors.displayName && (
                                            <p className="text-sm text-red-500 mt-1">{errors.displayName}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-2">Số điện thoại</label>
                                        <input
                                            type="tel"
                                            value={phoneNumber}
                                            onChange={(e) => handlePhoneNumberChange(e.target.value)}
                                            placeholder="0xxxxxxxxx"
                                            maxLength={10}
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.phoneNumber ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                }`}
                                        />
                                        {errors.phoneNumber && (
                                            <p className="text-sm text-red-500 mt-1">{errors.phoneNumber}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-2">Ngày sinh</label>
                                        <input
                                            type="date"
                                            value={dateOfBirth}
                                            onChange={(e) => handleDateOfBirthChange(e.target.value)}
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.dateOfBirth ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                }`}
                                        />
                                        {errors.dateOfBirth && (
                                            <p className="text-sm text-red-500 mt-1">{errors.dateOfBirth}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-500 mb-2">Giới tính <span className="text-red-500">*</span></label>
                                        <select
                                            value={gender}
                                            onChange={(e) => handleGenderChange(e.target.value)}
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.gender ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                }`}
                                        >
                                            <option value="">Chọn giới tính</option>
                                            <option value="male">Nam</option>
                                            <option value="female">Nữ</option>
                                            <option value="other">Khác</option>
                                        </select>
                                        {errors.gender && (
                                            <p className="text-sm text-red-500 mt-1">{errors.gender}</p>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm text-gray-500 mb-2">Địa chỉ <span className="text-red-500">*</span></label>
                                        <input
                                            type="text"
                                            value={address}
                                            onChange={(e) => handleAddressChange(e.target.value)}
                                            placeholder="Nhập địa chỉ"
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.address ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                }`}
                                        />
                                        {errors.address && (
                                            <p className="text-sm text-red-500 mt-1">{errors.address}</p>
                                        )}
                                    </div>
                                </div>

                                {saveError && (
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                        <p className="text-sm text-red-700">{saveError}</p>
                                    </div>
                                )}

                                {saveSuccess && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                        <p className="text-sm text-green-700">{saveSuccess}</p>
                                    </div>
                                )}

                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={isSaving || !isFormValid()}
                                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}
export default AccountPage;
