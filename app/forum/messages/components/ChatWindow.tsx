'use client';
import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ChevronLeft, Smile, X, ArrowDown, MessageCircleHeart } from 'lucide-react';
import Image from 'next/image';
import type { ChatUser, Message } from '../types';
import type { RefObject } from 'react';
import MessageItem from './MessageItem';

interface Props {
    selectedUser: ChatUser;
    messages: Message[];
    loadingMessages: boolean;
    input: string;
    sending: boolean;
    currentUserId?: string | null;
    onChangeInput: (v: string) => void;
    onSend: (e?: React.FormEvent, contentOverride?: string) => Promise<void>;
    replyTo?: Message | null;
    onSetReplyTo: (m: Message | null) => void;
    onRevoke?: (msgId?: string) => void;
    onOpenSidebar?: () => void;
    onClose?: () => void;
    isOverlay?: boolean;
    messagesEndRef?: RefObject<HTMLDivElement | null>;
}

type GifMood = 'all' | 'happy' | 'love' | 'sad' | 'funny' | 'celebrate';

const GIF_MOODS: { key: GifMood; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: 'happy', label: 'Vui' },
    { key: 'love', label: 'Yêu thương' },
    { key: 'sad', label: 'Buồn' },
    { key: 'funny', label: 'Hài' },
    { key: 'celebrate', label: 'Ăn mừng' },
];

const GIF_CATALOG: Record<Exclude<GifMood, 'all'>, string[]> = {
    happy: [
        'https://media.giphy.com/media/3o6ZsYx7fX0JQ2m5pu/giphy.gif',
        'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
        'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif',
    ],
    love: [
        'https://media.giphy.com/media/l0HlQ7LRalh6rQYbG/giphy.gif',
        'https://media.giphy.com/media/3ohA2nQ1QW6zQ9k0re/giphy.gif',
        'https://media.giphy.com/media/3o6Zt6ML6BklcajjsA/giphy.gif',
    ],
    sad: [
        'https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif',
        'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
    ],
    funny: [
        'https://media.giphy.com/media/3oEduSbSGpGaRX2Vri/giphy.gif',
        'https://media.giphy.com/media/KAq0b1v0uQ8bq/giphy.gif',
    ],
    celebrate: [
        'https://media.giphy.com/media/3ohzdIuqJoo8QdKlnW/giphy.gif',
        'https://media.giphy.com/media/1zSZ3i3m8b7mY/giphy.gif',
    ],
};

const GIF_EXTRA = [
    'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
    'https://media.giphy.com/media/3o6Zt481isNVuQI1l6/giphy.gif',
    'https://media.giphy.com/media/1BXa2alBjrCXC/giphy.gif',
];

const EMOJI_CATALOG: { key: string; icon: string; label: string; items: string[] }[] = [
    { key: 'smileys', icon: '😀', label: 'Mặt cười', items: ['😀', '😁', '😂', '🤣', '😃', '😄', '😆', '😉', '😊', '🙂', '🙃', '😅', '😇', '🤩', '🤗', '🤔', '😎'] },
    { key: 'people', icon: '👋', label: 'Cử chỉ', items: ['👋', '🤝', '👏', '🙌', '👍', '👎', '🙏', '💪', '🤲', '🤞', '🤟', '🤘', '✌️', '🫶'] },
    { key: 'love', icon: '❤️', label: 'Yêu thương', items: ['❤️', '💖', '💘', '💞', '💕', '💓', '💗', '💝', '💋', '😘', '😍'] },
    { key: 'food', icon: '🍕', label: 'Đồ ăn', items: ['🍕', '🍔', '🍟', '🌭', '🍣', '🍩', '🍪', '🍰', '🍫', '🍿'] },
    { key: 'activities', icon: '🎉', label: 'Hoạt động', items: ['🎉', '🎂', '🎁', '🎮', '⚽', '🏀', '🏆', '🎵', '🎬', '📸'] },
    { key: 'symbols', icon: '✨', label: 'Biểu tượng', items: ['✨', '🔥', '💯', '✔️', '❌', '❗', '❓', '🔔', '🔒', '🔓'] },
];

