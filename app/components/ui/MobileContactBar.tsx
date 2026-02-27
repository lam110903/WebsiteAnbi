"use client";
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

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

    const [phoneHref, setPhoneHref] = useState<string>('tel:0123456789');
    const [messengerHref, setMessengerHref] = useState<string>('#');
    const [zaloHref, setZaloHref] = useState<string>('https://zalo.me/0123456789');

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                let phone = data?.phone || data?.tel || data?.contactPhone;
                // fallback to admin-managed support/hotline array (take first entry)
                if (!phone) {
                    const support = data?.support || data?.hotline || data?.supportHotline;
                    if (Array.isArray(support) && support.length > 0) {
                        const first = support[0];
                        const candidate = first?.href || first?.value || first?.phone || first?.tel || first?.number;
                        if (candidate) phone = candidate;
                    }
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

                if (zaloRaw) {
                    let href = String(zaloRaw);
                    if (!/^https?:\/\//i.test(href)) {
                        const digits = href.replace(/[^0-9+]/g, '');
                        href = `https://zalo.me/${digits}`;
                    }
                    setZaloHref(href);
                }
                const fb = data?.socials?.facebook || data?.facebook;

                if (phone) {
                    const raw = String(phone);
                    if (/^tel:/i.test(raw)) setPhoneHref(raw);
                    else setPhoneHref(`tel:${raw.replace(/[^0-9+]/g, '')}`);
                }
                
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

    if (pathname !== '/') return null;

    return (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] safe-bottom rounded-none overflow-hidden">
            <div className="max-w-4xl mx-auto flex items-center justify-around gap-2 p-3">
                <a href={phoneHref} className="flex flex-col items-center text-sm text-gray-700 hover:text-green-600" aria-label="Phone">
                    <svg className="w-6 h-6 mb-1 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg>
                    <span className="text-xs font-medium">Phone</span>
                </a>

                <a href={messengerHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center text-sm text-gray-700 hover:text-blue-600" aria-label="Messenger">
                    <Image src="/mess.png" alt="Messenger" width={40} height={40} className="mb-1" />
                    <span className="text-xs font-medium">Messenger</span>
                </a>

                <a href={zaloHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center text-sm text-gray-700 hover:text-blue-600" aria-label="Zalo">
                    <Image src="/zalo1.png" alt="Zalo Contact" width={28} height={28} className="relative z-10" />
                    <span className="text-xs font-medium">Zalo</span>
                </a>
            </div>
        </div>
    );
}

