'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatUser, Message } from '../types';
import ChatUserItem from './ChatUserItem';

interface Props {
    users: ChatUser[];
    loading: boolean;
    selectedUser: ChatUser | null;
    messages: Message[];
    onSelect: (u: ChatUser) => void;
}

type Enriched = Record<string, { name?: string; photoURL?: string }>;

// Bỏ dấu tiếng Việt để tìm kiếm "nguyen" ra được "Nguyễn"
const normalize = (s?: string) =>
    (s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();

const looksLikeUid = (s?: string) => !s || /^[A-Za-z0-9_-]{10,}$/.test(s);

function SkeletonRow() {
    return (
        <div className="flex items-center gap-3 px-4 py-3 animate-pulse">
            <div className="h-12 w-12 shrink-0 rounded-full bg-slate-200" />
            <div className="flex-1 space-y-2">
                <div className="h-3 w-2/5 rounded-full bg-slate-200" />
                <div className="h-3 w-4/5 rounded-full bg-slate-100" />
            </div>
        </div>
    );
}

export default function ChatSidebar({ users, loading, selectedUser, messages, onSelect }: Props) {
    const [query, setQuery] = useState('');
    const [enriched, setEnriched] = useState<Enriched>({});
    const requested = useRef<Set<string>>(new Set());

    const lastFor = (chatId: string) => {
        if (!selectedUser || selectedUser.id !== chatId) return null;
        return messages.length > 0 ? messages[messages.length - 1] : null;
    };

    // Bổ sung tên + ảnh đại diện còn thiếu. Mỗi uid chỉ gọi API một lần.
    useEffect(() => {
        let mounted = true;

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

        const toFetch = users.filter(
            u => u.id && (looksLikeUid(u.name) || !u.photoURL) && !requested.current.has(u.id)
        );
        if (toFetch.length === 0) return;
        toFetch.forEach(u => requested.current.add(u.id));

        (async () => {
            const results = await Promise.all(
                toFetch.map(async u => ({ u, profile: await fetchProfile(u.id) }))
            );
            if (!mounted) return;
            setEnriched(prev => {
                const next = { ...prev };
                results.forEach(({ u, profile }) => {
                    if (!profile) return;
                    next[u.id] = {
                        name: profile.displayName || profile.nickname || u.name,
                        photoURL: profile.photoURL || u.photoURL || u.avatar,
                    };
                });
                return next;
            });
        })();

        return () => {
            mounted = false;
        };
    }, [users]);

    // Loại trùng + gộp dữ liệu đã bổ sung
    const list = useMemo<ChatUser[]>(() => {
        const seen = new Set<string>();
        const out: ChatUser[] = [];
        for (const u of users) {
            if (seen.has(u.id)) continue;
            seen.add(u.id);
            const e = enriched[u.id];
            out.push({
                ...u,
                name: e?.name || u.name,
                photoURL: e?.photoURL || u.photoURL || u.avatar,
            });
        }
        return out;
    }, [users, enriched]);

    const filtered = useMemo(() => {
        const q = normalize(query);
        if (!q) return list;
        return list.filter(u => normalize(u.name).includes(q));
    }, [list, query]);

    return (
        <aside className="flex h-full w-full flex-col border-b border-slate-200 bg-white md:w-80 md:border-b-0 md:border-r">
            {/* Header */}
            <div className="shrink-0 bg-linear-to-b from-orange-50 via-orange-50/40 to-white px-4 pb-3 pt-4 md:px-5 md:pt-6">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">Đoạn chat</h2>
                    {!loading && list.length > 0 && (
                        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                            {list.length}
                        </span>
                    )}
                </div>

                <div className="relative">
                    <svg
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                    >
                        <circle cx="9" cy="9" r="6" />
                        <path d="M14 14l4 4" />
                    </svg>
                    <input
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Tìm người trong đoạn chat"
                        aria-label="Tìm kiếm đoạn chat"
                        className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-200"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Xoá nội dung tìm kiếm"
                            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                        >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                                <path d="M5 5l10 10M15 5L5 15" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>

            {/* Danh sách */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.200)_transparent]">
                {loading ? (
                    <div aria-busy="true" aria-label="Đang tải danh sách">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <SkeletonRow key={i} />
                        ))}
                    </div>
                ) : list.length === 0 ? (
                    <div className="flex flex-col items-center px-6 py-14 text-center">
                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
                            </svg>
                        </div>
                        <p className="text-sm font-semibold text-slate-700">Chưa có đoạn chat nào</p>
                        <p className="mt-1 text-xs text-slate-500">Khi có người nhắn tin, họ sẽ hiện ở đây.</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                        <p className="text-sm font-semibold text-slate-700">Không tìm thấy kết quả</p>
                        <p className="mt-1 text-xs text-slate-500">Thử tìm bằng tên khác hoặc xoá bộ lọc.</p>
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="mt-3 rounded-full bg-orange-50 px-4 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                        >
                            Xoá tìm kiếm
                        </button>
                    </div>
                ) : (
                    filtered.map(chat => (
                        <ChatUserItem
                            key={chat.id}
                            chat={chat}
                            selected={selectedUser?.id === chat.id}
                            lastMsg={lastFor(chat.id)}
                            onSelect={onSelect}
                        />
                    ))
                )}
            </div>
        </aside>
    );
}