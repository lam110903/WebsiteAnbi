'use client';

import React from 'react';
import Image from 'next/image';

const messengerHref = 'https://m.me/108522968993821';

export default function MessengerWidget() {
    return (
        <div className="group fixed bottom-24 right-6 z-9999 flex flex-col items-end gap-4 md:bottom-28">
            <span className="hidden md:block rounded-lg border border-blue-100 bg-white px-3 py-1 text-sm font-semibold text-blue-600 opacity-0 shadow-md transition-opacity duration-300 group-hover:opacity-100">
                Chat Messenger
            </span>

            <a
                href={messengerHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở chat Messenger"
                className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0084ff] shadow-[0_8px_30px_rgb(0,132,255,0.4)] transition-all duration-300 hover:scale-110 active:scale-95 md:h-16 md:w-16"
            >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0084ff] opacity-75" />
                <span className="absolute inset-0 rounded-full border-2 border-white/20 transition-transform duration-500 group-hover:scale-110" />
                <Image
                    src="/mess.png"
                    alt="Messenger"
                    width={40}
                    height={40}
                    className="relative z-10 h-8 w-8 object-contain md:h-10 md:w-10"
                />
            </a>
        </div>
    );
}