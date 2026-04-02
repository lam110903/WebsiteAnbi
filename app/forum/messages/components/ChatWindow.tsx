'use client';
import React, { useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ChevronLeft } from 'lucide-react';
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
    onSend: (e?: React.FormEvent) => Promise<void>;
    replyTo?: Message | null;
    onSetReplyTo: (m: Message | null) => void;
    onRevoke?: (msgId?: string) => void;
    onOpenSidebar?: () => void;
    onClose?: () => void;
    messagesEndRef?: RefObject<HTMLDivElement | null>;
}

export default function ChatWindow({ selectedUser, messages, loadingMessages, input, sending, currentUserId, onChangeInput, onSend, replyTo, onSetReplyTo, onRevoke, onOpenSidebar, onClose, messagesEndRef }: Props) {
    const inputRef = useRef<HTMLTextAreaElement | null>(null);
    const messagesRef = useRef<HTMLDivElement | null>(null);
    const router = useRouter();
    const handleReply = (msg: Message) => {
        // set reply target and focus input
        console.debug('ChatWindow: handleReply', msg);
        onSetReplyTo(msg);
        setTimeout(() => inputRef.current?.focus(), 50);
    };

    useEffect(() => {
        const el = messagesRef.current;
        if (!el) return;

        let startY = 0;

        const onTouchStart = (e: TouchEvent) => {
            if (e.touches && e.touches.length === 1) startY = e.touches[0].clientY;
            console.debug('chat touchstart', { startY });
        };

        const onTouchMove = (e: TouchEvent) => {
            if (!e.touches || e.touches.length !== 1) return;
            const currentY = e.touches[0].clientY;
            const deltaY = startY - currentY; // >0 user swiping up

            const atTop = el.scrollTop <= 0;
            const atBottom = Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight;

            console.debug('chat touchmove', { deltaY, atTop, atBottom, scrollTop: el.scrollTop, clientH: el.clientHeight, scrollH: el.scrollHeight });

            if ((atTop && deltaY < 0) || (atBottom && deltaY > 0)) {
                e.preventDefault();
                e.stopPropagation();
                console.debug('chat prevented chain scroll');
            }
        };

        // Attach in capture phase so we intercept before other handlers
        el.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
        el.addEventListener('touchmove', onTouchMove as EventListener, { passive: false, capture: true });

        return () => {
            el.removeEventListener('touchstart', onTouchStart as EventListener);
            el.removeEventListener('touchmove', onTouchMove as EventListener);
        };
    }, [messagesRef]);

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
    return (
        <main className="flex-1 flex flex-col bg-slate-50/30">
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
                    className="flex-1 min-h-0 overflow-auto p-4 space-y-4 pb-28"
                    style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y', overscrollBehaviorY: 'contain' }}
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

                {/* touch handling: prevent page scroll when scrolling inside messages pane */}
                {/**
                 * We attach non-passive touch listeners so we can call preventDefault
                 * when the inner container is at the top/bottom and user tries to scroll
                 * further — this prevents scroll chaining to the body on mobile.
                 */}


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
                                className="bg-orange-500 text-white p-2 rounded-lg hover:bg-orange-600 transition disabled:opacity-50"
                                disabled={sending || !input.trim()}
                                aria-label="Gửi tin nhắn"
                            >
                                <Send size={18} className="text-white" />
                            </button>
                            <div className="text-xs text-slate-400">Enter gửi</div>
                        </div>
                    </div>
                </form>
            </div>
        </main>
    );
}
