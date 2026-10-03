'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Reply, Trash2 } from 'lucide-react';
import type { Message } from '../types';
import { formatTimeAgo } from '../utils';

interface Props {
    msg: Message;
    isOwn: boolean;
    onReply?: (msg: Message) => void;
    onRevoke?: (msgId: string | undefined) => void;
    currentReplyId?: string | null;
}

type Kind = 'text' | 'emoji' | 'image';

const URL_SPLIT = /(https?:\/\/[^\s]+)/g;
const IS_URL = /^https?:\/\/\S+$/i;
const IS_MEDIA = /\.(png|jpe?g|gif|webp)(\?|$)/i;
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\p{Emoji_Modifier}|\s)+$/u;

function detectKind(raw: string): Kind {
    const c = raw.trim();
    if (!c) return 'text';
    if (IS_URL.test(c) && (IS_MEDIA.test(c) || /giphy\.com/i.test(c))) return 'image';
    if (EMOJI_ONLY.test(c)) {
        const count = c.match(/\p{Extended_Pictographic}/gu)?.length ?? 0;
        if (count > 0 && count <= 5) return 'emoji';
    }
    return 'text';
}

function renderText(text: string, isOwn: boolean) {
    return text.split(URL_SPLIT).map((part, i) =>
        /^https?:\/\//i.test(part) ? (
            <a
                key={i}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                className={`underline underline-offset-2 ${isOwn ? 'text-white decoration-white/60' : 'text-orange-600 decoration-orange-300'}`}
            >
                {part}
            </a>
        ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
        )
    );
}

