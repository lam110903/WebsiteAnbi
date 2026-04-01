'use client';
import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Menu } from 'lucide-react';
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
    messagesEndRef?: RefObject<HTMLDivElement | null>;
}

export default function ChatWindow({ selectedUser, messages, loadingMessages, input, sending, currentUserId, onChangeInput, onSend, replyTo, onSetReplyTo, onRevoke, onOpenSidebar, messagesEndRef }: Props) {
    const inputRef = useRef<HTMLTextAreaElement | null>(null);
    const router = useRouter();
    const handleReply = (msg: Message) => {
        // set reply target and focus input
        console.debug('ChatWindow: handleReply', msg);
        onSetReplyTo(msg);
        setTimeout(() => inputRef.current?.focus(), 50);
    };
    return (
        <main className="flex-1 flex flex-col bg-slate-50/30">
            <div className="flex flex-col h-full min-h-0">
                <div className="p-4 border-b bg-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onOpenSidebar && onOpenSidebar()}
                            className="-ml-2 mr-1 p-1 rounded-md md:hidden text-slate-600 hover:bg-slate-100"
                            aria-label="Mở danh sách chat"
                        >
                            <Menu size={18} />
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
                    className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
                    style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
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
