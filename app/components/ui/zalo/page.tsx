'use client';
import React, { useEffect, useState } from 'react';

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
                    className="relative flex items-center justify-center w-14 h-14 bg-[#0068ff] rounded-full shadow-lg transition-transform duration-300"
                >
                    <img
                        src="/zalo.png"
                        alt="Zalo Contact"
                        className="relative w-8 h-8 z-10"
                    />
                </a>
            </div>
        </div>
    );
}