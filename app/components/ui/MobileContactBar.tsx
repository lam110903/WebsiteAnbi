"use client";
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';

type SupportEntry = {
    label?: string;
    href?: string;
    value?: string;
    phone?: string;
    tel?: string;
    number?: string;
};

export default function MobileContactBar() {
    const pathname = usePathname();

    const [telegramHref, setTelegramHref] = useState<string>('https://t.me/Anbi');
    const [messengerHref, setMessengerHref] = useState<string>('#');
    // const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0363801821');
    const [isExpanded, setIsExpanded] = useState(false);

    const buildTelegramHref = (rawValue: unknown): string | null => {
        if (!rawValue) return null;
        let raw = String(rawValue).trim();
        if (!raw) return null;

        if (/^tg:\/\//i.test(raw)) return raw;
        if (/^https?:\/\//i.test(raw)) return raw;

        raw = raw.replace(/^@/, '');
        if (/^(t\.me|telegram\.me)\//i.test(raw)) {
            return `https://${raw}`;
        }

        const digits = raw.replace(/[^0-9]/g, '');
        if (digits) {
            let normalized = digits;
            if (normalized.startsWith('0')) {
                normalized = `84${normalized.slice(1)}`;
            }
            return `https://t.me/+${normalized}`;
        }

        return `https://t.me/${raw}`;
    };

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                let telegramRaw = data?.telegramLink || data?.socials?.telegram || data?.telegram || data?.telegramUsername;
                if (!telegramRaw && Array.isArray(data?.support)) {
                    const found = data.support.find((s: SupportEntry) => {
                        const label = String(s?.label || '').toLowerCase();
                        const href = String(s?.href || '').toLowerCase();
                        const value = String(s?.value || '').toLowerCase();
                        return label.includes('telegram') || href.includes('telegram') || href.includes('t.me') || value.includes('telegram') || value.includes('t.me');
                    }) as SupportEntry | undefined;
                    if (found) telegramRaw = found.href || found.value || found.phone || found.tel || found.number;
                }

                if (!telegramRaw) telegramRaw = 'https://t.me/Anbi';

                const href = buildTelegramHref(telegramRaw);
                if (href) {
                    setTelegramHref(href);
                }
                let zaloRaw = data?.zaloLink || data?.socials?.zalo || data?.zalo || data?.zaloNumber;
                // try admin support array for a Zalo entry
                if (!zaloRaw && Array.isArray(data?.support)) {
                    const found = data.support.find((s: SupportEntry) => {
                        const label = String(s?.label || '').toLowerCase();
                        const href = String(s?.href || '');
                        const value = String(s?.value || '');
                        return label.includes('zalo') || href.includes('zalo') || value.includes('zalo');
                    }) as SupportEntry | undefined;
                    if (found) zaloRaw = found.href || found.value || found.phone || found.tel || found;
                }

                // if (zaloRaw) {
                //     let href = String(zaloRaw);
                //     if (!/^https?:\/\//i.test(href)) {
                //         const digits = href.replace(/[^0-9+]/g, '');
                //         href = `https://zalo.me/${digits}`;
                //     }
                //     setZaloHref(href);
                // }
                const fb = data?.socials?.facebook || data?.facebook;

                if (fb) {
                    const m = fb.includes('facebook.com') ? fb.replace(/https?:\/\/(www\.)?facebook.com\//, 'https://m.me/') : `https://m.me/${String(fb).replace(/^https?:\/\//, '')}`;
                    setMessengerHref(m);
                }
            } catch {
                // ignore
            }
        })();
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        setIsExpanded(false);
    }, [pathname]);

    if (pathname !== '/') return null;

    return (
        <div className="fixed bottom-4 right-3 z-50 lg:hidden sm:right-4">
            <div className="relative flex justify-end">
                <div
                    id="mobile-support-menu"
                    className={`absolute bottom-full right-0 mb-2 grid w-70 max-w-[calc(100vw-16px)] overflow-hidden transition-all duration-300 ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'}`}
                >
                    <div className="min-h-0">
                        <div className="grid grid-cols-3 gap-2 rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
                            <a href={telegramHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center rounded-lg px-2 py-2 text-xs font-medium text-gray-700 transition hover:bg-sky-50 hover:text-sky-700" aria-label="Telegram">
                                <svg className="mb-1 h-8 w-8 text-sky-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.78 18.65c-.42 0-.35-.16-.5-.56l-1.25-4.13 9.68-5.74" /><path d="M9.78 18.65c.32 0 .46-.14.64-.31l1.75-1.69-2.18-1.31" /><path d="M10 15.34l5.28 3.89c.6.33 1.03.16 1.18-.56l2.13-10.05c.22-.9-.35-1.3-.93-1.04L5.14 12.41c-.85.33-.84.81-.15 1.02l3.24 1.01 7.49-4.73c.35-.21.67-.1.4.14" /></svg>
                                <span>Telegram</span>
                            </a>

                            <a href={messengerHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center rounded-lg px-2 py-2 text-xs font-medium text-gray-700 transition hover:bg-blue-50 hover:text-blue-700" aria-label="Messenger">
                                <Image src="/mess.png" alt="Messenger" width={34} height={34} className="mb-1" />
                                <span>Messenger</span>
                            </a>

                            {/* <a href={zaloHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center rounded-lg px-2 py-2 text-xs font-medium text-gray-700 transition hover:bg-sky-50 hover:text-sky-700" aria-label="Zalo">
                                <Image src="/Zalo_Gif.gif" alt="Zalo Contact" width={40} height={40} unoptimized className="relative z-10 mb-1 object-contain" />
                                <span>Zalo</span>
                            </a> */}
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    aria-expanded={isExpanded}
                    aria-controls="mobile-support-menu"
                    className="inline-flex items-center gap-2.5 rounded-full border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-700 shadow-lg transition hover:bg-orange-100"
                >
                    <MessageCircle className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                    <span>Hỗ trợ</span>
                    <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className={`h-4.5 w-4.5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
                        aria-hidden="true"
                    >
                        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.12l3.71-3.9a.75.75 0 111.08 1.04l-4.25 4.46a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
