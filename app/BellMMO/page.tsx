"use client";

import { useEffect, useMemo, useState, useRef } from 'react';
import HeaderMMO from '../components/ui/forum/HeaderMMO';
import NotifiMMO from '../components/ui/forum/NotifiMMO';
import { MoreHorizontal, Users, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import useFirebaseAuth from '../hooks/useFirebaseAuth';

type NotificationItem = {
    id: string;
    _id?: string;
    type: 'post_like' | 'post_comment' | 'comment_reply' | 'comment_like' | 'job_application' | 'job_deleted' | 'post_deleted' | 'system' | 'unknown';
    actorName: string;
    actorAvatar?: string | null;
    actorId?: string | undefined;
    postId?: string;
    jobId?: string;
    jobTitle?: string;
    message: string;
    title?: string;
    content?: string;
    link?: string | null;
    createdAt: string;
    unread?: boolean;
    recipientIds?: string[] | 'all';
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
        console.log('[BellMMO] handleNotificationClick:', { id: item.id, wasUnread, type: item.type });

        // Update UI immediately
        setNotifications((prev) => {
            const updated = prev.map((notification) =>
                notification.id === item.id
                    ? { ...notification, unread: false }
                    : notification
            );
            console.log('[BellMMO] setNotifications called, new unreadCount would be:', updated.filter(n => n.unread).length);
            return updated;
        });

        // Mark as read in backend
        if (wasUnread && user) {
            try {
                let success = false;

                if (item.type === 'system') {
                    // Mark system notification as read
                    const notificationId = item._id || item.id;
                    console.log('[BellMMO] Marking system notification as read:', notificationId);

                    const response = await fetch(`/api/notifications?id=${notificationId}`, {
                        method: 'PATCH',
                    });

                    const responseData = await response.json();
                    console.log('[BellMMO] System notification update response:', responseData);

                    if (!response.ok) {
                        throw new Error(responseData.error || 'Không thể cập nhật trạng thái đã đọc');
                    }
                    success = true;
                } else {
                    // Mark forum notification as read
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
                        const errorData = await response.json();
                        throw new Error(errorData.error || 'Không thể cập nhật trạng thái đã đọc');
                    }
                    success = true;
                }

                // Trigger refetch count to update badge
                if (success) {
                    setTimeout(() => {
                        console.log('[BellMMO] Dispatching bellNotificationRead event');
                        window.dispatchEvent(new Event('bellNotificationRead'));
                    }, 100);
                }
            } catch (error) {
                console.error('[BellMMO] Error marking notification as read:', error);
                // Rollback UI on error
                setNotifications((prev) =>
                    prev.map((notification) =>
                        notification.id === item.id
                            ? { ...notification, unread: true }
                            : notification
                    )
                );
            }
        }

        // Navigate after marking as read
        if (item.link) {
            window.open(item.link, '_blank');
        } else if (item.postId) {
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

                // Fetch forum notifications
                const forumResponse = await fetch('/api/forum/notifications?limit=50', {
                    headers: {
                        Authorization: `Bearer ${idToken}`,
                    },
                });

                // Fetch system notifications (from admin panel)
                const systemResponse = await fetch('/api/notifications');

                let forumNotifications: NotificationItem[] = [];
                let systemNotifications: NotificationItem[] = [];

                if (forumResponse.ok) {
                    const result = await forumResponse.json();
                    forumNotifications = (result.data || []).map((item: Record<string, unknown>) => ({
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
                } else {
                    const errorBody = await forumResponse.json().catch(() => null);
                    console.error('[BellMMO] Fetch forum notifications failed:', errorBody || forumResponse.statusText);
                }

                if (systemResponse.ok) {
                    const result = await systemResponse.json();
                    console.log('[BellMMO] System notifications fetched:', result.data);
                    systemNotifications = (result.data || []).map((item: Record<string, unknown>) => {
                        const isReadValue = item.isRead;
                        const unreadStatus = item.isRead === true ? false : true;
                        const recipientIds = item.recipientIds as string[] | 'all' | undefined;
                        const notifTitle = String(item.title || '');
                        const notifContent = String(item.content || '');
                        const notifLink = item.link ? String(item.link) : null;
                        console.log(`[BellMMO] Notification ${item._id}: isRead=${isReadValue}, unread=${unreadStatus}, recipients=${recipientIds}, link=${notifLink}`);
                        return {
                            type: 'system' as const,
                            id: String(item._id || ''),
                            _id: String(item._id || ''),
                            actorName: 'Thông báo hệ thống',
                            actorAvatar: null,
                            actorId: undefined,
                            postId: undefined,
                            jobId: undefined,
                            jobTitle: undefined,
                            message: `${notifTitle}: ${notifContent}`,
                            title: notifTitle,
                            content: notifContent,
                            link: notifLink,
                            createdAt: String(item.createdAt || new Date().toISOString()),
                            unread: unreadStatus,
                            recipientIds,
                        };
                    });
                }

                // Combine and sort by createdAt (newest first)
                let allNotifications = [...systemNotifications, ...forumNotifications].sort((a, b) => {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                });

                // Filter notifications based on recipient settings
                const currentUserUid = user.uid;
                allNotifications = allNotifications.filter((notif) => {
                    // Forum notifications are always shown
                    if (notif.type !== 'system') {
                        return true;
                    }

                    // System notifications: check if user is recipient
                    const recipientIds = notif.recipientIds;
                    if (recipientIds === 'all') {
                        return true; // Send to all users
                    }
                    if (Array.isArray(recipientIds) && recipientIds.includes(currentUserUid)) {
                        return true; // User is in recipient list
                    }
                    return false; // User is not a recipient
                });

                console.log('[BellMMO] Filtered notifications count:', allNotifications.length, 'for user:', currentUserUid);

                setNotifications(allNotifications);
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

    const unreadCount = notifications.filter((item) => item.unread).length;

    // Log unreadCount changes for debugging
    useEffect(() => {
        console.log('[BellMMO] unreadCount changed:', unreadCount);
    }, [unreadCount]);

    return (
        <main className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO unreadCount={unreadCount} />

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
                                        className={`flex items-start gap-3 rounded-xl p-2 transition ${item.postId || item.jobId || item.link || item.type === 'system' ? 'cursor-pointer hover:bg-slate-50' : ''} ${item.type === 'system' ? 'bg-blue-50 border border-blue-200' : ''}`}
                                        onClick={() => {
                                            handleNotificationClick(item);
                                        }}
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
                                            {item.type === 'system' ? (
                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-cyan-500 text-white">
                                                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                                                </div>
                                            ) : (item.type === 'job_deleted' || item.type === 'post_deleted') ? (
                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-linear-to-br from-red-500 to-orange-500 text-white">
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
                                            <div className={`absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${item.type === 'system' ? 'bg-blue-500' : (item.type === 'job_deleted' || item.type === 'post_deleted') ? 'bg-red-500' : 'bg-emerald-500'} text-white`}>
                                                <Users size={12} />
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            {item.type === 'system' && (
                                                <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                    <Shield size={12} />
                                                    Admin
                                                </div>
                                            )}
                                            <p className={`text-base leading-7 ${item.type === 'system' ? 'text-slate-900' : (item.type === 'job_deleted' || item.type === 'post_deleted') ? 'text-red-700 font-semibold' : 'text-slate-800'}`}>
                                                {item.type === 'system' ? (
                                                    <>
                                                        {item.title && <span className="font-bold text-slate-900">{item.title}</span>}
                                                        {item.title && item.content && <span className="font-bold text-slate-900">: </span>}
                                                        {item.content && <span className="text-slate-600">{item.content}</span>}
                                                    </>
                                                ) : item.type === 'job_application' ? (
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
                                        className={`flex items-start gap-3 rounded-xl p-2 transition ${item.postId || item.jobId || item.link || item.type === 'system' ? 'cursor-pointer hover:bg-slate-50' : ''} ${item.type === 'system' ? 'bg-blue-50 border border-blue-200' : ''}`}
                                        onClick={() => {
                                            handleNotificationClick(item);
                                        }}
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
                                            {item.type === 'system' ? (
                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-cyan-500 text-white">
                                                    <svg width="28" height="28" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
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
                                            <div className={`absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${item.type === 'system' ? 'bg-blue-500' : 'bg-blue-500'} text-white`}>
                                                <Users size={12} />
                                            </div>
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            {item.type === 'system' && (
                                                <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                    <Shield size={12} />
                                                    Admin
                                                </div>
                                            )}
                                            <p className={`text-base leading-7 ${item.type === 'system' ? 'text-slate-900' : 'text-slate-800'}`}>
                                                {item.type === 'system' ? (
                                                    <>
                                                        {item.title && <span className="font-bold text-slate-900">{item.title}</span>}
                                                        {item.title && item.content && <span className="font-bold text-slate-900">: </span>}
                                                        {item.content && <span className="text-slate-600">{item.content}</span>}
                                                    </>
                                                ) : item.type === 'job_application' ? (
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
