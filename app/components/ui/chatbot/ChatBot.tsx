'use client';
import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';

function ChatBot() {
    const [isOpen, setIsOpen] = useState(false);
    // Controlled by admin via site settings API (e.g. /api/site-settings)
    // If the setting disables the chatbot, `isVisible` will be false and
    // the entire widget (icon + chat) will not render.
    const [isVisible, setIsVisible] = useState(true);
    const [messages, setMessages] = useState([
        { from: 'bot', text: 'Xin chào! 👋 Anbi có thể giúp gì cho bạn hôm nay?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const chatRef = useRef<HTMLDivElement>(null);

    const toggleChat = () => {
        setIsOpen(!isOpen);
        setTimeout(() => {
            if (isOpen === false && inputRef.current) inputRef.current.focus();
        }, 300);
    };

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                // support multiple possible key names used in different setups
                const enabled = typeof data.chatbotEnabled !== 'undefined'
                    ? data.chatbotEnabled
                    : (typeof data.showChatBot !== 'undefined' ? data.showChatBot : true);
                setIsVisible(Boolean(enabled));
            } catch (err) {
                // keep default (visible) on error
            }
        })();
        return () => { mounted = false; };
    }, []);

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => setInput(e.target.value);

    const handleSend = async () => {
        if (!input.trim()) return;
        const userMsg = input.trim();
        setMessages((msgs) => [...msgs, { from: 'user', text: userMsg }]);
        setInput('');
        setLoading(true);
        try {
            const res = await fetch('/api/chatbot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg })
            });
            const data = await res.json();
            setMessages((msgs) => [...msgs, { from: 'bot', text: data.reply }]);
        } catch (err) {
            setMessages((msgs) => [...msgs, { from: 'bot', text: 'Xin lỗi, có lỗi xảy ra.' }]);
        }
        setLoading(false);
        setTimeout(() => {
            if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }, 100);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSend();
    };

    // If admin disabled the chatbot, render nothing
    if (!isVisible) return null;

    return (
        <div className="fixed bottom-15 right-5 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-4 w-80 h-[450px] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden transition-all duration-300 ease-in-out">
                    {/* Header */}
                    <div className="bg-orange-600 p-4 text-white font-medium flex justify-between items-center shadow-sm">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <div className="flex flex-col leading-tight">
                                <span className="font-semibold">Anbi Bot</span>
                                <span className="text-xs text-blue-100">Chat với chúng tôi</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={toggleChat}
                            aria-label="Đóng hộp chat"
                            className="hover:bg-blue-500 p-1 rounded-full transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m18 6-12 12" /><path d="m6 6 12 12" /></svg>
                        </button>
                    </div>
                    {/* Nội dung tin nhắn */}
                    <div ref={chatRef} className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col gap-3">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={
                                    msg.from === 'user'
                                        ? 'self-end max-w-[80%] bg-blue-100 p-3 rounded-2xl rounded-tr-none shadow-sm text-sm text-gray-800 border border-blue-200'
                                        : 'self-start max-w-[80%] bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-sm text-gray-700 border border-gray-100'
                                }
                            >
                                {msg.text}
                            </div>
                        ))}
                        {loading && (
                            <div className="self-start max-w-[80%] bg-white p-3 rounded-2xl rounded-tl-none shadow-sm text-sm text-gray-400 border border-gray-100 animate-pulse">
                                Đang trả lời...
                            </div>
                        )}
                    </div>
                    {/* Ô nhập liệu */}
                    <div className="p-4 bg-white border-t">
                        <div className="flex gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Viết tin nhắn..."
                                className="flex-1 bg-gray-100 border-none rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                value={input}
                                onChange={handleInput}
                                onKeyDown={handleKeyDown}
                                disabled={loading}
                            />
                            <button
                                type="button"
                                aria-label="Gửi tin nhắn"
                                className="text-blue-600 hover:text-blue-700 p-1 disabled:opacity-50"
                                onClick={handleSend}
                                disabled={loading || !input.trim()}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Nút Icon Chat */}
            <button
                type="button"
                onClick={toggleChat}
                aria-label={isOpen ? 'Đóng chat bot' : 'Mở chat bot'}
                className={`${isOpen
                    ? 'bg-white shadow-lg'
                    : 'bg-transparent'
                    } p-0 rounded-full transition-all duration-300 hover:scale-110 active:scale-90 group relative`}
            >
                {isOpen ? (
                    <div className="p-4 bg-white rounded-full shadow-2xl border border-gray-100 text-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m18 6-12 12" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </div>
                ) : (
                    <div className="relative w-20 h-20 flex items-center justify-center">
                        <span className="absolute inset-2 rounded-full bg-orange-100 opacity-0 group-hover:opacity-50 group-hover:animate-ping"></span>
                        <Image
                            src="/images/chatbot2.png"
                            alt="Chatbot"
                            width={100}
                            height={100}
                            className="object-contain drop-shadow-[0_5px_15px_rgba(0,0,0,0.2)] transition-all duration-500 transform group-hover:rotate-6"
                            priority
                        />
                        <span className="absolute top-2 right-2 w-4 h-4 bg-green-500 border-2 border-white rounded-full shadow-sm"></span>
                    </div>
                )}
            </button>
        </div>
    );
}

export default ChatBot;