import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import useSWR from 'swr';

export interface NotificationFeedResponse {
    data?: Array<Record<string, unknown>>;
}

interface NotificationFeedOptions {
    refreshInterval: 60_000;
    refreshWhenHidden: false;
    dedupingInterval: 60_000;
    revalidateOnFocus: true;
}

const pollingOptions: NotificationFeedOptions = {
    refreshInterval: 60_000,
    refreshWhenHidden: false,
    dedupingInterval: 60_000,
    revalidateOnFocus: true,
};

export function useNotificationFeed(user: User | null, forumLimit: number, enabled = true) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const updateVisibility = () => setIsVisible(document.visibilityState === 'visible');
        updateVisibility();
        document.addEventListener('visibilitychange', updateVisibility);
        return () => document.removeEventListener('visibilitychange', updateVisibility);
    }, []);

    const forumKey = user && enabled && isVisible
        ? [`/api/forum/notifications?limit=${forumLimit}`, user.uid] as const
        : null;
    const systemKey = user && enabled && isVisible
        ? ['/api/notifications', user.uid] as const
        : null;

    const fetchForumNotifications = useCallback(async (): Promise<NotificationFeedResponse> => {
        if (!user) return { data: [] };
        const idToken = await user.getIdToken();
        const response = await fetch(`/api/forum/notifications?limit=${forumLimit}`, {
            headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!response.ok) throw new Error(`Failed to load forum notifications (HTTP ${response.status})`);
        return response.json();
    }, [forumLimit, user]);

    const fetchSystemNotifications = useCallback(async (): Promise<NotificationFeedResponse> => {
        const response = await fetch('/api/notifications');
        if (!response.ok) throw new Error(`Failed to load system notifications (HTTP ${response.status})`);
        return response.json();
    }, []);

    const forum = useSWR<NotificationFeedResponse>(forumKey, fetchForumNotifications, pollingOptions);
    const system = useSWR<NotificationFeedResponse>(systemKey, fetchSystemNotifications, pollingOptions);

    useEffect(() => {
        if (forum.error) console.error('Forum notification request failed:', forum.error);
        if (system.error) console.error('System notification request failed:', system.error);
    }, [forum.error, system.error]);

    const mutateForum = forum.mutate;
    const mutateSystem = system.mutate;
    useEffect(() => {
        const refresh = () => {
            void mutateForum();
            void mutateSystem();
        };
        window.addEventListener('bellNotificationRead', refresh);
        return () => window.removeEventListener('bellNotificationRead', refresh);
    }, [mutateForum, mutateSystem]);

    const forumUnreadCount = (forum.data?.data || []).filter(item => !Boolean(item.isRead)).length;
    const systemUnreadCount = (system.data?.data || []).filter(item => {
        if (item.isRead === true) return false;
        const recipientIds = item.recipientIds;
        return recipientIds === 'all' || (Array.isArray(recipientIds) && user && recipientIds.includes(user.uid));
    }).length;

    return {
        forumData: forum.data,
        systemData: system.data,
        forumUnreadCount,
        systemUnreadCount,
        isLoading: forum.isLoading || system.isLoading,
        error: forum.error || system.error,
    };
}
