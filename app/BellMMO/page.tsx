"use client";

import { useEffect, useMemo, useState, useRef } from 'react';
import HeaderMMO from '../components/ui/forum/HeaderMMO';
import NotifiMMO from '../components/ui/forum/NotifiMMO';
import { MoreHorizontal, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import useFirebaseAuth from '../hooks/useFirebaseAuth';

type NotificationItem = {
    id: string;
    type: 'post_like' | 'post_comment' | 'comment_reply' | 'comment_like' | 'job_application' | 'job_deleted' | 'post_deleted' | 'unknown';
    actorName: string;
    actorAvatar?: string | null;
    actorId?: string | undefined;
    postId?: string;
    jobId?: string;
    jobTitle?: string;
    message: string;
    createdAt: string;
    unread?: boolean;
};

const avatarColors = ['from-red-500 to-rose-600', 'from-sky-500 to-blue-600', 'from-amber-400 to-orange-500', 'from-violet-500 to-fuchsia-600', 'from-emerald-500 to-teal-600'];

const formatTimeAgo = (isoDate: string) => {
    const createdMs = new Date(isoDate).getTime();
    if (Number.isNaN(createdMs)) return '';

    const diffMs = Math.max(0, Date.now() - createdMs);
    const diffMinutes = Math.floor(diffMs / 60_000);
    const diffHours = Math.floor(diffMs / 3_600_000);

    // Trước 60 phút: hiển thị phút
    if (diffMinutes < 1) return 'Vừa xong';
    if (diffMinutes < 60) return `${diffMinutes} phút`;

    // Từ 60 phút đến 24 giờ: hiển thị giờ
    if (diffHours < 24) return `${diffHours} giờ`;

    // Sau 24 giờ: hiển thị ngày/tháng/năm và giờ
    const createdDate = new Date(isoDate);
    const day = String(createdDate.getDate()).padStart(2, '0');
    const month = String(createdDate.getMonth() + 1).padStart(2, '0');
    const year = createdDate.getFullYear();
    const hours = String(createdDate.getHours()).padStart(2, '0');
    const minutes = String(createdDate.getMinutes()).padStart(2, '0');

    return `${hours}:${minutes} ${day}/${month}/${year}`;
};

export default function BellMMOPage() {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [tab, setTab] = useState<'all' | 'unread'>('all');
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [showOptionsMenu, setShowOptionsMenu] = useState(false);
    const [isMarkingAllAsRead, setIsMarkingAllAsRead] = useState(false);
    const optionsMenuRef = useRef<HTMLDivElement>(null);

    const handleNotificationClick = async (item: NotificationItem) => {
        const wasUnread = Boolean(item.unread);

        setNotifications((prev) =>
            prev.map((notification) =>
                notification.id === item.id
                    ? { ...notification, unread: false }
                    : notification
            )
        );

        if (wasUnread && user) {
            try {
                const idToken = await user.getIdToken();
                const response = await fetch('/api/forum/notifications', {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${idToken}`,
                    },
                    body: JSON.stringify({ id: item.id }),
                });

                if (!response.ok) {
                    throw new Error('Không thể cập nhật trạng thái đã đọc');
                }
            } catch {
                setNotifications((prev) =>
                    prev.map((notification) =>
                        notification.id === item.id
                            ? { ...notification, unread: true }
                            : notification
                    )
                );
            }
        }

        if (item.postId) {
            router.push(`/forum?postId=${encodeURIComponent(item.postId)}`);
        } else if (item.jobId) {
            router.push(`/forum/job/${encodeURIComponent(item.jobId)}`);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (!user || notifications.length === 0) return;

        // Save current state for rollback
        const previousNotifications = [...notifications];

        // Optimistic update: mark all as read
        setNotifications((prev) =>
            prev.map((notification) => ({
                ...notification,
                unread: false,
            }))
        );

        setShowOptionsMenu(false);
        setIsMarkingAllAsRead(true);

        try {
            const idToken = await user.getIdToken();
            const response = await fetch('/api/forum/notifications', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({ markAllAsRead: true }),
            });

            if (!response.ok) {
                throw new Error('Không thể cập nhật trạng thái đã đọc');
            }
        } catch (error) {
            // Rollback on error
            setNotifications(previousNotifications);
            console.error('Error marking all as read:', error);
        } finally {
            setIsMarkingAllAsRead(false);
        }
    };

    useEffect(() => {
        const fetchNotifications = async () => {
            if (!user) {
                setNotifications([]);
                return;
            }

            try {
                setIsLoading(true);
                setLoadError(null);
                const idToken = await user.getIdToken();
                const response = await fetch('/api/forum/notifications?limit=50', {
                    headers: {
                        Authorization: `Bearer ${idToken}`,
                    },
                });

                if (!response.ok) {
                    const errorBody = await response.json().catch(() => null);
                    console.error('[BellMMO] Fetch notifications failed:', errorBody || response.statusText);
                    setLoadError('Không thể tải thông báo');
                    setNotifications([]);
                    return;
                }

                const result = await response.json();
                const mapped: NotificationItem[] = (result.data || []).map((item: Record<string, unknown>) => ({
                    type: (typeof item.type === 'string' ? item.type : 'unknown') as NotificationItem['type'],
                    id: String(item.id),
                    actorName: String(item.actorName || 'Một người dùng'),
                    actorAvatar: item.actorAvatar ? String(item.actorAvatar) : null,
                    actorId: item.actorId ? String(item.actorId) : item.actorUid ? String(item.actorUid) : item.actor ? String(item.actor) : undefined,
                    postId: item.postId ? String(item.postId) : undefined,
                    jobId: item.jobId ? String(item.jobId) : undefined,
                    jobTitle: item.jobTitle ? String(item.jobTitle) : undefined,
                    message:
                        item.message ? String(item.message)
                            : item.type === 'job_application'
                                ? `đã ứng tuyển vị trí: ${String(item.jobTitle || 'công việc')}`
                                : item.type === 'post_comment'
                                    ? `đã bình luận bài viết của bạn: ${String(item.postTitle || 'bài viết')}`
                                    : item.type === 'comment_reply'
                                        ? `đã trả lời bình luận của bạn trong: ${String(item.postTitle || 'bài viết')}`
                                        : item.type === 'comment_like'
                                            ? `đã thích bình luận của bạn trong: ${String(item.postTitle || 'bài viết')}`
                                            : `đã thích bài viết của bạn: ${String(item.postTitle || 'bài viết')}`,
                    createdAt: String(item.createdAt || new Date().toISOString()),
                    unread: !Boolean(item.isRead),
                }));

                setNotifications(mapped);
            } catch (error) {
                console.error('[BellMMO] Fetch notifications error:', error);
                setLoadError('Không thể tải thông báo');
                setNotifications([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchNotifications();
    }, [user]);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (optionsMenuRef.current && !optionsMenuRef.current.contains(event.target as Node)) {
                setShowOptionsMenu(false);
            }
        };

        if (showOptionsMenu) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [showOptionsMenu]);

    const visibleNotifications = useMemo(() => {
        if (tab === 'unread') {
            return notifications.filter((item) => item.unread);
        }
        return notifications;
    }, [notifications, tab]);

    const newestNotifications = visibleNotifications.filter((item) => {
        const diffMs = Date.now() - new Date(item.createdAt).getTime();
        return diffMs < 24 * 3_600_000;
    });

    const oldNotifications = visibleNotifications.filter((item) => {
        const diffMs = Date.now() - new Date(item.createdAt).getTime();
        return diffMs >= 24 * 3_600_000;
    });

    return (
        <main className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO />

            <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-8">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-start justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">Thông báo</h1>
                            <div className="mt-3 flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setTab('all')}
                                    className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === 'all' ? 'bg-blue-100 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
                                >
                                    Tất cả
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTab('unread')}
                                    className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${tab === 'unread' ? 'bg-blue-100 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
                                >
                                    Chưa đọc
                                </button>
                            </div>
                        </div>
                        <div className="relative" ref={optionsMenuRef}>
                            <button
                                type="button"
                                onClick={() => setShowOptionsMenu(!showOptionsMenu)}
                                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                                aria-label="Tùy chọn thông báo"
                            >
                                <MoreHorizontal size={20} />
                            </button>
                            {showOptionsMenu && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-lg border border-slate-200 bg-white shadow-lg">
                                    <button
                                        type="button"
                                        onClick={handleMarkAllAsRead}
                                        disabled={isMarkingAllAsRead || notifications.length === 0}
                                        className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed first:rounded-t-lg"
                                    >
                                        {isMarkingAllAsRead ? 'Đang cập nhật...' : 'Đánh dấu tất cả là đã đọc'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {!user && (
                        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">
                            Vui lòng đăng nhập để xem thông báo.
                        </div>
                    )}

                    {user && isLoading && (
                        <div className="rounded-xl border border-slate-200 p-4 text-center text-sm text-slate-600">
                            Đang tải thông báo...
                        </div>
                    )}

                    {user && !isLoading && loadError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
                            {loadError}
                        </div>
                    )}

                    {user && !isLoading && !loadError && visibleNotifications.length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">
                            Chưa có thông báo nào.
                        </div>
                    )}

                    {user && !isLoading && !loadError && visibleNotifications.length > 0 && <div className="space-y-6">
                        <div>
                            <h2 className="mb-3 text-2xl font-semibold text-slate-900">Mới</h2>
                            <div className="space-y-4">
                                {newestNotifications.map((item) => (
                                    <article
                                        key={item.id}
                                        className={`flex items-start gap-3 rounded-xl p-2 transition ${item.postId || item.jobId ? 'cursor-pointer hover:bg-slate-50' : ''}`}
                                        onClick={() => handleNotificationClick(item)}
                                    >
                                        <div
                                            className="relative h-14 w-14 shrink-0 cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (item.actorId) {
                                                    router.push(`/forum/profile/${encodeURIComponent(item.actorId)}`);
                                                }
                                            }}
                                        >
                                            {(item.type === 'job_deleted' || item.type === 'post_deleted') ? (
                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-orange-500 text-white">
                                                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                </div>
                                            ) : item.actorAvatar ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={item.actorAvatar}
                                                    alt={item.actorName}
                                                    className="h-full w-full rounded-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className={`flex h-full w-full items-center justify-center rounded-full bg-linear-to-br ${avatarColors[item.actorName.length % avatarColors.length]} text-xs font-black uppercase tracking-wide text-white`}>
                                                    {item.actorName.slice(0, 2)}
                                                </div>
                                            )}
                                            <div className={`absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${(item.type === 'job_deleted' || item.type === 'post_deleted') ? 'bg-red-500' : 'bg-emerald-500'} text-white`}>
                                                <Users size={12} />
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className={`text-base leading-7 ${(item.type === 'job_deleted' || item.type === 'post_deleted') ? 'text-red-700 font-semibold' : 'text-slate-800'}`}>
                                                {item.type === 'job_application' ? (
                                                    <>
                                                        <span className="font-semibold">{item.actorName}</span>
                                                        {' '}
                                                        {item.message && item.message.includes(item.actorName)
                                                            ? (() => {
                                                                const restMessage = item.message.substring(item.actorName.length).trim();
                                                                if (item.jobTitle && restMessage.includes(item.jobTitle)) {
                                                                    const parts = restMessage.split(item.jobTitle);
                                                                    return (
                                                                        <>
                                                                            {parts[0]}
                                                                            <span className="font-bold">{item.jobTitle}</span>
                                                                            {parts.slice(1).join(item.jobTitle)}
                                                                        </>
                                                                    );
                                                                }
                                                                return restMessage;
                                                            })()
                                                            : item.message
                                                        }
                                                    </>
                                                ) : item.type === 'job_deleted' || item.type === 'post_deleted' ? (
                                                    <>
                                                        <span className="font-semibold text-red-700">{item.actorName}</span> {item.message}
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="font-semibold">{item.actorName}</span> {item.message}
                                                    </>
                                                )}
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-blue-600">{formatTimeAgo(item.createdAt)}</p>
                                        </div>

                                        {item.unread && <span className="mt-5 h-3 w-3 shrink-0 rounded-full bg-blue-600" />}
                                    </article>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h2 className="mb-3 text-2xl font-semibold text-slate-900">Trước đó</h2>
                            <div className="space-y-5">
                                {oldNotifications.map((item) => (
                                    <article
                                        key={item.id}
                                        className={`flex items-start gap-3 rounded-xl p-2 transition ${item.postId || item.jobId ? 'cursor-pointer hover:bg-slate-50' : ''}`}
                                        onClick={() => handleNotificationClick(item)}
                                    >
                                        <div
                                            className="relative h-14 w-14 shrink-0 cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (item.actorId) {
                                                    router.push(`/forum/profile/${encodeURIComponent(item.actorId)}`);
                                                }
                                            }}
                                        >
                                            {item.actorAvatar ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={item.actorAvatar}
                                                    alt={item.actorName}
                                                    className="h-full w-full rounded-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className={`flex h-full w-full items-center justify-center rounded-full bg-linear-to-br ${avatarColors[item.actorName.length % avatarColors.length]} text-xs font-black uppercase tracking-wide text-white`}>
                                                    {item.actorName.slice(0, 2)}
                                                </div>
                                            )}
                                            <div className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-white">
                                                <Users size={12} />
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-base leading-7 text-slate-800">
                                                {item.type === 'job_application' ? (
                                                    <>
                                                        <span className="font-semibold">{item.actorName}</span>
                                                        {' '}
                                                        {item.message && item.message.includes(item.actorName)
                                                            ? (() => {
                                                                const restMessage = item.message.substring(item.actorName.length).trim();
                                                                if (item.jobTitle && restMessage.includes(item.jobTitle)) {
                                                                    const parts = restMessage.split(item.jobTitle);
                                                                    return (
                                                                        <>
                                                                            {parts[0]}
                                                                            <span className="font-bold">{item.jobTitle}</span>
                                                                            {parts.slice(1).join(item.jobTitle)}
                                                                        </>
                                                                    );
                                                                }
                                                                return restMessage;
                                                            })()
                                                            : item.message
                                                        }
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="font-semibold">{item.actorName}</span> {item.message}
                                                    </>
                                                )}
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-blue-600">{formatTimeAgo(item.createdAt)}</p>
                                        </div>

                                        {item.unread && <span className="mt-5 h-3 w-3 shrink-0 rounded-full bg-blue-600" />}
                                    </article>
                                ))}
                            </div>
                        </div>
                    </div>}
                </div>
            </section>

        </main>
    );
}
