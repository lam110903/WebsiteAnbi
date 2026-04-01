'use client';
import Image from 'next/image';
import React from 'react';
import type { ChatUser, Message } from '../types';

interface Props {
    chat: ChatUser;
    selected?: boolean;
    lastMsg?: Message | null;
    onSelect: (u: ChatUser) => void;
    collapsed?: boolean;
}

export default function ChatUserItem({ chat, selected, lastMsg, onSelect, collapsed }: Props) {
    const displayName = chat.name;
    const photo = chat.photoURL || chat.avatar;
    if (collapsed) {
        return (
            <div onClick={() => onSelect(chat)} className={`p-2 cursor-pointer transition-colors flex flex-col items-center ${selected ? 'bg-orange-100/50' : 'hover:bg-orange-50'}`} title={displayName}>
                <div className="relative">
                    <Image src={photo || '/images/nv.png'} alt={displayName || chat.id} width={40} height={40} className="w-10 h-10 rounded-full border border-orange-100" />
                    {chat.unread && chat.unread > 0 && (
                        <div className="absolute -top-1 -right-1 bg-orange-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center">{chat.unread}</div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div
            onClick={() => onSelect(chat)}
            className={`flex items-center gap-3 p-4 cursor-pointer transition-all hover:bg-orange-50 ${selected ? 'bg-orange-100/50 border-r-4 border-orange-500' : ''}`}
        >
            <div className="relative">
                <Image src={photo || '/images/nv.png'} alt={displayName || chat.id} width={48} height={48} className="w-12 h-12 rounded-full border border-orange-100" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                    <h4 className="font-semibold text-slate-800 truncate">{displayName || chat.name}</h4>
                    <span className="text-[10px] text-slate-400">{lastMsg ? new Date(lastMsg.timestamp).toLocaleString() : ''}</span>
                </div>
                <p className={`text-sm truncate text-slate-500`}>{lastMsg ? lastMsg.content : ''}</p>
            </div>
            {chat.unread && chat.unread > 0 && (
                <div className="bg-orange-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center ml-2">
                    {chat.unread}
                </div>
            )}
        </div>
    );
}
