"use client";
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { User2, LogOut, ChevronDown, Wallet, Settings, ShoppingBag, Heart } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import LoginModal from '../ui/LoginModal';
import ConfirmLogoutModal from '../ui/ConfirmLogoutModal';

interface ProfileTexts {
    login: string;
    logout: string;
    confirmLogoutTitle: string;
    confirmLogoutMessage: string;
    confirmLogoutCancel: string;
    confirmLogoutConfirm: string;
}

interface ProfileProps {
    texts: ProfileTexts;
    variant?: 'desktop' | 'mobile' | 'compact';
    onMenuClose?: () => void; // Callback để đóng mobile menu sau khi click
}

function Profile({ texts, variant = 'desktop', onMenuClose }: ProfileProps) {
    const router = useRouter();
    const { user, loading, signInWithGoogle, signOut } = useFirebaseAuth();
    const [webUserMeta, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number } | null>(null);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);

    // Đóng modal khi user đăng nhập thành công và fetch web user meta
    useEffect(() => {
        if (!user) return;
        setShowLoginModal(false);
        (async () => {
            try {
                const res = await fetch('/api/admin/users/list');
                if (!res.ok) return setWebUserMeta(null);
                const data = await res.json();
                const userMatch = (data.users || []).find((u: { id: string; balance?: number; totalRecharged?: number; group?: string; points?: number }) => u.id === user.uid);
                if (userMatch) {
                    setWebUserMeta({
                        balance: typeof userMatch.balance === 'number' ? userMatch.balance : 0,
                        totalRecharged: typeof userMatch.totalRecharged === 'number' ? userMatch.totalRecharged : 0,
                        group: userMatch.group || 'Member',
                        points: typeof userMatch.points === 'number' ? userMatch.points : 0,
                    });
                } else {
                    setWebUserMeta({ balance: 0, totalRecharged: 0, group: 'Member', points: 0 });
                }
            } catch (err) {
                console.error('Fetch webUserMeta failed', err);
            }
        })();
    }, [user]);

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        if (!showDropdown) return;
        const handleClickOutside = () => setShowDropdown(false);
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showDropdown]);

    // Listen for avatar updates and refresh auth state
    useEffect(() => {
        const handleAvatarUpdated = async () => {
            if (user) {
                try {
                    // Reload user from Firebase to get updated photoURL
                    await user.reload();
                    // Force a small delay to ensure Firebase updates the reference
                    setTimeout(() => {
                        // Update user state by re-calling getIdTokenResult which triggers a refresh
                        user.getIdTokenResult(true);
                    }, 100);
                } catch (err) {
                    console.error('Error refreshing user after avatar update:', err);
                }
            }
        };

        window.addEventListener('avatarUpdated', handleAvatarUpdated);
        return () => window.removeEventListener('avatarUpdated', handleAvatarUpdated);
    }, [user]);

    const handleGoogleSignIn = async () => {
        if (!signInWithGoogle) return;
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
            onMenuClose?.();
        } catch (err) {
            console.error('Google sign-in failed', err);
            throw err;
        }
    };

    const handleLogout = async () => {
        try {
            await signOut();
            if (typeof window !== 'undefined') {
                window.location.reload();
            }
        } catch (e) {
            console.error(e);
        } finally {
            setShowLogoutConfirm(false);
        }
    };

    const openLoginModal = () => {
        setShowLoginModal(true);
    };

    function getInitials(name?: string | null, email?: string | null) {
        const source = name || email || '';
        const parts = source.split(/\s+/).filter(Boolean);
        if (parts.length === 0) return 'U';
        if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
        return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
    }

    // ==================== DESKTOP / COMPACT VERSION ====================
    if (variant === 'desktop' || variant === 'compact') {
        const isCompact = variant === 'compact';
        return (
            <>
                {loading ? (
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-gray-100 animate-pulse" />
                        {!isCompact && <div className="h-4 w-20 bg-gray-100 rounded animate-pulse" />}
                    </div>
                ) : user ? (
                    <div className="relative">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowDropdown(!showDropdown);
                            }}
                            className={isCompact
                                ? 'flex items-center gap-1 rounded-full border border-gray-200 bg-white px-1.5 py-1 shadow-sm transition hover:bg-gray-50'
                                : 'flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-gray-100 transition'
                            }
                        >
                            {user.photoURL ? (
                                <Image
                                    src={user.photoURL}
                                    alt={user.displayName || 'User'}
                                    width={isCompact ? 32 : 36}
                                    height={isCompact ? 32 : 36}
                                    className="rounded-full object-cover ring-2 ring-blue-100 shrink-0"
                                />
                            ) : (
                                <div className={`${isCompact ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm'} rounded-full bg-linear-to-br from-blue-500 to-purple-600 text-white flex items-center justify-center font-semibold`}>
                                    {getInitials(user.displayName, user.email)}
                                </div>
                            )}
                            {!isCompact && (
                                <span className="text-sm font-medium text-gray-700 max-w-30 truncate hidden xl:block">
                                    {user.displayName || user.email?.split('@')[0]}
                                </span>
                            )}
                            <ChevronDown
                                size={isCompact ? 14 : 16}
                                className={`text-gray-500 transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {/* Dropdown Menu */}
                        {showDropdown && (
                            <div
                                className="absolute right-0 top-full mt-2 w-56 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden animate-fade-in-down"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {/* User Info */}
                                <div className="px-4 py-3 bg-linear-to-r from-blue-50 to-purple-50 border-b border-gray-100">
                                    <p className="text-sm font-semibold text-gray-800 truncate">
                                        {user.displayName || 'Người dùng'}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                </div>

                                {/* Actions */}
                                <div className="py-2">
                                    {/* Số dư tài khoản */}
                                    <div className="px-4 py-2 border-b border-gray-100">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 text-gray-600">
                                                <Wallet size={16} />
                                                <span className="text-sm">Số dư tài khoản</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-blue-600">
                                                    {webUserMeta ? webUserMeta.balance.toLocaleString() + 'đ' : '0đ'}
                                                </span>
                                                <button
                                                    className="w-6 h-6 flex items-center justify-center bg-blue-500 text-white rounded-full text-xs font-bold hover:bg-blue-600 transition active:scale-95"
                                                    onClick={() => {
                                                        // Sau khi nạp thành công, reload lại thông tin user để cập nhật số dư
                                                        (async () => {
                                                            try {
                                                                const res = await fetch('/api/admin/users/list');
                                                                if (!res.ok) return;
                                                                const data = await res.json();
                                                                const match = (data.users || []).find((u: { id: string; balance?: number; totalRecharged?: number; group?: string; points?: number }) => u.id === user?.uid);
                                                                if (match) {
                                                                    setWebUserMeta({
                                                                        balance: typeof match.balance === 'number' ? match.balance : 0,
                                                                        totalRecharged: typeof match.totalRecharged === 'number' ? match.totalRecharged : 0,
                                                                        group: match.group || 'Member',
                                                                        points: typeof match.points === 'number' ? match.points : 0,
                                                                    });
                                                                }
                                                            } catch (e) {
                                                                console.error('Reload balance failed', e);
                                                            }
                                                        })();
                                                        router.push('/topup');
                                                    }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Quản lý tài khoản */}
                                    <button
                                        onClick={() => {
                                            setShowDropdown(false);
                                            router.push('/user/account');
                                        }}
                                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                                    >
                                        <Settings size={18} />
                                        <span>Quản lý tài khoản</span>
                                    </button>

                                    {/* Lịch sử đơn hàng */}
                                    <button
                                        onClick={() => {
                                            setShowDropdown(false);
                                            router.push('/user/orders');
                                        }}
                                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                                    >
                                        <ShoppingBag size={18} />
                                        <span>Lịch sử đơn hàng</span>
                                    </button>

                                    {/* Sản phẩm yêu thích */}
                                    <button
                                        onClick={() => {
                                            setShowDropdown(false);
                                            router.push('/user/favorites');
                                        }}
                                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                                    >
                                        <Heart size={18} />
                                        <span>Sản phẩm yêu thích</span>
                                    </button>                                    {/* Divider */}
                                    <div className="border-t border-gray-100 my-1"></div>

                                    {/* Đăng xuất */}
                                    <button
                                        onClick={() => {
                                            setShowDropdown(false);
                                            setShowLogoutConfirm(true);
                                        }}
                                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                                    >
                                        <LogOut size={18} />
                                        <span>{texts.logout}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <button
                        onClick={openLoginModal}
                        className={isCompact
                            ? 'flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100 active:scale-95'
                            : 'flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-linear-to-r from-orange-400 to-pink-500 rounded-full hover:opacity-90 transition shadow-lg shadow-orange-500/30 active:scale-95'
                        }
                    >
                        <User2 size={isCompact ? 16 : 18} />
                        <span className={isCompact ? 'hidden min-[390px]:inline' : ''}>{texts.login}</span>
                    </button>
                )}

                {/* Modals */}
                <LoginModal
                    open={showLoginModal}
                    onClose={() => setShowLoginModal(false)}
                    onGoogleSignIn={handleGoogleSignIn}
                />
                <ConfirmLogoutModal
                    open={showLogoutConfirm}
                    onClose={() => setShowLogoutConfirm(false)}
                    onConfirm={handleLogout}
                    title={texts.confirmLogoutTitle}
                    message={texts.confirmLogoutMessage}
                    cancelLabel={texts.confirmLogoutCancel}
                    confirmLabel={texts.confirmLogoutConfirm}
                />
            </>
        );
    }

    // ==================== MOBILE VERSION ====================
    return (
        <>
            {loading ? (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="h-12 w-12 rounded-full bg-gray-200 animate-pulse" />
                    <div className="flex-1">
                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-2" />
                        <div className="h-3 w-32 bg-gray-200 rounded animate-pulse" />
                    </div>
                </div>
            ) : user ? (
                <div className="flex flex-col gap-3">
                    {/* User Card */}
                    <div className="flex items-center gap-3 p-3 bg-linear-to-r from-blue-50 to-purple-50 rounded-xl">
                        {user.photoURL ? (
                            <Image
                                src={user.photoURL}
                                alt={user.displayName || 'User'}
                                width={48}
                                height={48}
                                className="rounded-full object-cover ring-2 ring-white shadow shrink-0"
                            />
                        ) : (
                            <div className="h-12 w-12 rounded-full bg-linear-to-br from-blue-500 to-purple-600 text-white flex items-center justify-center font-bold text-lg shadow">
                                {getInitials(user.displayName, user.email)}
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">
                                {user.displayName || 'Người dùng'}
                            </p>
                            <p className="text-xs text-gray-500 truncate">{user.email}</p>
                        </div>
                    </div>

                    {/* Menu Items */}
                    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                        {/* Số dư tài khoản */}
                        <div className="px-4 py-3 border-b border-gray-100">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 text-gray-600">
                                    <Wallet size={18} />
                                    <span className="text-sm">Số dư tài khoản</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-blue-600">
                                        {webUserMeta ? webUserMeta.balance.toLocaleString() + 'đ' : '0đ'}
                                    </span>
                                    <button
                                        className="w-6 h-6 flex items-center justify-center bg-blue-500 text-white rounded-full text-xs font-bold hover:bg-blue-600 transition active:scale-95"
                                        onClick={() => {
                                            // Sau khi nạp thành công, reload lại thông tin user để cập nhật số dư
                                            (async () => {
                                                try {
                                                    const res = await fetch('/api/admin/users/list');
                                                    if (!res.ok) return;
                                                    const data = await res.json();
                                                    const userMatch = (data.users || []).find((u: { id: string; balance?: number; totalRecharged?: number; group?: string; points?: number }) => u.id === user?.uid);
                                                    if (userMatch) {
                                                        setWebUserMeta({
                                                            balance: typeof userMatch.balance === 'number' ? userMatch.balance : 0,
                                                            totalRecharged: typeof userMatch.totalRecharged === 'number' ? userMatch.totalRecharged : 0,
                                                            group: userMatch.group || 'Member',
                                                            points: typeof userMatch.points === 'number' ? userMatch.points : 0,
                                                        });
                                                    }
                                                } catch (err) {
                                                    console.error('Reload balance failed', err);
                                                }
                                            })();
                                            router.push('../topup');
                                        }}
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Quản lý tài khoản */}
                        <button
                            onClick={() => {
                                onMenuClose?.();
                                router.push('/user/account');
                            }}
                            className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition active:bg-gray-100 border-b border-gray-100"
                        >
                            <Settings size={18} />
                            <span>Quản lý tài khoản</span>
                        </button>

                        {/* Lịch sử đơn hàng */}
                        <button
                            onClick={() => {
                                onMenuClose?.();
                                router.push('/user/orders');
                            }}
                            className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition active:bg-gray-100 border-b border-gray-100"
                        >
                            <ShoppingBag size={18} />
                            <span>Lịch sử đơn hàng</span>
                        </button>

                        {/* Sản phẩm yêu thích */}
                        <button
                            onClick={() => {
                                onMenuClose?.();
                                router.push('/user/favorites');
                            }}
                            className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition active:bg-gray-100"
                        >
                            <Heart size={18} />
                            <span>Sản phẩm yêu thích</span>
                        </button>
                    </div>

                    {/* Logout Button */}
                    <button
                        onClick={() => setShowLogoutConfirm(true)}
                        className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition active:scale-[0.98]"
                    >
                        <LogOut size={18} />
                        <span>{texts.logout}</span>
                    </button>
                </div>
            ) : (
                <button
                    onClick={openLoginModal}
                    className="flex items-center justify-center gap-2 w-full px-5 py-3.5 text-sm font-bold text-white bg-linear-to-r from-orange-400 to-pink-500 rounded-xl hover:opacity-90 transition shadow-lg shadow-orange-500/30 active:scale-[0.98]"
                >
                    <User2 size={18} />
                    <span>{texts.login}</span>
                </button>
            )}

            {/* Modals */}
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
            />
            <ConfirmLogoutModal
                open={showLogoutConfirm}
                onClose={() => setShowLogoutConfirm(false)}
                onConfirm={handleLogout}
                title={texts.confirmLogoutTitle}
                message={texts.confirmLogoutMessage}
                cancelLabel={texts.confirmLogoutCancel}
                confirmLabel={texts.confirmLogoutConfirm}
            />
        </>
    );
}

export default Profile;