"use client";
import React, { useEffect, useRef, useState } from "react";
import { MessageCircleMore, Menu } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import HeaderMMO from "../../components/ui/forum/HeaderMMO";
import NotifiMMO from "../../components/ui/forum/NotifiMMO";
import { useSearchParams } from 'next/navigation';
import type { ChatUser, Message } from './types';
import ChatSidebar from './components/ChatSidebar';
import ChatWindow from './components/ChatWindow';

export default function MessagesPage() {
    const { user } = useFirebaseAuth();
    const searchParams = useSearchParams();
    const toUid = searchParams?.get('to');

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [users, setUsers] = useState<ChatUser[]>([]);
    const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [replyTo, setReplyTo] = useState<Message | null>(null);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const eventSourceRef = useRef<EventSource | null>(null);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        if (toUid && !selectedUser) {
            setSelectedUser({ id: toUid, name: toUid });
            setUsers(prev => [{ id: toUid, name: toUid }, ...prev]);
        }
    }, [toUid, selectedUser]);

    // Load only participants who exchanged messages with the current user
    useEffect(() => {
        if (!user?.uid) return;
        let mounted = true;
        setLoadingUsers(true);
        (async () => {
            try {
                const res = await fetch(`/api/messages?user1=${user.uid}&user2=all`);
                const data = await res.json();
                if (!mounted) return;
                const msgs: Message[] = Array.isArray(data.messages) ? data.messages : [];

                const otherSet = new Set<string>();
                const unreadCount: Record<string, number> = {};

                msgs.forEach(m => {
                    if (m.from === user.uid && m.to) otherSet.add(m.to);
                    if (m.to === user.uid && m.from) {
                        otherSet.add(m.from);
                        // Count unread messages from each user
                        if (!m.read) {
                            if (!unreadCount[m.from]) unreadCount[m.from] = 0;
                            unreadCount[m.from]++;
                        }
                    }
                });

                const uids = Array.from(otherSet);
                const list: ChatUser[] = [];

                const profiles = await Promise.all(uids.map(uid =>
                    fetch(`/api/user/${uid}/profile`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
                ));

                profiles.forEach((p, idx) => {
                    const uid = uids[idx];
                    if (p && p.profile) {
                        list.push({ id: uid, name: p.profile.displayName || p.profile.nickname || uid, photoURL: p.profile.photoURL || '', unread: unreadCount[uid] || 0 });
                    } else {
                        list.push({ id: uid, name: uid, photoURL: '', unread: unreadCount[uid] || 0 });
                    }
                });

                if (mounted) setUsers(list);
            } catch {
                // ignore
            } finally {
                if (mounted) setLoadingUsers(false);
            }
        })();
        return () => { mounted = false; };
    }, [user?.uid]);
    // Open SSE to listen for incoming messages to current user
    useEffect(() => {
        if (!user?.uid) return;
        try {
            if (eventSourceRef.current) eventSourceRef.current.close();
            const es = new EventSource(`/api/messages/stream?uid=${user.uid}`);
            es.onmessage = (ev) => {
                try {
                    const msg = JSON.parse(ev.data) as Message;
                    const isRevoked = !!msg.revoked;

                    // If active chat with the partner (either they sent to us or we sent to them)
                    if (selectedUser && (selectedUser.id === msg.from || selectedUser.id === msg.to)) {
                        setMessages(prev => {
                            if (msg.id) {
                                const exists = prev.find(m => m.id === msg.id);
                                if (exists) {
                                    // update existing message (handles revokes/edits)
                                    return prev.map(m => m.id === msg.id ? { ...m, ...msg } : m);
                                }
                            }
                            // append new message
                            return [...prev, msg];
                        });
                        // reset unread for this partner
                        const partnerId = msg.from === user.uid ? msg.to : msg.from;
                        setUsers(prev => prev.map(u => u.id === partnerId ? { ...u, unread: 0 } : u));
                        return;
                    }

                    // Not active chat: only increment unread for real incoming messages (not revoke events)
                    if (msg.to === user.uid && !isRevoked) {
                        setUsers(prev => {
                            const found = prev.find(u => u.id === msg.from);
                            if (found) {
                                return prev.map(u => u.id === msg.from ? { ...u, unread: (u.unread || 0) + 1 } : u);
                            }
                            return [{ id: msg.from, name: msg.from, unread: 1 }, ...prev];
                        });
                    } else {
                        // ensure partner exists in sidebar (for revoke events or other updates)
                        const partnerId = msg.from === user.uid ? msg.to : msg.from;
                        setUsers(prev => {
                            const found = prev.find(u => u.id === partnerId);
                            if (found) return prev;
                            return [{ id: partnerId, name: partnerId, photoURL: '', unread: 0 }, ...prev];
                        });
                    }
                } catch {
                    // ignore JSON parse
                }
            };
            es.onerror = () => { /* browser will attempt reconnect */ };
            eventSourceRef.current = es;
        } catch {
            // ignore
        }
        return () => { if (eventSourceRef.current) { eventSourceRef.current.close(); eventSourceRef.current = null; } };
    }, [user?.uid, selectedUser]);

    // Load conversation history when a chat is selected
    useEffect(() => {
        if (!user?.uid || !selectedUser?.id) return;
        let mounted = true;
        const controller = new AbortController();
        (async () => {
            setLoadingMessages(true);
            try {
                const res = await fetch(`/api/messages?user1=${user.uid}&user2=${selectedUser.id}`, { signal: controller.signal });
                if (!mounted) return;
                const data = await res.json();
                const msgs: Message[] = Array.isArray(data.messages) ? data.messages : [];
                setMessages(msgs);

                // ensure selected user appears in users list (enriched if possible)
                setUsers(prev => {
                    const exists = prev.find(u => u.id === selectedUser.id);
                    if (exists) return prev;
                    return [{ id: selectedUser.id, name: selectedUser.name || selectedUser.id, photoURL: selectedUser.photoURL || '' }, ...prev];
                });
            } catch {
                // ignore network/abort
            } finally {
                if (mounted) setLoadingMessages(false);
            }
        })();
        return () => { mounted = false; controller.abort(); };
    }, [selectedUser, user?.uid]);

    const handleSend = async (e?: React.FormEvent, contentOverride?: string) => {
        if (e) e.preventDefault();
        const content = (typeof contentOverride === 'string' ? contentOverride : input.trim());
        if (!content || !user?.uid || !selectedUser?.id) return;
        setSending(true);
        try {
            const body: { from: string; to: string; content: string; repliedToId?: string } = { from: user.uid, to: selectedUser.id, content };
            if (replyTo?.id) body.repliedToId = replyTo.id;
            const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            const data = await res.json();
            if (res.ok && data?.message) {
                setMessages(prev => [...prev, data.message]);
                // sent message implies this chat is active: ensure unread reset
                setUsers(prev => prev.map(u => u.id === selectedUser.id ? { ...u, unread: 0 } : u));
                // clear reply target after successful send
                setReplyTo(null);
            } else {
                // fallback: append locally
                const msg: Message = { from: user.uid, to: selectedUser.id, content, timestamp: Date.now(), read: false, repliedTo: replyTo ? { id: replyTo.id, from: replyTo.from, content: replyTo.content, timestamp: replyTo.timestamp } : undefined };
                setMessages(prev => [...prev, msg]);
            }
            // only clear input when sending from input, not when sending override content
            if (typeof contentOverride !== 'string') setInput('');
        } finally {
            setSending(false);
        }
    };

    const handleRevoke = async (messageId?: string) => {
        if (!messageId || !user?.uid) return;
        try {
            const res = await fetch('/api/messages', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messageId, actor: user.uid }) });
            const data = await res.json();
            if (res.ok && data?.message) {
                setMessages(prev => prev.map(m => (m.id === data.message.id ? { ...m, revoked: data.message.revoked, revokedAt: data.message.revokedAt } : m)));
            }
        } catch {
            // ignore
        }
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // When a selectedUser is a raw uid or missing display info, fetch profile to enrich it
    useEffect(() => {
        let mounted = true;
        const needsEnrich = (u?: ChatUser | null) => {
            if (!u) return false;
            const looksLikeUid = /^[A-Za-z0-9_-]{10,}$/.test(u.name || '');
            return looksLikeUid || !u.photoURL;
        };

        if (!selectedUser) return;
        if (!needsEnrich(selectedUser)) return;

        (async () => {
            try {
                const res = await fetch(`/api/user/${selectedUser.id}/profile`, { cache: 'no-store' });
                if (!mounted) return;
                if (!res.ok) return;
                const data = await res.json();
                if (data?.profile) {
                    setSelectedUser(prev => prev && ({ ...prev, name: data.profile.displayName || prev.name, photoURL: data.profile.photoURL || prev.photoURL }));
                }
            } catch {
                // ignore
            }
        })();

        return () => { mounted = false; };
    }, [selectedUser]);

    useEffect(() => {
        const setVh = () => {
            document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
        };
        setVh();
        window.addEventListener('resize', setVh);
        return () => window.removeEventListener('resize', setVh);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        // only treat as mobile overlay when device is touch (coarse pointer) and narrow
        const mq = window.matchMedia('(pointer: coarse) and (max-width: 767px)');
        const update = () => setIsMobile(mq.matches);
        update();
        try {
            mq.addEventListener('change', update);
        } catch {
            // Safari fallback: call legacy addListener if present
            const mqLegacy = mq as MediaQueryList & {
                addListener?: (listener: (e: MediaQueryListEvent) => void) => void;
                removeListener?: (listener: (e: MediaQueryListEvent) => void) => void;
            };
            if (typeof mqLegacy.addListener === 'function') {
                mqLegacy.addListener(update as unknown as (e: MediaQueryListEvent) => void);
            }
        }
        return () => {
            try {
                mq.removeEventListener('change', update);
            } catch {
                const mqLegacy = mq as MediaQueryList & {
                    addListener?: (listener: (e: MediaQueryListEvent) => void) => void;
                    removeListener?: (listener: (e: MediaQueryListEvent) => void) => void;
                };
                if (typeof mqLegacy.removeListener === 'function') {
                    mqLegacy.removeListener(update as unknown as (e: MediaQueryListEvent) => void);
                }
            }
        };
    }, []);

    // Note: mobile overlay will prevent background scroll; no body overflow toggling here.

    return (
        <div className="min-h-screen bg-linear-to-br from-white to-orange-50/40">
            {/* Hide global header/notifications on small screens when a chat is opened */}
            {!(isMobile && selectedUser) && <>
                <NotifiMMO />
                <HeaderMMO />
            </>}
            <div
                className={`max-w-7xl mx-auto flex flex-col md:flex-row min-h-0 rounded-2xl shadow-lg border border-slate-100 overflow-hidden mt-0 md:mt-2 bg-white`}
                style={{ height: 'calc(var(--vh, 1vh) * 100 - 100px)' }}
            >
                {/* Desktop sidebar */}
                <div className="hidden md:block">
                    <ChatSidebar users={users} loading={loadingUsers} selectedUser={selectedUser} messages={messages} onSelect={(u) => { setSelectedUser(u); }} />
                </div>

                {/* Mobile overlay sidebar */}
                <div className={`fixed inset-y-0 left-0 z-50 w-80 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 md:hidden`}>
                    <ChatSidebar users={users} loading={loadingUsers} selectedUser={selectedUser} messages={messages} onSelect={(u) => { setSelectedUser(u); setSidebarOpen(false); }} />
                </div>
                {/* Backdrop for mobile when open */}
                {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />}

                {selectedUser ? (
                    // On mobile we render the chat in an overlay below. Here render only for non-mobile (desktop/tablet).
                    !isMobile ? (
                        <ChatWindow selectedUser={selectedUser} messages={messages} loadingMessages={loadingMessages} input={input} sending={sending} currentUserId={user?.uid} onChangeInput={setInput} onSend={handleSend} replyTo={replyTo} onSetReplyTo={setReplyTo} onRevoke={handleRevoke} onOpenSidebar={() => setSidebarOpen(true)} onClose={() => setSelectedUser(null)} messagesEndRef={messagesEndRef} />
                    ) : null
                ) : (
                    <main className="flex-1 flex flex-col bg-slate-50/30">
                        <div className="relative flex-1 flex flex-col items-center justify-center p-8">
                            {/* Mobile hamburger to open sidebar when no conversation selected */}
                            <button
                                type="button"
                                onClick={() => setSidebarOpen(true)}
                                className="absolute top-4 left-4 md:hidden p-2 rounded-md bg-white shadow text-slate-600"
                                aria-label="Mở danh sách chat"
                            >
                                <Menu size={18} />
                            </button>

                            <div className="bg-orange-500 rounded-2xl p-6 mb-6 flex items-center justify-center">
                                <MessageCircleMore size={64} className="text-white" />
                            </div>
                            <h1 className="text-2xl font-bold text-orange-700 mb-2">Anbi Messenger</h1>
                            <p className="text-slate-600 mb-6 text-center max-w-sm">Chọn một cuộc trò chuyện để bắt đầu kết nối với cộng đồng MMO.</p>
                            <button onClick={() => window.location.href = '/forum/members'} className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-lg font-semibold shadow transition">Tìm kiếm thành viên</button>
                        </div>
                    </main>
                )}
            </div>
            {/* Mobile full-screen overlay for chat */}
            {isMobile && selectedUser && (
                <div className="fixed inset-0 z-50 md:hidden bg-white flex flex-col"
                    style={{ height: 'calc(var(--vh, 1vh) * 100)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
                    <ChatWindow selectedUser={selectedUser} messages={messages} loadingMessages={loadingMessages} input={input} sending={sending} currentUserId={user?.uid} onChangeInput={setInput} onSend={handleSend} replyTo={replyTo} onSetReplyTo={setReplyTo} onRevoke={handleRevoke} onOpenSidebar={() => setSidebarOpen(true)} onClose={() => setSelectedUser(null)} messagesEndRef={messagesEndRef} isOverlay />
                </div>
            )}
        </div>
    );
}