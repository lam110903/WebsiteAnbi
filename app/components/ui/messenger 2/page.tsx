'use client';
import Image from 'next/image';
import React, { useEffect, useState } from 'react';
import { useSharedApiData } from '@/app/hooks/useSharedApiData';

export default function Messenger2() {
    const [messengerHref, setMessengerHref] = useState<string>('https://m.me/108522968993821');
    const { data } = useSharedApiData<Record<string, unknown>>('/api/site-settings');

    useEffect(() => {
        const socials = data?.socials && typeof data.socials === 'object'
            ? data.socials as Record<string, unknown>
            : {};
        const facebook = socials.facebook || data?.facebook;
        if (typeof facebook !== 'string') return;
        const href = facebook.includes('m.me')
            ? facebook
            : facebook.replace(/^https?:\/\/(www\.)?facebook\.com\//, 'https://m.me/');
        setMessengerHref(href);
    }, [data]);

    return (
        <div>
            <div className="group fixed bottom-20 right-4 z-[9999] flex flex-col items-end gap-4 md:bottom-12 md:right-6">
                <span className="hidden rounded-lg border border-blue-100 bg-white px-3 py-1 text-sm font-semibold text-blue-600 opacity-0 shadow-md transition-opacity duration-300 md:block md:group-hover:opacity-100">
                    Chat Messenger 2
                </span>
                <a
                    href={messengerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Mở chat Messenger 2"
                    className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0084ff] shadow-[0_8px_30px_rgb(0,132,255,0.4)] transition-all duration-300 hover:scale-110 active:scale-95 md:h-16 md:w-16"
                >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0084ff] opacity-75" />
                    <Image
                        src="/mess.png"
                        alt="Messenger 2"
                        width={40}
                        height={40}
                        className="relative z-10 h-8 w-8 object-contain md:h-10 md:w-10"
                    />
                </a>
            </div>
        </div>
    );
}