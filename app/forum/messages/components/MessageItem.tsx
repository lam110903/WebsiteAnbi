'use client';
import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';
import { formatTimeAgo } from '../utils';
interface Props {
    msg: Message;
    isOwn: boolean;
    onReply?: (msg: Message) => void;
    onRevoke?: (msgId: string | undefined) => void;
    currentReplyId?: string | null;
}

export default function MessageItem({ msg, isOwn, onReply, onRevoke, currentReplyId }: Props) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const onDoc = (e: MouseEvent) => {
            if (!menuRef.current) return;
            if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
        };
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
    }, []);

    const actionColumn = (
        <div className="flex flex-col mt-1 gap-2 relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => { console.debug('MessageItem: reply clicked', msg); onReply && onReply(msg); }}
                aria-label="Trả lời"
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 19l-7-7 7-7" /><path d="M3 12h11a4 4 0 0 1 4 4v1" /></svg>
            </button>

            <button type="button" onClick={() => setMenuOpen(v => !v)} className="p-1 rounded-full hover:bg-slate-100 text-slate-400">⋯</button>

            {menuOpen ? (
                <div className="absolute left-0 top-6 bg-white border rounded-md shadow py-1 w-28">
                    {!msg.revoked ? (
                        isOwn ? (
                            <button onClick={() => { setMenuOpen(false); onRevoke && onRevoke(msg.id); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Thu hồi</button>
                        ) : (
                            <div className="w-full px-3 py-2 text-sm text-slate-400">Không có quyền</div>
                        )
                    ) : (
                        <div className="w-full px-3 py-2 text-sm text-slate-400">Đã thu hồi</div>
                    )}
                </div>
            ) : null}
        </div>
    );

    return (
        <div className={`flex items-start ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {isOwn ? (
                // actions on left for own messages
                <div className="mr-3">{actionColumn}</div>
            ) : null}

            <div
                className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm ${isOwn
                    ? 'bg-orange-500 text-white rounded-tr-none'
                    : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
                    }`}
            >
                {!msg.repliedTo ? (
                    // Only show the visual square when this message is the one currently being replied to
                    currentReplyId === msg.id ? (
                        <div className="mb-2 flex items-center">
                            <div className={`w-10 h-6 rounded-md ${isOwn ? 'bg-white/10 border border-white/20' : 'bg-slate-50 border border-slate-100'}`} />
                        </div>
                    ) : null
                ) : (
                    <div className={`mb-2 p-2 text-sm rounded-md ${isOwn ? 'bg-orange-400/20 text-white/90 border border-orange-200' : 'bg-slate-50 border border-slate-100 text-slate-600'}`}>
                        <div className="text-xs mt-1 italic text-slate-600">{(msg.repliedTo?.content ?? '').length > 140 ? (msg.repliedTo?.content ?? '').slice(0, 140) + '...' : (msg.repliedTo?.content ?? '')}</div>
                    </div>
                )}
                {msg.revoked ? (
                    <div className="italic text-sm text-slate-400">Tin nhắn đã thu hồi</div>
                ) : (
                    // render image/gif URL inline when content looks like media or big emoji when content is emoji-only
                    (() => {
                        const content = (msg.content || '').trim();
                        const isImage = /\.(png|jpe?g|gif|webp)(\?|$)/i.test(content) || /media\.giphy\.com|giphy\.com/i.test(content);
                        const isGif = /\.(gif)(\?|$)/i.test(content) || /giphy\.com|media\.giphy\.com/i.test(content);
                        // robust emoji-only detection: try Unicode property escapes first, fallback to range-based regex
                        const isEmojiOnly = (() => {
                            if (!content) return false;
                            try {
                                // match only emoji sequences (allows variation selectors and ZWJ)
                                const re = /^((?:\p{Emoji}(?:\uFE0F|\u200D)?)+)$/u;
                                if (re.test(content)) return [...content].length <= 6;
                            } catch {
                                // fallback: common emoji ranges + variation selector + zwj
                                const fallback = /^[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{2600}-\u{27BF}\u{2700}-\u{27BF}\uFE0F\u200D]+$/u;
                                if (fallback.test(content)) return [...content].length <= 6;
                            }
                            return false;
                        })();

                        if (isEmojiOnly) {
                            return <div className="mt-1 text-5xl md:text-6xl leading-none">{content}</div>;
                        }

                        if (isImage) {
                            return <div className="mt-1">{isGif ? <img src={content} alt="gif" className="w-64 md:w-80 rounded-md" /> : <img src={content} alt="media" className="max-w-full rounded-md" />}</div>;
                        }

                        return <div className="whitespace-pre-wrap">{msg.content}</div>;
                    })()
                )}
                <div className={`text-[10px] mt-1 opacity-70 ${isOwn ? 'text-right' : 'text-left'}`}>
                    {formatTimeAgo(msg.timestamp)}
                </div>
            </div>

            {!isOwn ? (
                // actions on right for other people's messages
                <div className="ml-3">{actionColumn}</div>
            ) : null}
        </div>
    );
}
