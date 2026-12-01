'use client';
import React, { useEffect, useState, useCallback } from "react";
import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import { User, BadgeQuestionMark, ChevronDown, ChevronUp } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import SidebarUser from "../../components/ui/Slidebar user";
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { updateUserProfile } from '../../lib/firebase';
import MyPostsSection from './components/MyPostsSection';

function AccountPage() {
    const { user, loading } = useFirebaseAuth();
    const [webUserMeta, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number; trustLevel: number } | null>(null);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const router = useRouter();

    // Personal info state
    const [displayName, setDisplayName] = useState('');
    const [nickname, setNickname] = useState('');
    const [introduction, setIntroduction] = useState('');
    const [skillsText, setSkillsText] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [gender, setGender] = useState('');
    const [address, setAddress] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
    const [isPersonalSectionOpen, setIsPersonalSectionOpen] = useState(false);
    const [isAvatarSaving, setIsAvatarSaving] = useState(false);
    const [avatarError, setAvatarError] = useState<string | null>(null);
    const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
    const trustLevel = webUserMeta?.trustLevel ?? 100;

    // Field validation errors
    const [errors, setErrors] = useState<{
        nickname?: string;
        introduction?: string;
        skillsText?: string;
        phoneNumber?: string;
        dateOfBirth?: string;
        gender?: string;
        address?: string;
    }>({});

    // Validation functions
    const validateNickname = (value: string) => {
        if (!value) return '';
        if (value.trim().length > 30) {
            return 'Biệt danh không được vượt quá 30 ký tự';
        }
        return '';
    };

    const validateSkillsText = (value: string) => {
        if (!value.trim()) return '';

        const skills = value
            .split('\n')
            .map((skill) => skill.trim())
            .filter((skill) => skill.length > 0);

        if (skills.length > 20) {
            return 'Tối đa 20 kỹ năng';
        }

        const hasTooLongSkill = skills.some((skill) => skill.length > 60);
        if (hasTooLongSkill) {
            return 'Mỗi kỹ năng không được vượt quá 60 ký tự';
        }

        return '';
    };

    const validateIntroduction = (value: string) => {
        if (!value) return '';
        if (value.trim().length > 500) {
            return 'Mô tả giới thiệu không được vượt quá 500 ký tự';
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
    const handleNicknameChange = (value: string) => {
        setNickname(value);
        setErrors(prev => ({
            ...prev,
            nickname: validateNickname(value)
        }));
    };

    const handleSkillsTextChange = (value: string) => {
        setSkillsText(value);
        setErrors(prev => ({
            ...prev,
            skillsText: validateSkillsText(value)
        }));
    };

    const handleIntroductionChange = (value: string) => {
        setIntroduction(value);
        setErrors(prev => ({
            ...prev,
            introduction: validateIntroduction(value)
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
            !errors.nickname &&
            !errors.introduction &&
            !errors.skillsText &&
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
                    setNickname(data.profile.nickname || '');
                    setIntroduction(data.profile.introduction || '');
                    setSkillsText(Array.isArray(data.profile.skills) ? data.profile.skills.join('\n') : '');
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

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!user) return;

        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setAvatarError(null);
        setAvatarSuccess(null);

        if (!file.type.startsWith('image/')) {
            setAvatarError('Chỉ chấp nhận tệp ảnh.');
            return;
        }

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            setAvatarError('Ảnh đại diện tối đa 5MB.');
            return;
        }

        setIsAvatarSaving(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const uploadRes = await fetch('/api/cloudinary-upload', {
                method: 'POST',
                body: formData,
            });
            const uploadData = await uploadRes.json();

            if (!uploadRes.ok || !uploadData?.url) {
                throw new Error(uploadData?.error || 'Không thể tải ảnh lên.');
            }

            const saveRes = await fetch(`/api/user/${user.uid}/avatar`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ photoURL: uploadData.url }),
            });
            const saveData = await saveRes.json();

            if (!saveRes.ok || !saveData?.success) {
                throw new Error(saveData?.error || 'Không thể cập nhật ảnh đại diện.');
            }

            // Update Firebase auth profile and force refresh
            try {
                await updateUserProfile(user, { photoURL: uploadData.url });
                // Force Firebase to reload auth state
                await user.reload();

                // Update all forum posts by this user with new avatar
                try {
                    const idToken = await user.getIdToken(true);
                    await fetch('/api/forum/posts/update-author-avatar', {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${idToken}`,
                        },
                        body: JSON.stringify({
                            photoURL: uploadData.url,
                            displayName: user.displayName,
                        }),
                    });
                } catch (forumErr) {
                    console.error('Error updating forum posts avatar:', forumErr);
                    // Continue anyway - avatar is updated in user profile
                }

                // Dispatch custom event to notify Profile component and ForumPostList
                window.dispatchEvent(new CustomEvent('avatarUpdated', { detail: { photoURL: uploadData.url } }));
            } catch (updateErr) {
                console.error('Firebase profile update error:', updateErr);
                // Continue anyway - avatar is saved to database
            }

            setAvatarUrl(uploadData.url);
            setAvatarSuccess('Cập nhật ảnh đại diện thành công.');
            setTimeout(() => setAvatarSuccess(null), 3000);
        } catch (err) {
            console.error('Avatar update error:', err);
            setAvatarError(err instanceof Error ? err.message : 'Lỗi cập nhật ảnh đại diện.');
        } finally {
            setIsAvatarSaving(false);
        }
    };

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
                        setNickname(data.profile.nickname || '');
                        setIntroduction(data.profile.introduction || '');
                        setSkillsText(Array.isArray(data.profile.skills) ? data.profile.skills.join('\n') : '');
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
        if (!user || document.visibilityState !== 'visible') return;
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
                    trustLevel: typeof match.trustLevel === 'number' ? match.trustLevel : 100,
                });
            } else {
                setWebUserMeta({ balance: 0, totalRecharged: 0, group: 'Member', points: 0, trustLevel: 100 });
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

        const interval = setInterval(fetchWebUserMeta, 60_000);
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') fetchWebUserMeta();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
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
                    <div className="lg:w-64 shrink-0">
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

                            <div className={`mb-8 rounded-xl border p-4 ${trustLevel < 50
                                ? 'border-red-200 bg-red-50/70'
                                : trustLevel <= 60
                                    ? 'border-amber-200 bg-amber-50/70'
                                    : 'border-emerald-100 bg-emerald-50/60'
                                }`}>
                                <div className="mb-2 flex items-center justify-between gap-2">
                                    <p className={`text-sm font-semibold ${trustLevel < 50 ? 'text-red-800' : trustLevel <= 60 ? 'text-amber-800' : 'text-emerald-800'}`}>Mức độ uy tín của bạn</p>
                                    <span className={`text-sm font-bold ${trustLevel < 50 ? 'text-red-700' : trustLevel <= 60 ? 'text-amber-700' : 'text-emerald-700'}`}>{trustLevel}%</span>
                                </div>
                                <div className={`h-2.5 w-full overflow-hidden rounded-full ${trustLevel < 50 ? 'bg-red-100' : trustLevel <= 60 ? 'bg-amber-100' : 'bg-emerald-100'}`}>
                                    <div
                                        className={`h-full rounded-full transition-all ${trustLevel < 50 ? 'bg-red-500' : trustLevel <= 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                        style={{ width: `${trustLevel}%` }}
                                        aria-label="Mức độ uy tín"
                                    />
                                </div>
                                {trustLevel < 50 ? (
                                    <p className="mt-2 text-xs font-medium text-red-700">Cảnh báo đỏ: Mức uy tín đang thấp, vui lòng cải thiện hoạt động tài khoản.</p>
                                ) : trustLevel <= 60 ? (
                                    <p className="mt-2 text-xs font-medium text-amber-700">Cảnh báo vàng: Mức uy tín đang ở ngưỡng cần chú ý.</p>
                                ) : (
                                    <p className="mt-2 text-xs text-emerald-700">Mức uy tín đang ổn định và an toàn.</p>
                                )}
                            </div>

                            {/* Avatar Section */}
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
                                    <p className="text-xs text-gray-500">Định dạng ảnh, dung lượng tối đa 5MB.</p>
                                    <div className="flex items-center gap-2">
                                        <label className="inline-flex cursor-pointer items-center rounded-lg bg-blue-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-600">
                                            {isAvatarSaving ? 'Đang tải...' : 'Chọn ảnh mới'}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleAvatarChange}
                                                className="hidden"
                                                disabled={isAvatarSaving}
                                            />
                                        </label>
                                    </div>
                                    {avatarError && <p className="text-xs font-medium text-red-600">{avatarError}</p>}
                                    {avatarSuccess && <p className="text-xs font-medium text-green-600">{avatarSuccess}</p>}
                                </div>
                            </div>
                        </div>

                        {/* Cá nhân Section */}
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Thông tin cá nhân</h2>
                                    {!isPersonalSectionOpen && (
                                        <p className="mt-1 text-sm text-gray-500">
                                            {displayName || 'Chưa cập nhật họ tên'} • {nickname || 'Chưa có biệt danh'}
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsPersonalSectionOpen((prev) => !prev)}
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                                >
                                    {isPersonalSectionOpen ? (
                                        <>
                                            Thu gọn
                                            <ChevronUp size={16} />
                                        </>
                                    ) : (
                                        <>
                                            Mở rộng
                                            <ChevronDown size={16} />
                                        </>
                                    )}
                                </button>
                            </div>

                            {isPersonalSectionOpen && (
                                <>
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
                                                    nickname,
                                                    introduction,
                                                    skillsText,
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
                                                        nickname,
                                                        introduction,
                                                        skills: skillsText
                                                            .split('\n')
                                                            .map((skill) => skill.trim())
                                                            .filter((skill) => skill.length > 0),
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
                                                <label className="block text-sm text-gray-500 mb-2">
                                                    Họ và tên <span className="text-red-500">*</span>
                                                    <span className="ml-2 text-xs text-gray-400">(Không thể chỉnh sửa)</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={displayName}
                                                    readOnly
                                                    placeholder="Nhập họ và tên"
                                                    className="w-full cursor-not-allowed border border-gray-300 bg-gray-100 px-4 py-2 rounded-lg focus:outline-none"
                                                />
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
                                                <label className="block text-sm text-gray-500 mb-2">Biệt danh</label>
                                                <input
                                                    type="text"
                                                    value={nickname}
                                                    onChange={(e) => handleNicknameChange(e.target.value)}
                                                    placeholder="Nhập biệt danh"
                                                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.nickname ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                        }`}
                                                />
                                                {errors.nickname && (
                                                    <p className="text-sm text-red-500 mt-1">{errors.nickname}</p>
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
                                                <label className="block text-sm text-gray-500 mb-2">Mô tả giới thiệu</label>
                                                <textarea
                                                    value={introduction}
                                                    onChange={(e) => handleIntroductionChange(e.target.value)}
                                                    placeholder="Giới thiệu ngắn về bạn..."
                                                    className={`min-h-24 w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.introduction ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                        }`}
                                                />
                                                <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                                                    <span>Tối đa 500 ký tự</span>
                                                    <span>{introduction.trim().length}/500</span>
                                                </div>
                                                {errors.introduction && (
                                                    <p className="text-sm text-red-500 mt-1">{errors.introduction}</p>
                                                )}
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="block text-sm text-gray-500 mb-2">Kỹ năng</label>
                                                <textarea
                                                    value={skillsText}
                                                    onChange={(e) => handleSkillsTextChange(e.target.value)}
                                                    placeholder={'Mỗi kỹ năng một dòng\nVí dụ:\nSEO\nContent Marketing\nGoogle Ads'}
                                                    className={`min-h-28 w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.skillsText ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'
                                                        }`}
                                                />
                                                <p className="mt-1 text-xs text-gray-500">Mỗi dòng sẽ được lưu thành một gạch đầu dòng kỹ năng.</p>
                                                {errors.skillsText && (
                                                    <p className="text-sm text-red-500 mt-1">{errors.skillsText}</p>
                                                )}
                                                {!errors.skillsText && skillsText.trim() && (
                                                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
                                                        {skillsText
                                                            .split('\n')
                                                            .map((skill) => skill.trim())
                                                            .filter((skill) => skill.length > 0)
                                                            .map((skill, index) => (
                                                                <li key={`${skill}-${index}`}>{skill}</li>
                                                            ))}
                                                    </ul>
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
                                </>
                            )}
                        </div>

                        <MyPostsSection userUid={user.uid} />
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}
export default AccountPage;
