'use client';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useSharedApiData } from '@/app/hooks/useSharedApiData';

export default function ZaloPage() {
    const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0123456789');
    const { data } = useSharedApiData<Record<string, unknown>>('/api/site-settings');

    useEffect(() => {
        const socials = data?.socials && typeof data.socials === 'object'
            ? data.socials as Record<string, unknown>
            : {};
        const zalo = data?.zaloLink || socials.zalo || data?.zalo || data?.zaloNumber;
        if (typeof zalo !== 'string') return;
        const href = /^https?:\/\//.test(zalo) ? zalo : `https://zalo.me/${zalo.replace(/[^0-9+]/g, '')}`;
        setZaloHref(href);
    }, [data]);

    return (
        <div>
            <div className="hidden lg:block fixed bottom-6 right-6 z-50">
                <a
                    href={zaloHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Liên hệ Zalo"
                    className="relative flex h-16 w-16 items-center justify-center transition-transform duration-300 hover:scale-110"
                >
                    <Image
                        src="/Zalo_Gif.webp"
                        alt="Zalo Contact"
                        width={64}
                        height={64}
                        unoptimized
                        className="h-16 w-16 object-contain"
                    />
                </a>
            </div>
        </div>
    );
}