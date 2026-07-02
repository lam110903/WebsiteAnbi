'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Menu, X, Search, MessageCircle, PencilLine, ChevronDown } from 'lucide-react';
import Profile from '../../layout/Profile';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import NotificationDropdown from './NotificationDropdown';


interface NavLink {
    href: string;
    label: string;
    sublinks?: NavLink[];
}

interface HeaderMMOProps {
    searchKeyword?: string;
    onSearchChange?: (keyword: string) => void;
    disableSearchNavigation?: boolean;
    unreadCount?: number;
}

export default function HeaderMMO({ searchKeyword: searchKeywordProp, onSearchChange, disableSearchNavigation = false, unreadCount: unreadCountProp }: HeaderMMOProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { user } = useFirebaseAuth();
    const [openMobile, setOpenMobile] = useState(false);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
    const [systemNotificationsUnreadCount, setSystemNotificationsUnreadCount] = useState(0);
    const [unreadMessageCount, setUnreadMessageCount] = useState(0);
    const isBellActive = pathname === '/BellMMO';
    const currentSearchKeyword = searchKeywordProp ?? searchKeyword;

    const profileTexts = {
        login: 'Đăng nhập',
        logout: 'Đăng xuất',
        confirmLogoutTitle: 'Xác nhận đăng xuất',
        confirmLogoutMessage: 'Bạn có chắc muốn đăng xuất khỏi tài khoản không?',
        confirmLogoutCancel: 'Hủy',
        confirmLogoutConfirm: 'Đăng xuất',
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const keyword = currentSearchKeyword.trim();

        if (disableSearchNavigation) {
            return;
        }

        if (!keyword) {
            router.push('/forum?tab=search');
            return;
        }
        router.push(`/forum?tab=search&q=${encodeURIComponent(keyword)}`);
    };

    const links: NavLink[] = [
        { href: '/forum', label: 'Trang chủ' },
        { href: '/forum/members', label: 'Thành viên' },
        // {
        //     href: '/forum/job',
        //     label: 'Việc làm',
        //     sublinks: [
        //         { href: '/forum/job', label: 'Việc làm tốt' },
        //         // { href: '/forum/job/viec-lam-ngay', label: 'Việc làm ngay' },
        //     ]
        // },
        { href: '/tien-ich', label: 'Tiện ích' },
        { href: '/ShopMMO', label: 'ShopMMO' },
    ];
    useEffect(() => {
        let cancelled = false;

        const fetchUnreadCount = async () => {
            if (!user) {
                if (!cancelled) {
                    setUnreadNotificationCount(0);
                    setSystemNotificationsUnreadCount(0);
                }
                return;
            }

            try {
                // Fetch forum notifications
                const forumResponse = await fetch('/api/forum/notifications?limit=50', {
                    headers: {
                        Authorization: `Bearer ${await user.getIdToken()}`,
                    },
                });

                let forumUnreadCount = 0;
                if (forumResponse.ok) {
                    const result = await forumResponse.json();
                    forumUnreadCount = Array.isArray(result.data)
                        ? result.data.filter((item: Record<string, unknown>) => !Boolean(item.isRead)).length
                        : 0;
                }

                // Fetch system notifications
                const systemResponse = await fetch('/api/notifications');
                let systemUnreadCount = 0;
                if (systemResponse.ok) {
                    const result = await systemResponse.json();
                    systemUnreadCount = Array.isArray(result.data)
                        ? result.data.filter((item: Record<string, unknown>) => {
                            // Check if notification is unread
                            if (item.isRead === true) return false;

                            // Check if user is recipient
                            const recipientIds = item.recipientIds as unknown;
                            if (recipientIds === 'all') return true; // Send to all users

                            if (Array.isArray(recipientIds) && recipientIds.includes(user.uid)) {
                                return true; // User is in recipient list
                            }

                            return false; // User is not a recipient
                        }).length
                        : 0;
                }

                if (!cancelled) {
                    setUnreadNotificationCount(forumUnreadCount);
                    setSystemNotificationsUnreadCount(systemUnreadCount);
                }
            } catch {
                if (!cancelled) {
                    setUnreadNotificationCount(0);
                    setSystemNotificationsUnreadCount(0);
                }
            }
        };

        fetchUnreadCount();

        // Poll every 60 seconds (giảm từ 10s xuống 60s để tiết kiệm Firestore quota)
        const interval = window.setInterval(fetchUnreadCount, 60_000);

        // Stop polling when tab is not visible (tiết kiệm thêm khi user không xem)
        const handleVisibilityChange = () => {
            if (document.hidden) {
                clearInterval(interval);
            } else {
                // Resume polling khi tab active lại
                fetchUnreadCount();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Listen for notification read event
        const handleNotificationRead = () => {
            fetchUnreadCount();
        };
        window.addEventListener('bellNotificationRead', handleNotificationRead);

        const handleFocus = () => fetchUnreadCount();
        window.addEventListener('focus', handleFocus);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('bellNotificationRead', handleNotificationRead);
            window.removeEventListener('focus', handleFocus);
        };
    }, [user, pathname]);

    // unread messages badge
    useEffect(() => {
        let cancelled = false;
        const fetchUnreadMessages = async () => {
            if (!user) {
                if (!cancelled) setUnreadMessageCount(0);
                return;
            }
            try {
                const idToken = await user.getIdToken();
                const res = await fetch('/api/messages/unread', {
                    headers: { Authorization: `Bearer ${idToken}` },
                });
                if (!res.ok) return;
                const json = await res.json();
                if (!cancelled) setUnreadMessageCount(Number(json.unread || 0));
            } catch {
                if (!cancelled) setUnreadMessageCount(0);
            }
        };

        fetchUnreadMessages();
        const interval2 = window.setInterval(fetchUnreadMessages, 30_000);
        const handleFocus2 = () => fetchUnreadMessages();
        window.addEventListener('focus', handleFocus2);
        return () => {
            cancelled = true;
            window.clearInterval(interval2);
            window.removeEventListener('focus', handleFocus2);
        };
    }, [user]);

    const isActiveLink = (href: string) => {
        const [targetPath, targetQueryString = ''] = href.split('?');
        if (pathname !== targetPath) return false;

        if (!targetQueryString) {
            return !searchParams?.get('tab');
        }

        const targetQuery = new URLSearchParams(targetQueryString);
        for (const [key, value] of targetQuery.entries()) {
            if (searchParams?.get(key) !== value) {
                return false;
            }
        }
        return true;
    };

    return (
        <header className="sticky top-0 z-40 border-b border-orange-200 bg-white/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        className="inline-flex items-center justify-center rounded-lg border border-orange-200 p-2 text-orange-600 transition hover:bg-orange-50 lg:hidden"
                        onClick={() => setOpenMobile((prev) => !prev)}
                        aria-label={openMobile ? 'Đóng menu diễn đàn' : 'Mở menu diễn đàn'}
                    >
                        {openMobile ? <X size={18} /> : <Menu size={18} />}
                    </button>

                    <Link href="/" className="flex items-center gap-3">
                        <div className="
                            w-11 h-11 md:w-14 md:h-14 
                            flex items-center justify-center 
                            rounded-full 
                            bg-white 
                            shadow-xl 
                            ring-white transition duration-300 hover:scale-105
                        ">
                            <Image
                                src="/logo2.png"
                                alt="AnBi"
                                width={60}
                                height={60}
                                className="rounded-full object-cover"
                            />
                        </div>
                        <div className="hidden md:flex flex-col leading-tight">
                            <span className="text-xl font-extrabold text-red-400">Anbi</span>
                        </div>
                    </Link>
                </div>

                <nav className="hidden items-center gap-1 lg:ml-8 lg:flex">
                    {links.map((item: NavLink) => (
                        <div key={item.href} className="relative group">
                            <Link
                                href={item.href}
                                className={`rounded-lg px-3 py-2 text-sm font-semibold transition flex items-center gap-1 ${isActiveLink(item.href)
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'text-slate-700 hover:bg-orange-50 hover:text-orange-600'
                                    }`}
                            >
                                {item.label}
                                {item.sublinks && <ChevronDown size={14} />}
                            </Link>
                            {item.sublinks && (
                                <div className="absolute left-0 mt-0 hidden w-48 rounded-lg border border-orange-200 bg-white shadow-lg group-hover:block">
                                    {item.sublinks.map((sublink: NavLink) => (
                                        <Link
                                            key={sublink.href}
                                            href={sublink.href}
                                            className={`block px-4 py-2.5 text-sm font-semibold transition first:rounded-t-lg last:rounded-b-lg ${isActiveLink(sublink.href)
                                                ? 'bg-orange-100 text-orange-700'
                                                : 'text-slate-700 hover:bg-orange-50 hover:text-orange-600'
                                                }`}
                                        >
                                            {sublink.label}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </nav>

                <div className="ml-auto mr-2 flex items-center gap-2 lg:mr-4">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative hidden w-56 items-center md:flex lg:w-72"
                        role="search"
                        aria-label="Tìm kiếm trong diễn đàn"
                    >
                        <Search size={16} className="pointer-events-none absolute left-3 text-orange-500" />
                        <input
                            type="search"
                            value={currentSearchKeyword}
                            onChange={(event) => {
                                const nextKeyword = event.target.value;
                                if (searchKeywordProp === undefined) {
                                    setSearchKeyword(nextKeyword);
                                }
                                onSearchChange?.(nextKeyword);
                            }}
                            placeholder="Tìm chủ đề, thành viên..."
                            className="h-10 w-full rounded-xl border border-orange-200 bg-white pl-9 pr-16 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                        />
                        <button
                            type="submit"
                            className="absolute right-1.5 inline-flex h-7 items-center rounded-lg bg-orange-500 px-2.5 text-xs font-semibold text-white transition hover:bg-orange-600"
                        >
                            Tìm
                        </button>
                    </form>
                    <NotificationDropdown
                        unreadCount={unreadCountProp !== undefined ? unreadCountProp : unreadNotificationCount + systemNotificationsUnreadCount}
                        isBellActive={isBellActive}
                    />
                    <button
                        type="button"
                        onClick={() => router.push('/forum/messages')}
                        className="relative inline-flex items-center justify-center rounded-lg border border-orange-200 p-2 text-slate-600 transition hover:bg-orange-50 hover:text-orange-600"
                        aria-label="Tin nhắn diễn đàn"
                    >
                        <MessageCircle size={18} />
                        {unreadMessageCount > 0 && (
                            <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
                                {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                            </span>
                        )}
                    </button>
                    <Profile texts={profileTexts} variant="compact" />
                    <button
                        type="button"
                        onClick={() => router.push('/forum/manage')}
                        className="hidden items-center gap-1 rounded-lg bg-linear-to-r from-orange-500 to-amber-500 px-3 py-2 text-sm font-semibold text-white shadow-md transition hover:brightness-105 sm:inline-flex"
                    >
                        <PencilLine size={16} />
                        Quản lý
                    </button>
                </div>
            </div>

            {openMobile && (
                <div className="border-t border-orange-100 bg-white px-4 py-3 lg:hidden">
                    <nav className="flex flex-col gap-1">
                        {links.map((item: NavLink) => (
                            <div key={item.href}>
                                <Link
                                    href={item.href}
                                    onClick={() => {
                                        if (!item.sublinks) setOpenMobile(false);
                                    }}
                                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition flex items-center justify-between ${isActiveLink(item.href)
                                        ? 'bg-orange-100 text-orange-700'
                                        : 'text-slate-700 hover:bg-orange-50 hover:text-orange-600'
                                        }`}
                                >
                                    {item.label}
                                    {item.sublinks && (
                                        <ChevronDown
                                            size={14}
                                            className="transition"
                                        />
                                    )}
                                </Link>
                                {item.sublinks && (
                                    <div className="mt-1 space-y-1 pl-2">
                                        {item.sublinks.map((sublink: NavLink) => (
                                            <Link
                                                key={sublink.href}
                                                href={sublink.href}
                                                onClick={() => setOpenMobile(false)}
                                                className={`block rounded-lg px-3 py-2 text-sm font-semibold transition ${isActiveLink(sublink.href)
                                                    ? 'bg-orange-100 text-orange-700'
                                                    : 'text-slate-700 hover:bg-orange-50 hover:text-orange-600'
                                                    }`}
                                            >
                                                {sublink.label}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        <button
                            type="button"
                            onClick={() => {
                                setOpenMobile(false);
                                router.push('/forum/manage');
                            }}
                            className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg bg-linear-to-r from-orange-500 to-amber-500 px-3 py-2 text-sm font-semibold text-white"
                        >
                            <PencilLine size={16} />
                            Quản lý
                        </button>
                    </nav>
                </div>
            )}
        </header>
    );
}