export default function MessageItem({ msg, isOwn, onReply, onRevoke, currentReplyId }: Props) {
    const rowRef = useRef<HTMLDivElement | null>(null);
    const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [actionsOpen, setActionsOpen] = useState(false); // dùng cho màn hình cảm ứng
    const [confirming, setConfirming] = useState(false);
    const [imgFailed, setImgFailed] = useState(false);

    const content = (msg.content || '').trim();
    const kind = useMemo(() => detectKind(msg.content || ''), [msg.content]);
    const revoked = !!msg.revoked;
    const isReplyTarget = currentReplyId != null && currentReplyId === msg.id;
    const quote = msg.repliedTo?.content?.trim();

    // Chạm ra ngoài thì ẩn nút thao tác
    useEffect(() => {
        if (!actionsOpen) return;
        const onDoc = (e: MouseEvent | TouchEvent) => {
            if (rowRef.current && !rowRef.current.contains(e.target as Node)) {
                setActionsOpen(false);
                setConfirming(false);
            }
        };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('touchstart', onDoc);
        return () => {
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('touchstart', onDoc);
        };
    }, [actionsOpen]);

    useEffect(() => () => {
        if (confirmTimer.current) clearTimeout(confirmTimer.current);
    }, []);

    const handleRevoke = () => {
        if (!confirming) {
            setConfirming(true);
            confirmTimer.current = setTimeout(() => setConfirming(false), 3000);
            return;
        }
        if (confirmTimer.current) clearTimeout(confirmTimer.current);
        setConfirming(false);
        setActionsOpen(false);
        onRevoke?.(msg.id);
    };

    const time = formatTimeAgo(msg.timestamp);

    const actions = !revoked ? (
        <div
            className={`flex shrink-0 items-center gap-0.5 self-center transition-opacity duration-150 ${actionsOpen || confirming
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100'
                }`}
        >
            <button
                type="button"
                onClick={() => {
                    onReply?.(msg);
                    setActionsOpen(false);
                }}
                aria-label="Trả lời tin nhắn"
                title="Trả lời"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-orange-600 active:bg-slate-200 sm:h-8 sm:w-8"
            >
                <Reply size={16} />
            </button>
            {isOwn && (
                <button
                    type="button"
                    onClick={handleRevoke}
                    aria-label={confirming ? 'Bấm lần nữa để thu hồi' : 'Thu hồi tin nhắn'}
                    title="Thu hồi"
                    className={`flex h-9 items-center justify-center gap-1 rounded-full transition sm:h-8 ${confirming
                            ? 'bg-red-50 px-2.5 text-xs font-semibold text-red-600'
                            : 'w-9 text-red-300 hover:bg-red-50 hover:text-red-500 active:bg-red-100 sm:w-8'
                        }`}
                >
                    <Trash2 size={16} />
                    {confirming && <span>Thu hồi?</span>}
                </button>
            )}
        </div>
    ) : null;

    // Khối trích dẫn tin nhắn được trả lời
    const quoteBlock = quote ? (
        <div
            className={`line-clamp-2 break-words rounded-lg border-l-[3px] px-2.5 py-1.5 text-xs ${kind === 'text' || kind === 'image'
                    ? isOwn
                        ? 'border-white/70 bg-black/10 text-white/90'
                        : 'border-orange-400 bg-slate-100 text-slate-600'
                    : 'mb-1 border-orange-400 bg-white text-slate-600 shadow-sm'
                } ${kind === 'image' ? 'm-1 mb-1.5' : kind === 'text' ? 'mb-1.5' : ''}`}
        >
            {quote}
        </div>
    ) : null;

    let bubbleClass: string;
    if (revoked) {
        bubbleClass = 'rounded-2xl border border-dashed border-slate-300 px-3.5 py-2 italic text-slate-400';
    } else if (kind === 'emoji') {
        bubbleClass = '';
    } else if (kind === 'image') {
        bubbleClass = `overflow-hidden rounded-2xl p-1 shadow-sm ${isOwn ? 'rounded-br-md bg-orange-500' : 'rounded-bl-md border border-slate-200 bg-white'
            }`;
    } else {
        bubbleClass = `rounded-2xl px-3.5 py-2 shadow-sm ${isOwn
                ? 'rounded-br-md bg-linear-to-br from-orange-500 to-orange-600 text-white'
                : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
            }`;
    }

    const timeOutside = kind === 'emoji' || kind === 'image';

    return (
        <div ref={rowRef} className={`group flex items-end gap-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            {isOwn && actions}

            <div className={`flex min-w-0 max-w-[82%] flex-col sm:max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
                <div
                    onClick={() => !revoked && setActionsOpen(v => !v)}
                    className={`relative min-w-0 max-w-full text-[15px] leading-relaxed transition-shadow ${bubbleClass} ${isReplyTarget ? 'ring-2 ring-orange-300 ring-offset-2' : ''
                        }`}
                >
                    {revoked ? (
                        <>
                            <div className="text-sm">Tin nhắn đã thu hồi</div>
                            <div className="mt-0.5 text-[11px] not-italic text-slate-400">{time}</div>
                        </>
                    ) : (
                        <>
                            {quoteBlock}

                            {kind === 'emoji' && (
                                <div className="text-5xl leading-none md:text-6xl" role="img" aria-label={content}>
                                    {content}
                                </div>
                            )}

                            {kind === 'image' &&
                                (imgFailed ? (
                                    <a
                                        href={content}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`block break-all px-2.5 py-2 text-sm underline ${isOwn ? 'text-white' : 'text-orange-600'}`}
                                    >
                                        Không tải được ảnh. Mở liên kết
                                    </a>
                                ) : (
                                    <a href={content} target="_blank" rel="noopener noreferrer" className="block">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={content}
                                            alt="Ảnh đính kèm"
                                            loading="lazy"
                                            onError={() => setImgFailed(true)}
                                            className="max-h-80 w-full min-w-32 rounded-xl object-cover sm:w-72"
                                        />
                                    </a>
                                ))}

                            {kind === 'text' && (
                                <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{renderText(msg.content || '', isOwn)}</div>
                            )}

                            {!timeOutside && (
                                <div className={`mt-1 text-[11px] leading-none ${isOwn ? 'text-right text-white/75' : 'text-left text-slate-400'}`}>
                                    {time}
                                </div>
                            )}
                        </>
                    )}
                </div>

                {timeOutside && !revoked && <div className="mt-1 px-1 text-[11px] leading-none text-slate-400">{time}</div>}
            </div>

            {!isOwn && actions}
        </div>
    );
}