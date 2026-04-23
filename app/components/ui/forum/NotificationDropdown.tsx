'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Bell, Loader2, ChevronRight, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import Link from 'next/link';

interface NotificationItem {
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
}

const avatarColors = ['from-red-500 to-rose-600', 'from-sky-500 to-blue-600', 'from-amber-400 to-orange-500', 'from-violet-500 to-fuchsia-600', 'from-emerald-500 to-teal-600'];

const formatTimeAgo = (isoDate: string) => {
    const createdMs = new Date(isoDate).getTime();
    if (Number.isNaN(createdMs)) return '';

    const diffMs = Math.max(0, Date.now() - createdMs);
    const diffMinutes = Math.floor(diffMs / 60_000);
    const diffHours = Math.floor(diffMs / 3_600_000);

    if (diffMinutes < 1) return 'Vừa xong';
    if (diffMinutes < 60) return `${diffMinutes} phút`;
    if (diffHours < 24) return `${diffHours} giờ`;

    const createdDate = new Date(isoDate);
    const day = String(createdDate.getDate()).padStart(2, '0');
    const month = String(createdDate.getMonth() + 1).padStart(2, '0');
    const year = createdDate.getFullYear();

    return `${day}/${month}/${year}`;
};

interface NotificationDropdownProps {
    unreadCount?: number;
    isBellActive?: boolean;
}

export default function NotificationDropdown({ unreadCount = 0, isBellActive = false }: NotificationDropdownProps) {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fetch notifications when dropdown opens
    useEffect(() => {
        const fetchNotifications = async () => {
            if (!isOpen || !user) return;

            try {
                setIsLoading(true);
                const idToken = await user.getIdToken();

                // Fetch forum notifications
                const forumResponse = await fetch('/api/forum/notifications?limit=6', {
                    headers: {
                        Authorization: `Bearer ${idToken}`,
                    },
                });

                // Fetch system notifications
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
                }

                if (systemResponse.ok) {
                    const result = await systemResponse.json();
                    systemNotifications = (result.data || []).map((item: Record<string, unknown>) => {
                        const unreadStatus = item.isRead === true ? false : true;
                        const recipientIds = item.recipientIds as string[] | 'all' | undefined;
                        const notifTitle = String(item.title || '');
                        const notifContent = String(item.content || '');
                        const notifLink = item.link ? String(item.link) : null;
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

                // Combine and sort by createdAt (newest first), limit to 6
                let allNotifications = [...systemNotifications, ...forumNotifications]
                    .sort((a, b) => {
                        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                    })
                    .slice(0, 6);

                // Filter notifications based on recipient settings
                const currentUserUid = user.uid;
                allNotifications = allNotifications.filter((notif) => {
                    if (notif.type !== 'system') {
                        return true;
                    }
                    const recipientIds = notif.recipientIds;
                    if (recipientIds === 'all') {
                        return true;
                    }
                    if (Array.isArray(recipientIds) && recipientIds.includes(currentUserUid)) {
                        return true;
                    }
                    return false;
                });

                setNotifications(allNotifications);
            } catch (error) {
                console.error('Error fetching notifications:', error);
                setNotifications([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchNotifications();
    }, [isOpen, user]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }
    }, [isOpen]);

    const handleNotificationClick = async (item: NotificationItem) => {
        const wasUnread = Boolean(item.unread);

        // Update UI immediately
        setNotifications((prev) =>
            prev.map((notification) =>
                notification.id === item.id
                    ? { ...notification, unread: false }
                    : notification
            )
        );

        // Mark as read in backend
        if (wasUnread && user) {
            try {
                if (item.type === 'system') {
                    const notificationId = item._id || item.id;
                    const response = await fetch(`/api/notifications?id=${notificationId}`, {
                        method: 'PATCH',
                    });
                    if (!response.ok) {
                        throw new Error('Không thể cập nhật trạng thái đã đọc');
                    }
                } else {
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
                }

                // Trigger refetch count
                setTimeout(() => {
                    window.dispatchEvent(new Event('bellNotificationRead'));
                }, 100);
            } catch (error) {
                console.error('Error marking notification as read:', error);
            }
        }

        // Navigate
        if (item.link) {
            window.open(item.link, '_blank');
            setIsOpen(false);
        } else if (item.postId) {
            router.push(`/forum?postId=${encodeURIComponent(item.postId)}`);
            setIsOpen(false);
        } else if (item.jobId) {
            router.push(`/forum/job/${encodeURIComponent(item.jobId)}`);
            setIsOpen(false);
        }
    };

    return (
        <div ref={dropdownRef} className="relative">
            {/* Bell Button */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className={`relative inline-flex items-center justify-center rounded-lg border p-2 transition ${isBellActive
                    ? 'border-orange-300 bg-orange-100 text-orange-700'
                    : 'border-orange-200 text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                    }`}
                aria-label="Thông báo"
            >
                <Bell size={18} />
                {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Dropdown */}
            {isOpen && (
                <div className="absolute right-[-80px] top-full z-50 mt-2 w-96 rounded-lg border border-slate-200 bg-white shadow-lg">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 p-4">
                        <h3 className="text-sm font-semibold text-slate-900">Thông báo</h3>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-slate-400 hover:text-slate-600"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Notifications List */}
                    <div className="max-h-96 overflow-y-auto">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 size={20} className="animate-spin text-orange-500" />
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-4 py-8 text-center text-slate-500 text-sm">
                                Không có thông báo nào
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {notifications.map((notification, index) => (
                                    <button
                                        key={notification.id}
                                        onClick={() => handleNotificationClick(notification)}
                                        type="button"
                                        className={`w-full px-4 py-3 text-left transition hover:bg-orange-50 ${notification.unread ? 'bg-orange-50' : ''
                                            }`}
                                    >
                                        <div className="flex gap-3">
                                            {/* Avatar */}
                                            {notification.actorAvatar ? (
                                                <Image
                                                    src={notification.actorAvatar}
                                                    alt={notification.actorName}
                                                    width={40}
                                                    height={40}
                                                    className="h-10 w-10 rounded-full object-cover shrink-0"
                                                />
                                            ) : (
                                                <div
                                                    className={`h-10 w-10 rounded-full bg-gradient-to-br ${avatarColors[index % avatarColors.length]
                                                        } flex items-center justify-center font-semibold text-white text-xs flex-shrink-0`}
                                                >
                                                    {notification.actorName.charAt(0).toUpperCase()}
                                                </div>
                                            )}

                                            {/* Content */}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-slate-900 line-clamp-2">
                                                    <span className="font-semibold">{notification.actorName}</span>
                                                    {' '}{notification.message}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {formatTimeAgo(notification.createdAt)}
                                                </p>
                                            </div>

                                            {/* Unread Indicator */}
                                            {notification.unread && (
                                                <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-2"></div>
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer - View All Button */}
                    <Link
                        href="/BellMMO"
                        className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm font-medium text-orange-600 hover:bg-orange-50 transition"
                        onClick={() => setIsOpen(false)}
                    >
                        <span>Xem tất cả thông báo</span>
                        <ChevronRight size={16} />
                    </Link>
                </div>
            )}
        </div>
    );
}
