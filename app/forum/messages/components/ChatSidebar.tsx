'use client';
import React, { useEffect, useState } from 'react';
import type { ChatUser, Message } from '../types';
import ChatUserItem from './ChatUserItem';

interface Props {
    users: ChatUser[];
    loading: boolean;
    selectedUser: ChatUser | null;
    messages: Message[];
    onSelect: (u: ChatUser) => void;
}

export default function ChatSidebar({ users, loading, selectedUser, messages, onSelect }: Props) {
    const lastFor = (chatId: string) => {
        if (!selectedUser || selectedUser.id !== chatId) return null;
        return messages.length > 0 ? messages[messages.length - 1] : null;
    };

    // Enriched profile cache: map uid -> { name, photoURL }
    const [enriched, setEnriched] = useState<Record<string, { name?: string; photoURL?: string }>>({});

    useEffect(() => {
        let mounted = true;
        const looksLikeUid = (s?: string) => !s || /^[A-Za-z0-9_-]{10,}$/.test(s);

        const fetchProfile = async (uid: string) => {
            try {
                const res = await fetch(`/api/user/${uid}/profile`, { cache: 'no-store' });
                if (!res.ok) return null;
                const data = await res.json();
                return data?.profile || null;
            } catch {
                return null;
            }
        };

        (async () => {
            const toFetch = users.filter(u => (looksLikeUid(u.name) || !u.photoURL) && u.id && !enriched[u.id]);
            if (toFetch.length === 0) return;
            const copy = { ...enriched };
            await Promise.all(
                toFetch.map(async u => {
                    const profile = await fetchProfile(u.id);
                    if (!mounted) return;
                    if (profile) {
                        copy[u.id] = {
                            name: profile.displayName || profile.nickname || u.name,
                            photoURL: profile.photoURL || u.photoURL || u.avatar,
                        };
                    }
                })
            );
            if (mounted) setEnriched(copy);
        })();

        return () => { mounted = false; };
    }, [users]);

    return (
        <aside className="w-full md:w-80 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col h-full">
            <div className="p-4 md:p-6 bg-linear-to-b from-orange-50 to-white">
                <h2 className="text-lg md:text-xl font-bold text-orange-600 mb-4">Đoạn chat</h2>
                <input
                    type="text"
                    placeholder="Tìm kiếm trên Message"
                    className="w-full px-3 py-2 rounded-lg border border-orange-100 focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white text-sm"
                    disabled
                />
            </div>
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    <div className="text-center text-slate-400 py-8">Đang tải danh sách...</div>
                ) : users.length === 0 ? (
                    <div className="text-center text-slate-400 py-8">Không có người dùng nào khác.</div>
                ) : (
                    (() => {
                        const seen = new Set<string>();
                        const unique = users.filter(u => {
                            if (seen.has(u.id)) return false;
                            seen.add(u.id);
                            return true;
                        });
                        return unique.map(chat => {
                            const e = enriched[chat.id];
                            const passed: ChatUser = {
                                ...chat,
                                name: e?.name || chat.name,
                                photoURL: e?.photoURL || chat.photoURL || chat.avatar,
                            };
                            return <ChatUserItem key={chat.id} chat={passed} selected={selectedUser?.id === chat.id} lastMsg={lastFor(chat.id)} onSelect={onSelect} />;
                        });
                    })()
                )}
            </div>
        </aside>
    );
}
