'use client';
import React, { useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ChevronLeft, Smile } from 'lucide-react';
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

export default function ChatWindow({ selectedUser, messages, loadingMessages, input, sending, currentUserId, onChangeInput, onSend, replyTo, onSetReplyTo, onRevoke, onOpenSidebar, onClose, isOverlay, messagesEndRef }: Props) {
    const inputRef = useRef<HTMLTextAreaElement | null>(null);
    const messagesRef = useRef<HTMLDivElement | null>(null);
    const router = useRouter();
    const handleReply = (msg: Message) => {
        // set reply target and focus input
        console.debug('ChatWindow: handleReply', msg);
        onSetReplyTo(msg);
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    const [showEmoji, setShowEmoji] = React.useState(false);
    const [showGifModal, setShowGifModal] = React.useState(false);
    const [gifUrl, setGifUrl] = React.useState('');
    // expanded GIF catalog grouped by mood
    const gifCatalog: Record<string, string[]> = {
        all: [
            'https://media.giphy.com/media/3ohzdIuqJoo8QdKlnW/giphy.gif',
            'https://media.giphy.com/media/l0HlQ7LRalh6rQYbG/giphy.gif',
            'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
            'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif',
            'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
            'https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif',
            'https://media.giphy.com/media/KAq0b1v0uQ8bq/giphy.gif',
            'https://media.giphy.com/media/3o6Zt481isNVuQI1l6/giphy.gif',
            'https://media.giphy.com/media/1BXa2alBjrCXC/giphy.gif',
            'https://media.giphy.com/media/3oEduSbSGpGaRX2Vri/giphy.gif',
            'https://media.giphy.com/media/1zSZ3i3m8b7mY/giphy.gif',
            'https://media.giphy.com/media/3o6Zt6ML6BklcajjsA/giphy.gif'
        ],
        happy: [
            'https://media.giphy.com/media/3o6ZsYx7fX0JQ2m5pu/giphy.gif',
            'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
            'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif'
        ],
        love: [
            'https://media.giphy.com/media/l0HlQ7LRalh6rQYbG/giphy.gif',
            'https://media.giphy.com/media/3ohA2nQ1QW6zQ9k0re/giphy.gif',
            'https://media.giphy.com/media/3o6Zt6ML6BklcajjsA/giphy.gif'
        ],
        sad: [
            'https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif',
            'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif'
        ],
        funny: [
            'https://media.giphy.com/media/3oEduSbSGpGaRX2Vri/giphy.gif',
            'https://media.giphy.com/media/KAq0b1v0uQ8bq/giphy.gif'
        ],
        celebrate: [
            'https://media.giphy.com/media/3ohzdIuqJoo8QdKlnW/giphy.gif',
            'https://media.giphy.com/media/1zSZ3i3m8b7mY/giphy.gif'
        ]
    };

    const [gifMood, setGifMood] = React.useState<'all' | 'happy' | 'love' | 'sad' | 'funny' | 'celebrate'>('all');

    // emojis grouped by category for easier selection
    const emojiCatalog: Record<string, string[]> = {
        Smileys: ['😀', '😁', '😂', '🤣', '😃', '😄', '😆', '😉', '😊', '🙂', '🙃', '😅', '😇', '🤩', '🤗', '🤔', '😎'],
        People: ['👋', '🤝', '👏', '🙌', '👍', '👎', '🙏', '💪', '🤲', '🤞', '🤟', '🤘', '✌️', '🫶'],
        Love: ['❤️', '💖', '💘', '💞', '💕', '💓', '💗', '💝', '💋', '😘', '😍'],
        Food: ['🍕', '🍔', '🍟', '🌭', '🍣', '🍩', '🍪', '🍰', '🍫', '🍿'],
        Activities: ['🎉', '🎂', '🎁', '🎮', '⚽', '🏀', '🏆', '🎵', '🎬', '📸'],
        Symbols: ['✨', '🔥', '💯', '✔️', '❌', '❗', '❓', '🔔', '🔒', '🔓']
    };
    const [emojiCategory, setEmojiCategory] = React.useState<string>('Smileys');

    const sendEmoji = async (emoji: string) => {
        // send emoji directly as its own message (renders larger)
        await onSend(undefined, emoji);
        setShowEmoji(false);
    };

    const sendGif = async () => {
        if (!gifUrl) return;
        await onSend(undefined, gifUrl);
        setGifUrl('');
        setShowGifModal(false);
    };

    const sendGifFromList = async (url: string) => {
        await onSend(undefined, url);
        setShowGifModal(false);
    };

    // rely on native browser touch scrolling inside the messages container

    // While chat is mounted, prevent page overscroll to keep scroll inside messages pane
    useEffect(() => {
        const prev = document.body.style.overscrollBehavior;
        const prevHtml = document.documentElement.style.overscrollBehavior;
        try {
            document.body.style.overscrollBehavior = 'none';
            document.documentElement.style.overscrollBehavior = 'none';
        } catch {
            // ignore
        }
        return () => {
            try {
                document.body.style.overscrollBehavior = prev;
                document.documentElement.style.overscrollBehavior = prevHtml;
            } catch {
                // ignore
            }
        };
    }, []);

    // close emoji picker when clicking outside picker or emoji trigger buttons
    useEffect(() => {
        const onDocClick = (ev: MouseEvent) => {
            if (!showEmoji) return;
            const target = ev.target as Element | null;
            if (!target) return;
            if (target.closest('[data-emoji-picker]')) return; // clicked inside picker
            if (target.closest('[data-emoji-trigger]')) return; // clicked emoji toggle
            setShowEmoji(false);
        };
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, [showEmoji]);
    return (
        <main className="flex-1 flex flex-col bg-slate-50/30 h-full">
            <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b bg-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                if (onClose) return onClose();
                                if (onOpenSidebar) onOpenSidebar();
                            }}
                            className="-ml-2 mr-1 p-1 rounded-md md:hidden text-slate-600 hover:bg-slate-100"
                            aria-label="Quay lại danh sách chat"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <div
                            className="w-10 h-10 rounded-full overflow-hidden cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (selectedUser?.id) router.push(`/forum/profile/${encodeURIComponent(selectedUser.id)}`);
                            }}
                        >
                            <Image src={selectedUser.avatar || selectedUser.photoURL || '/images/nv.png'} width={40} height={40} className="w-10 h-10 rounded-full" alt="" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800">{selectedUser.name}</h3>
                            <span className="text-xs text-green-500">Ngoại tuyến</span>
                        </div>
                    </div>
                </div>

                <div
                    ref={messagesRef}
                    className={`flex-1 min-h-0 overflow-auto p-4 space-y-4 ${isOverlay ? '' : 'pb-28'}`}
                    style={{ WebkitOverflowScrolling: 'touch', touchAction: 'auto', overscrollBehaviorY: 'contain', WebkitTouchCallout: 'none' }}
                >
                    {loadingMessages ? (
                        <div className="text-center text-slate-400">Đang tải tin nhắn...</div>
                    ) : messages.length > 0 ? (
                        messages.map((msg, idx) => (
                            <MessageItem key={msg.id || idx} msg={msg} isOwn={msg.from === currentUserId} onReply={handleReply} onRevoke={onRevoke} currentReplyId={replyTo?.id} />
                        ))
                    ) : (
                        <div className="text-center text-slate-400 mt-10">Chưa có tin nhắn nào. Hãy bắt đầu câu chuyện!</div>
                    )}
                    {/* anchor for scrolling to bottom */}
                    <div ref={messagesEndRef} />
                </div>

                {/* For overlay (mobile) we render the input/footer outside the scroll area
                    so messages container is purely scrollable. For desktop we keep the
                    sticky form inside the chat window to match original layout. */}
                {!isOverlay ? (
                    <form className="p-4 bg-white border-t sticky bottom-0 z-20" onSubmit={onSend}>
                        {replyTo ? (
                            <div className="mb-2 px-3">
                                <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
                                    <div className="flex-1 text-sm text-slate-700">
                                        <div className="text-xs text-slate-500">Đang trả lời</div>
                                        <div className="mt-1 text-sm text-slate-800 font-medium">{replyTo.content.length > 120 ? replyTo.content.slice(0, 120) + '...' : replyTo.content}</div>
                                    </div>
                                    <button type="button" onClick={() => onSetReplyTo(null)} className="text-xs text-slate-400 hover:text-slate-600">Hủy</button>
                                </div>
                            </div>
                        ) : null}
                        <div className="flex items-end gap-3">
                            <div className="flex items-center gap-2">
                                <button data-emoji-trigger type="button" aria-label="Emoji" onClick={() => setShowEmoji(v => !v)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-orange-500">
                                    <Smile size={22} />
                                </button>
                                <button type="button" aria-label="GIF" onClick={() => setShowGifModal(true)} className="p-2 rounded-md hover:bg-slate-100">GIF</button>
                            </div>
                            <textarea
                                ref={inputRef}
                                rows={1}
                                placeholder="Nhập tin nhắn... (Enter gửi, Shift+Enter xuống dòng)"
                                className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-300 outline-none text-sm leading-5"
                                value={input}
                                onChange={e => {
                                    onChangeInput(e.target.value);
                                    const ta = e.target as HTMLTextAreaElement;
                                    ta.style.height = 'auto';
                                    ta.style.height = Math.min(200, ta.scrollHeight) + 'px';
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        onSend();
                                    }
                                }}
                                disabled={sending}
                            />
                            <div className="flex flex-col items-center gap-2">
                                <button
                                    type="submit"
                                    className="bg-orange-500 text-white p-2 rounded-lg hover:bg-orange-600 transition disabled:opacity-50 ml-2"
                                    disabled={sending || !input.trim()}
                                    aria-label="Gửi tin nhắn"
                                >
                                    <Send size={18} className="text-white" />
                                </button>
                                <div className="hidden md:block text-xs text-slate-400">Enter gửi</div>
                            </div>
                        </div>
                    </form>
                ) : null}

                {/* moved emoji/GIF controls into the input row for both desktop and mobile */}

                {/* If overlay mode, render input/footer as a sibling so it's outside scroll area */}
                {isOverlay ? (
                    <div className="flex-none p-4 bg-white border-t" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
                        <form onSubmit={onSend}>
                            <div className="flex items-end gap-3">
                                <div className="flex items-center gap-2">
                                    <button data-emoji-trigger type="button" aria-label="Emoji" onClick={() => setShowEmoji(v => !v)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-orange-500">
                                        <Smile size={22} />
                                    </button>
                                    <button type="button" aria-label="GIF" onClick={() => setShowGifModal(true)} className="p-2 rounded-md hover:bg-slate-100">GIF</button>
                                </div>
                                <textarea
                                    ref={inputRef}
                                    rows={1}
                                    placeholder="Nhập tin nhắn... (Enter gửi, Shift+Enter xuống dòng)"
                                    className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-300 outline-none text-sm leading-5"
                                    value={input}
                                    onChange={e => {
                                        onChangeInput(e.target.value);
                                        const ta = e.target as HTMLTextAreaElement;
                                        ta.style.height = 'auto';
                                        ta.style.height = Math.min(200, ta.scrollHeight) + 'px';
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            onSend();
                                        }
                                    }}
                                    disabled={sending}
                                />
                                <div className="flex flex-col items-center gap-2">
                                    <button
                                        type="submit"
                                        className="bg-orange-500 text-white p-2 rounded-lg hover:bg-orange-600 transition disabled:opacity-50 ml-2"
                                        disabled={sending || !input.trim()}
                                        aria-label="Gửi tin nhắn"
                                    >
                                        <Send size={18} className="text-white" />
                                    </button>
                                    <div className="hidden md:block text-xs text-slate-400">Enter gửi</div>
                                </div>
                            </div>
                        </form>
                    </div>
                ) : null}
                {/* Emoji picker */}
                {showEmoji ? (
                    <div data-emoji-picker className="absolute bottom-20 right-4 bg-white border rounded-md shadow px-2 py-1 max-w-[70%]">
                        <div className="flex gap-1 mb-1 overflow-x-auto px-1">
                            {Object.keys(emojiCatalog).map(cat => (
                                <button key={`tab-${cat}`} onClick={() => setEmojiCategory(cat)} className={`px-2 py-0.5 rounded-md text-xs ${emojiCategory === cat ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700'}`}>{cat}</button>
                            ))}
                        </div>
                        <div className="grid grid-cols-5 gap-2 px-1">
                            {(emojiCatalog[emojiCategory] || []).slice(0, 5).map((e, i) => (
                                <button key={`${emojiCategory}-${i}-${e}`} onClick={() => sendEmoji(e)} className="p-1 text-3xl leading-none text-center">{e}</button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {/* GIF modal */}
                {showGifModal ? (
                    <div className="fixed inset-0 z-60 flex items-end justify-center md:items-center md:justify-center">
                        <div className="bg-black/40 absolute inset-0" onClick={() => setShowGifModal(false)} />
                        <div className="bg-white rounded-md p-3 z-70 w-full max-w-lg max-h-[70vh] overflow-auto">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="font-semibold">Gửi GIF</h3>
                                <button className="text-sm text-slate-500" onClick={() => setShowGifModal(false)}>Đóng</button>
                            </div>
                            <input value={gifUrl} onChange={e => setGifUrl(e.target.value)} placeholder="Dán URL GIF hoặc ảnh" className="w-full mb-2 px-2 py-1 border rounded" />
                            {gifUrl ? <div className="mb-2"><img src={gifUrl} alt="preview" className="w-full object-contain rounded-md" /></div> : null}

                            <div className="mb-2">
                                <div className="flex gap-2 items-center mb-2 overflow-x-auto">
                                    {(['all', 'happy', 'love', 'sad', 'funny', 'celebrate'] as const).map(m => (
                                        <button key={m} onClick={() => setGifMood(m)} className={`px-2 py-1 rounded-full text-xs ${gifMood === m ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700'}`}>{m === 'all' ? 'Tất cả' : m.charAt(0).toUpperCase() + m.slice(1)}</button>
                                    ))}
                                </div>
                                <div className="text-sm text-slate-500 mb-2">Chọn nhanh:</div>
                                <div className="grid grid-cols-4 gap-2">
                                    {(gifMood === 'all' ? Object.values(gifCatalog).flat() : gifCatalog[gifMood]).map((g, i) => (
                                        <button key={`${g}-${i}`} onClick={() => sendGifFromList(g)} className="overflow-hidden rounded-md">
                                            <img src={g} alt="gif" className="w-full h-16 object-cover" />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 mt-2">
                                <button className="px-3 py-1 text-sm" onClick={() => setShowGifModal(false)}>Hủy</button>
                                <button className="px-3 py-1 bg-orange-500 text-white rounded text-sm" onClick={sendGif}>Gửi</button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </main>
    );
}
