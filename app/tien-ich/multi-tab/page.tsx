'use client';
import { useState } from 'react';
import React from 'react';
import { useRouter } from 'next/navigation';
import { convertVideoUrl } from '@/lib/youtubeHelper';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';

type TabBrowser = {
    id: number;
    name: string;
    url: string;
    draftUrl: string;
};

const createTabBrowser = (id: number): TabBrowser => ({
    id,
    name: '',
    url: '',
    draftUrl: '',
});

const normalizeUrl = (value: string) => {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
        return '';
    }

    if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmedValue)) {
        return trimmedValue;
    }

    return `https://${trimmedValue}`;
};


const isGoogleUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        return /(^|\.)google\./i.test(parsed.hostname);
    } catch {
        return false;
    }
};

const isFacebookUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        return /(^|\.)facebook\.com$/i.test(parsed.hostname);
    } catch {
        return false;
    }
};

const isTikTokUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        return /(^|\.)tiktok\.com$/i.test(parsed.hostname);
    } catch {
        return false;
    }
};

const isYouTubeUrl = (value: string) => {
    try {
        const parsed = new URL(value);
        return /(^|\.)youtube\.com$/i.test(parsed.hostname) || /(^|\.)youtu\.be$/i.test(parsed.hostname);
    } catch {
        return false;
    }
};

const extractYouTubeVideoId = (value: string) => {
    try {
        const parsed = new URL(value);
        const searchId = parsed.searchParams.get('v');
        if (searchId && /^[a-zA-Z0-9_-]{11}$/.test(searchId)) {
            return searchId;
        }

        const pathMatch = parsed.pathname.match(/\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
        if (pathMatch?.[1]) {
            return pathMatch[1];
        }

        if (/youtu\.be$/i.test(parsed.hostname)) {
            const shortMatch = parsed.pathname.match(/^\/([a-zA-Z0-9_-]{11})/);
            if (shortMatch?.[1]) {
                return shortMatch[1];
            }
        }

        return '';
    } catch {
        const fallback = value.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/);
        return fallback?.[1] ?? '';
    }
};

const parseYouTubeStartSeconds = (value: string) => {
    try {
        const parsed = new URL(value);
        const raw = parsed.searchParams.get('t') || parsed.searchParams.get('start') || '';
        if (!raw) {
            return 0;
        }
        <HeaderMMO />

        if (/^\d+$/.test(raw)) {
            return Number(raw);
        }

        const durationMatch = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
        if (!durationMatch) {
            return 0;
        }

        const hours = Number(durationMatch[1] || 0);
        const minutes = Number(durationMatch[2] || 0);
        const seconds = Number(durationMatch[3] || 0);
        return hours * 3600 + minutes * 60 + seconds;
    } catch {
        return 0;
    }
};

const buildYouTubeEmbedSrc = (url: string) => {
    const embedUrl = convertVideoUrl(url);
    const videoId = extractYouTubeVideoId(url) || extractYouTubeVideoId(embedUrl);
    const startSeconds = parseYouTubeStartSeconds(url);

    if (videoId) {
        const directEmbed = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
        directEmbed.searchParams.set('rel', '0');
        directEmbed.searchParams.set('modestbranding', '1');
        directEmbed.searchParams.set('playsinline', '1');
        directEmbed.searchParams.set('iv_load_policy', '3');
        directEmbed.searchParams.set('enablejsapi', '1');
        if (typeof window !== 'undefined' && window.location.origin) {
            directEmbed.searchParams.set('origin', window.location.origin);
            directEmbed.searchParams.set('widget_referrer', window.location.origin);
        }
        if (startSeconds > 0) {
            directEmbed.searchParams.set('start', String(startSeconds));
        }

        return directEmbed.toString();
    }

    if (!embedUrl.includes('/embed/')) {
        return embedUrl;
    }

    try {
        const parsed = new URL(embedUrl);
        parsed.searchParams.set('rel', '0');
        parsed.searchParams.set('modestbranding', '1');
        parsed.searchParams.set('playsinline', '1');
        parsed.searchParams.set('iv_load_policy', '3');
        parsed.searchParams.set('enablejsapi', '1');
        if (typeof window !== 'undefined' && window.location.origin) {
            parsed.searchParams.set('origin', window.location.origin);
            parsed.searchParams.set('widget_referrer', window.location.origin);
        }

        return parsed.toString();
    } catch {
        return embedUrl;
    }
};

const getTabLabel = (tab: TabBrowser) => tab.name || `Tab ${tab.id}`;

