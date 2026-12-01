'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const css = `
@keyframes ld-spin{to{transform:rotate(360deg)}}
@keyframes ld-spin-rev{to{transform:rotate(-360deg)}}
@keyframes ld-pulse{0%,100%{transform:scale(.8);opacity:.7}50%{transform:scale(1.15);opacity:1}}
@keyframes ld-dots{0%{content:""}25%{content:"."}50%{content:".."}75%,100%{content:"..."}}
.ld-outer{animation:ld-spin 2.4s linear infinite;transform-origin:center}
.ld-inner{animation:ld-spin-rev 1.6s linear infinite;transform-origin:center}
.ld-core{animation:ld-pulse 1.6s ease-in-out infinite;transform-origin:center}
.ld-dots::after{content:"";animation:ld-dots 1.4s steps(1) infinite}
.ld-text{text-shadow:0 0 6px #fff,0 0 12px #fff,0 0 2px #fff}
@media (prefers-reduced-motion:reduce){
  .ld-outer,.ld-inner,.ld-core,.ld-dots::after{animation:none}
}
`;

export default function ProductDetailNavigationLoader() {
    const [isLoading, setIsLoading] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (!(event.target instanceof Element)) return;

            const anchor = event.target.closest('a[href]');
            if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank' || anchor.hasAttribute('download')) return;

            const destination = new URL(anchor.href, window.location.href);
            if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;

            const prefix = '/product/san-pham-so/';
            if (!destination.pathname.startsWith(prefix)) return;

            const segments = destination.pathname.slice(prefix.length).split('/').filter(Boolean);
            if (segments.length !== 1 || segments[0] === 'category' || segments[0] === 'checkout') return;

            setIsLoading(true);
        };

        document.addEventListener('click', handleClick, true);
        return () => {
            document.removeEventListener('click', handleClick, true);
        };
    }, []);

    useEffect(() => {
        const prefix = '/product/san-pham-so/';
        const currentPathname = pathname ?? '';
        const segments = currentPathname.startsWith(prefix)
            ? currentPathname.slice(prefix.length).split('/').filter(Boolean)
            : [];
        const isProductDetail = segments.length === 1 && segments[0] !== 'category' && segments[0] !== 'checkout';

        if (!isProductDetail) setIsLoading(false);
    }, [pathname]);

    useEffect(() => {
        const handleDetailReady = () => setIsLoading(false);
        window.addEventListener('product-detail-ready', handleDetailReady);
        return () => window.removeEventListener('product-detail-ready', handleDetailReady);
    }, []);

    if (!isLoading) return null;

    return (
        <div
            className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-transparent"
            role="status"
            aria-live="polite"
            aria-busy="true"
        >
            <style>{css}</style>

            <svg
                viewBox="0 0 100 100"
                className="h-20 w-20 drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                fill="none"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id="ld-g" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#fb923c" />
                        <stop offset="1" stopColor="#dc2626" />
                    </linearGradient>
                </defs>

                <circle cx="50" cy="50" r="42" stroke="#fdba74" strokeOpacity=".45" strokeWidth="3" />
                <circle cx="50" cy="50" r="28" stroke="#fdba74" strokeOpacity=".45" strokeWidth="3" />

                <g className="ld-outer">
                    <circle
                        cx="50"
                        cy="50"
                        r="42"
                        stroke="url(#ld-g)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="70 194"
                    />
                    <circle cx="50" cy="8" r="4" fill="#ea580c" />
                </g>

                <g className="ld-inner">
                    <circle
                        cx="50"
                        cy="50"
                        r="28"
                        stroke="#f97316"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="40 136"
                    />
                </g>

                <circle className="ld-core" cx="50" cy="50" r="8" fill="url(#ld-g)" />
            </svg>

            <p className="ld-text text-sm font-semibold text-gray-800">
                Đang tải...<span className="ld-dots" />
            </p>
        </div>
    );
}