function MessageSkeleton() {
    return (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Đang tải tin nhắn">
            <div className="h-10 w-2/3 rounded-2xl rounded-bl-md bg-slate-200/70 sm:w-1/3" />
            <div className="ml-auto h-10 w-1/2 rounded-2xl rounded-br-md bg-orange-200/60 sm:w-1/4" />
            <div className="h-16 w-3/4 rounded-2xl rounded-bl-md bg-slate-200/70 sm:w-2/5" />
            <div className="ml-auto h-10 w-2/5 rounded-2xl rounded-br-md bg-orange-200/60 sm:w-1/5" />
        </div>
    );
}

export default function ChatWindow({
    selectedUser,
    messages,
    loadingMessages,
    input,
    sending,
    currentUserId,
    onChangeInput,
    onSend,
    replyTo,
    onSetReplyTo,
    onRevoke,
    onOpenSidebar,
    onClose,
    isOverlay,
    messagesEndRef,
}: Props) {
    const inputRef = useRef<HTMLTextAreaElement | null>(null);
    const messagesRef = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    const [showEmoji, setShowEmoji] = useState(false);
    const [emojiTab, setEmojiTab] = useState(EMOJI_CATALOG[0].key);
    const [showGifModal, setShowGifModal] = useState(false);
    const [gifUrl, setGifUrl] = useState('');
    const [gifMood, setGifMood] = useState<GifMood>('all');
    const [showJump, setShowJump] = useState(false);

    const allGifs = useMemo(
        () => Array.from(new Set([...Object.values(GIF_CATALOG).flat(), ...GIF_EXTRA])),
        []
    );
    const gifList = gifMood === 'all' ? allGifs : GIF_CATALOG[gifMood];
    const activeEmoji = EMOJI_CATALOG.find(c => c.key === emojiTab) || EMOJI_CATALOG[0];

    const avatarSrc = selectedUser.avatar || selectedUser.photoURL || '/images/nv.png';

    const handleReply = (msg: Message) => {
        onSetReplyTo(msg);
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    const sendEmoji = async (emoji: string) => {
        await onSend(undefined, emoji);
        setShowEmoji(false);
    };

    const sendGif = async () => {
        if (!gifUrl.trim()) return;
        await onSend(undefined, gifUrl.trim());
        setGifUrl('');
        setShowGifModal(false);
    };

    const sendGifFromList = async (url: string) => {
        await onSend(undefined, url);
        setShowGifModal(false);
    };

    const scrollToBottom = useCallback((smooth = true) => {
        if (messagesEndRef?.current) {
            messagesEndRef.current.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'end' });
        } else if (messagesRef.current) {
            messagesRef.current.scrollTo({ top: messagesRef.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
        }
    }, [messagesEndRef]);

    const handleScroll = () => {
        const el = messagesRef.current;
        if (!el) return;
        const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
        setShowJump(distance > 240);
    };

    // Giữ cuộn trong khung tin nhắn, không kéo cả trang
    useEffect(() => {
        const prev = document.body.style.overscrollBehavior;
        const prevHtml = document.documentElement.style.overscrollBehavior;
        document.body.style.overscrollBehavior = 'none';
        document.documentElement.style.overscrollBehavior = 'none';
        return () => {
            document.body.style.overscrollBehavior = prev;
            document.documentElement.style.overscrollBehavior = prevHtml;
        };
    }, []);

    // Tự co giãn ô nhập, và về 1 dòng sau khi gửi
    useEffect(() => {
        const ta = inputRef.current;
        if (!ta) return;
        ta.style.height = 'auto';
        ta.style.height = Math.min(160, ta.scrollHeight) + 'px';
    }, [input]);

    // Trên máy có chuột: tự focus lại ô nhập sau khi gửi xong
    useEffect(() => {
        if (sending) return;
        if (typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches) {
            inputRef.current?.focus();
        }
    }, [sending, selectedUser.id]);

    // Đóng emoji khi bấm ra ngoài; Esc đóng emoji và GIF
    useEffect(() => {
        const onDocClick = (ev: MouseEvent | TouchEvent) => {
            if (!showEmoji) return;
            const target = ev.target as Element | null;
            if (!target) return;
            if (target.closest('[data-emoji-picker]') || target.closest('[data-emoji-trigger]')) return;
            setShowEmoji(false);
        };
        const onKey = (ev: KeyboardEvent) => {
            if (ev.key !== 'Escape') return;
            setShowEmoji(false);
            setShowGifModal(false);
        };
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('touchstart', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('touchstart', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [showEmoji]);

    const canSend = !sending && input.trim().length > 0;

    return (
        <main className="relative flex h-full min-w-0 flex-1 flex-col bg-linear-to-b from-slate-50 to-orange-50/30">
            {/* Header */}
            <header className="z-20 flex shrink-0 items-center gap-2 border-b border-slate-200 bg-white/85 px-2 py-2.5 backdrop-blur sm:gap-3 sm:px-4 sm:py-3">
                <button
                    type="button"
                    onClick={() => {
                        if (onClose) return onClose();
                        if (onOpenSidebar) onOpenSidebar();
                    }}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 active:bg-slate-200 ${isOverlay ? '' : 'md:hidden'}`}
                    aria-label="Quay lại danh sách chat"
                >
                    <ChevronLeft size={22} />
                </button>

                <button
                    type="button"
                    onClick={() => selectedUser?.id && router.push(`/forum/profile/${encodeURIComponent(selectedUser.id)}`)}
                    className="flex min-w-0 items-center gap-3 rounded-xl py-1 pr-3 text-left transition hover:bg-slate-50"
                    aria-label={`Xem trang cá nhân của ${selectedUser.name}`}
                >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-orange-100">
                        <Image src={avatarSrc} width={40} height={40} className="h-10 w-10 rounded-full object-cover" alt="" />
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold leading-tight text-slate-900">{selectedUser.name}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
                            Ngoại tuyến
                        </span>
                    </span>
                </button>
            </header>

            {/* Tin nhắn */}
            <div className="relative min-h-0 flex-1">
                <div
                    ref={messagesRef}
                    onScroll={handleScroll}
                    className="h-full overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.300)_transparent] sm:px-6"
                    style={{ WebkitOverflowScrolling: 'touch' }}
                >
                    <div className="mx-auto w-full max-w-3xl space-y-3 sm:space-y-4">
                        {loadingMessages ? (
                            <MessageSkeleton />
                        ) : messages.length > 0 ? (
                            messages.map((msg, idx) => (
                                <MessageItem
                                    key={msg.id || idx}
                                    msg={msg}
                                    isOwn={msg.from === currentUserId}
                                    onReply={handleReply}
                                    onRevoke={onRevoke}
                                    currentReplyId={replyTo?.id}
                                />
                            ))
                        ) : (
                            <div className="flex flex-col items-center px-6 py-16 text-center">
                                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 text-orange-500">
                                    <MessageCircleHeart size={30} />
                                </div>
                                <p className="text-base font-semibold text-slate-800">Chưa có tin nhắn nào</p>
                                <p className="mt-1 max-w-xs text-sm text-slate-500">
                                    Gửi lời chào đầu tiên tới {selectedUser.name} để bắt đầu cuộc trò chuyện.
                                </p>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {showJump && (
                    <button
                        type="button"
                        onClick={() => scrollToBottom(true)}
                        aria-label="Cuộn xuống tin nhắn mới nhất"
                        className="absolute bottom-3 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-lg transition hover:text-orange-600 active:scale-95"
                    >
                        <ArrowDown size={18} />
                    </button>
                )}
            </div>

            {/* Ô soạn tin */}
            <div className="relative z-20 shrink-0 border-t border-slate-200 bg-white px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pt-3 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="mx-auto w-full max-w-3xl">
                    {replyTo && (
                        <div className="mb-2 flex items-start gap-3 rounded-xl border-l-4 border-orange-400 bg-orange-50/70 py-2 pl-3 pr-2">
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-orange-700">Đang trả lời</div>
                                <div className="mt-0.5 line-clamp-2 break-words text-sm text-slate-700">{replyTo.content}</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => onSetReplyTo(null)}
                                aria-label="Huỷ trả lời"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-white hover:text-slate-600"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    )}

                    {/* Bảng emoji */}
                    {showEmoji && (
                        <div
                            data-emoji-picker
                            className="absolute bottom-full left-2 mb-2 w-[min(21rem,calc(100vw-1rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:left-4"
                        >
                            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 p-1.5" role="tablist">
                                {EMOJI_CATALOG.map(cat => (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={emojiTab === cat.key}
                                        aria-label={cat.label}
                                        title={cat.label}
                                        onClick={() => setEmojiTab(cat.key)}
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg transition ${emojiTab === cat.key ? 'bg-orange-100' : 'hover:bg-slate-100'}`}
                                    >
                                        {cat.icon}
                                    </button>
                                ))}
                            </div>
                            <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto p-2">
                                {activeEmoji.items.map((e, i) => (
                                    <button
                                        key={`${activeEmoji.key}-${i}`}
                                        type="button"
                                        onClick={() => sendEmoji(e)}
                                        className="flex aspect-square items-center justify-center rounded-lg text-2xl leading-none transition hover:bg-slate-100 active:scale-90"
                                    >
                                        {e}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <form
                        onSubmit={e => {
                            e.preventDefault();
                            if (canSend) onSend(e);
                        }}
                        className="flex items-end gap-1 rounded-3xl border border-slate-200 bg-slate-50 p-1.5 transition focus-within:border-orange-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-200"
                    >
                        <button
                            data-emoji-trigger
                            type="button"
                            aria-label="Chọn emoji"
                            aria-expanded={showEmoji}
                            onClick={() => setShowEmoji(v => !v)}
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-orange-50 hover:text-orange-500 ${showEmoji ? 'bg-orange-50 text-orange-500' : 'text-slate-500'}`}
                        >
                            <Smile size={22} />
                        </button>
                        <button
                            type="button"
                            aria-label="Chọn GIF"
                            onClick={() => {
                                setShowEmoji(false);
                                setShowGifModal(true);
                            }}
                            className="flex h-10 shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-bold tracking-wide text-slate-500 transition hover:bg-orange-50 hover:text-orange-500"
                        >
                            GIF
                        </button>

                        <textarea
                            ref={inputRef}
                            rows={1}
                            placeholder="Nhập tin nhắn…"
                            aria-label="Nhập tin nhắn"
                            enterKeyHint="send"
                            className="max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-5 text-slate-900 outline-none placeholder:text-slate-400"
                            value={input}
                            onChange={e => onChangeInput(e.target.value)}
                            onKeyDown={e => {
                                // Không gửi khi đang gõ dấu tiếng Việt (IME/Telex)
                                if (e.nativeEvent.isComposing) return;
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (canSend) onSend();
                                }
                            }}
                            readOnly={sending}
                        />

                        <button
                            type="submit"
                            disabled={!canSend}
                            aria-label="Gửi tin nhắn"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm transition hover:bg-orange-600 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                        >
                            <Send size={18} />
                        </button>
                    </form>
                    <p className="mt-1.5 hidden text-center text-[11px] text-slate-400 md:block">
                        Enter để gửi · Shift+Enter để xuống dòng
                    </p>
                </div>
            </div>

            {/* GIF: dạng bottom sheet trên điện thoại, hộp thoại giữa màn hình trên máy lớn */}
            {showGifModal && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Gửi GIF">
                    <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => setShowGifModal(false)} />
                    <div className="relative flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
                        <div className="flex items-center justify-between px-4 pb-2 pt-4">
                            <h3 className="text-base font-semibold text-slate-900">Gửi GIF</h3>
                            <button
                                type="button"
                                onClick={() => setShowGifModal(false)}
                                aria-label="Đóng"
                                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                            <input
                                value={gifUrl}
                                onChange={e => setGifUrl(e.target.value)}
                                placeholder="Dán đường dẫn GIF hoặc ảnh"
                                inputMode="url"
                                className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-200"
                            />
                            {gifUrl && (
                                <div className="mb-3 overflow-hidden rounded-xl bg-slate-100">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={gifUrl} alt="Xem trước GIF" className="max-h-56 w-full object-contain" />
                                </div>
                            )}

                            <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
                                {GIF_MOODS.map(m => (
                                    <button
                                        key={m.key}
                                        type="button"
                                        onClick={() => setGifMood(m.key)}
                                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${gifMood === m.key ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>

                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                {gifList.map(g => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => sendGifFromList(g)}
                                        className="group aspect-square overflow-hidden rounded-xl bg-slate-100"
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={g} alt="GIF" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105 group-active:scale-95" />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 border-t border-slate-100 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                            <button type="button" className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100" onClick={() => setShowGifModal(false)}>
                                Huỷ
                            </button>
                            <button
                                type="button"
                                onClick={sendGif}
                                disabled={!gifUrl.trim()}
                                className="rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-400"
                            >
                                Gửi
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}