function YouTubeEmbed({ url, tabUrl, heightClass, tabId }: { url: string; tabUrl: string; heightClass: string; tabId: number }) {
    const [hasError, setHasError] = React.useState(false);
    const loadedRef = React.useRef(false);

    React.useEffect(() => {
        setHasError(false);
        loadedRef.current = false;
        const timer = setTimeout(() => {
            if (!loadedRef.current) {
                setHasError(true);
            }
        }, 7000);

        return () => clearTimeout(timer);
    }, [url]);

    return (
        <div className="relative h-full w-full">
            {!hasError && (
                <iframe
                    key={url}
                    title={`YouTube tab ${tabId}`}
                    src={url}
                    className={`${heightClass} w-full bg-black`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    loading="lazy"
                    onLoad={() => {
                        loadedRef.current = true;
                        setHasError(false);
                    }}
                    onError={() => setHasError(true)}
                />
            )}
            {hasError && (
                <div className={`absolute inset-0 flex flex-col items-center justify-center bg-black text-center text-white ${heightClass}`}>
                    <p className="text-lg font-semibold mb-2">Video này không cho phép nhúng</p>
                    <p className="text-sm mb-4">Bạn hãy mở trực tiếp trên YouTube để xem video này.</p>
                    <a
                        href={tabUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block rounded bg-red-600 px-4 py-2 text-white font-semibold hover:bg-red-700 transition"
                    >
                        Xem trên YouTube
                    </a>
                </div>
            )}
        </div>
    );
}

const renderTabView = (tab: TabBrowser, heightClass: string) => {
    const normalizedUrl = normalizeUrl(tab.draftUrl || tab.url);

    if (!normalizedUrl) {
        return (
            <div className={`${heightClass} flex flex-col items-center justify-center bg-slate-50 px-6 text-center text-slate-600`}>
                <p className="text-sm font-medium text-slate-700">Chưa có link để hiển thị</p>
                <p className="mt-1 text-sm">Dán một link bất kỳ vào tab này rồi bấm hiển thị.</p>
            </div>
        );
    }

    // YouTube
    if (isYouTubeUrl(normalizedUrl)) {
        const embedUrl = buildYouTubeEmbedSrc(normalizedUrl);
        if (embedUrl.includes('/embed/')) {
            return <YouTubeEmbed url={embedUrl} tabUrl={normalizedUrl} heightClass={heightClass} tabId={tab.id} />;
        }
        // Nếu không phải dạng embed, nhúng trực tiếp
        return (
            <iframe
                title={`YouTube tab ${tab.id}`}
                src={normalizedUrl}
                className={`${heightClass} w-full bg-white`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="no-referrer"
                loading="lazy"
            />
        );
    }

    // Google, Facebook, TikTok: thử nhúng trực tiếp
    if (isGoogleUrl(normalizedUrl) || isFacebookUrl(normalizedUrl) || isTikTokUrl(normalizedUrl)) {
        return (
            <iframe
                title={`Tab ${tab.id}`}
                src={normalizedUrl}
                className={`${heightClass} w-full bg-white`}
                sandbox="allow-forms allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
                loading="lazy"
            />
        );
    }

    // Các link khác: dùng proxy
    return (
        <iframe
            title={`Browser tab ${tab.id}`}
            src={`/api/tab-proxy?url=${encodeURIComponent(normalizedUrl)}`}
            className={`${heightClass} w-full bg-white`}
            sandbox="allow-forms allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            loading="lazy"
        />
    );
};

function MultiTab() {
    const router = useRouter();
    const [tabCount, setTabCount] = useState(2);
    const [tabBrowsers, setTabBrowsers] = useState<TabBrowser[]>(() =>
        Array.from({ length: 2 }, (_, index) => createTabBrowser(index + 1))
    );

    const tabs = tabBrowsers.slice(0, tabCount);
    const tabGridClass =
        tabCount <= 2
            ? 'grid gap-4 lg:grid-cols-2'
            : tabCount <= 4
                ? 'grid gap-4 lg:grid-cols-2 xl:grid-cols-2'
                : 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';
    const browserFrameHeight =
        tabCount <= 2 ? 'h-[34rem]' : tabCount <= 4 ? 'h-[28rem]' : tabCount <= 6 ? 'h-[22rem]' : 'h-72';

    const handleTabCountChange = (count: number) => {
        setTabCount(count);
        setTabBrowsers((currentTabs) => {
            const nextTabs = currentTabs.slice(0, count);

            while (nextTabs.length < count) {
                nextTabs.push(createTabBrowser(nextTabs.length + 1));
            }

            return nextTabs;
        });
    };

    const updateTabDraft = (tabId: number, url: string) => {
        const normalizedUrl = normalizeUrl(url);

        setTabBrowsers((currentTabs) =>
            currentTabs.map((tab) =>
                tab.id === tabId
                    ? {
                        ...tab,
                        name: normalizedUrl ? 'Tùy chỉnh' : '',
                        url: normalizedUrl,
                        draftUrl: url,
                    }
                    : tab
            )
        );
    };

    const applyTabUrl = (tabId: number) => {
        setTabBrowsers((currentTabs) =>
            currentTabs.map((tab) => {
                if (tab.id !== tabId) {
                    return tab;
                }
                const normalizedUrl = normalizeUrl(tab.draftUrl);
                return {
                    ...tab,
                    name: normalizedUrl ? 'Tùy chỉnh' : '',
                    url: normalizedUrl,
                };
            })
        );
    };

    return (
        <div className="min-h-screen bg-linear-to-br from-orange-50 via-white to-amber-100 px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
            <div className="space-y-6">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-medium text-orange-700 shadow-sm transition hover:bg-orange-50"
                >
                    <span aria-hidden="true">←</span>
                    Quay lại trang trước
                </button>

                <div className="grid gap-4 rounded-2xl border border-orange-200 bg-white/90 p-4 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                        <p className="text-sm font-medium text-slate-700">Số tab hiện tại</p>
                        <p className="text-2xl font-semibold text-orange-600">{tabCount} tab</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {Array.from({ length: 8 }, (_, index) => index + 2).map((count) => (
                            <button
                                key={count}
                                type="button"
                                onClick={() => handleTabCountChange(count)}
                                className={`rounded-full px-4 py-2 text-sm font-medium transition ${tabCount === count
                                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-300/60'
                                    : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                                    }`}
                            >
                                {count}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="rounded-2xl border border-orange-200 bg-white/80 p-4 shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-medium text-slate-700">Các ô tab hiển thị trên cùng màn hình</p>
                            <p className="text-sm text-slate-500">Lưu ý: Hiện tại có 1 số link có thể bị chặn bởi 1 số website nên sẽ không hiện thị !</p>
                        </div>
                        <p className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs text-orange-700">
                            {tabCount} ô tab
                        </p>
                    </div>

                    <div className={tabGridClass}>
                        {tabs.map((tab) => {
                            const accentClasses = [
                                'from-cyan-400 to-blue-500',
                                'from-emerald-400 to-teal-500',
                                'from-amber-400 to-orange-500',
                                'from-pink-400 to-rose-500',
                                'from-violet-400 to-fuchsia-500',
                                'from-lime-400 to-green-500',
                                'from-sky-400 to-indigo-500',
                                'from-red-400 to-amber-500',
                                'from-slate-300 to-slate-500',
                            ];

                            const accent = accentClasses[(tab.id - 1) % accentClasses.length];

                            return (
                                <section
                                    key={tab.id}
                                    className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-lg shadow-orange-100/80"
                                >
                                    <div className={`h-2 bg-linear-to-r ${accent}`} />
                                    <div className="p-5">
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Browser</p>
                                                <h2 className="mt-1 text-xl font-semibold text-slate-900">{getTabLabel(tab)}</h2>
                                            </div>
                                            <div className={`rounded-full bg-linear-to-r ${accent} px-3 py-1 text-xs font-semibold text-slate-950`}>
                                                #{tab.id}
                                            </div>
                                        </div>

                                        <div className="mt-4 space-y-3 rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
                                            <label className="block">
                                                <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-600">
                                                    Dán link trình duyệt
                                                </span>
                                                <input
                                                    value={tab.draftUrl}
                                                    onChange={(event) => updateTabDraft(tab.id, event.target.value)}
                                                    placeholder="google.com, youtube.com, facebook.com, tiktok.com..."
                                                    className="w-full rounded-xl border border-orange-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400"
                                                />
                                            </label>

                                            <button
                                                type="button"
                                                onClick={() => applyTabUrl(tab.id)}
                                                className="w-full rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                                            >
                                                Cập nhật tab này
                                            </button>

                                            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                                                {tab.name ? <span className="rounded-full bg-orange-100 px-3 py-1">{tab.name}</span> : null}
                                                {tab.url ? <span className="rounded-full bg-orange-100 px-3 py-1 truncate max-w-full">{tab.url}</span> : null}
                                            </div>
                                        </div>

                                        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-white">
                                            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-600">
                                                <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                                                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                                                <span className="ml-2 truncate font-medium text-slate-700">{tab.url}</span>
                                            </div>
                                            {renderTabView(tab, browserFrameHeight)}
                                        </div>

                                        <div className="mt-5 flex flex-wrap gap-2">
                                            {tab.name ? (
                                                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs text-slate-700">
                                                    {tab.name}
                                                </span>
                                            ) : null}
                                            {tab.url ? (
                                                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs text-slate-700">
                                                    Trình duyệt riêng
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
export default MultiTab;