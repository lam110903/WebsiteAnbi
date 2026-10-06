'use client';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';

export default function ZaloPage() {
    const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0123456789');

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                const zalo = data?.zaloLink || data?.socials?.zalo || data?.zalo || data?.zaloNumber;
                if (zalo) {
                    const href = /^https?:\/\//.test(zalo) ? zalo : `https://zalo.me/${String(zalo).replace(/[^0-9+]/g, '')}`;
                    setZaloHref(href);
                }
            } catch (err) {
                console.error('Load site settings for Zalo failed', err);
            }
        })();
        return () => { mounted = false; };
    }, []);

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
                        src="/Zalo_Gif.gif"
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