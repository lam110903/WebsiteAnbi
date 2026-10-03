'use client';
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Copy, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import LoginModal from '../../components/ui/LoginModal';
import LuckyWheelButton from '../../components/layout/Lucky';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';

type ShortLinkRecord = {
    code: string;
    longUrl: string;
    shortUrl: string;
    createdAt: string;
};

type CreateShortLinkResponse = {
    code: string;
    longUrl: string;
    shortUrl: string;
    createdAt: string;
};

const RECENT_KEY = 'short-link-history-v1';
const MAX_RECENT_ITEMS = 5;

function normalizeUrl(raw: string): string {
    const value = raw.trim();
    if (!value) return '';

    if (/^https?:\/\//i.test(value)) {
        return value;
    }

    return `https://${value}`;
}

function isValidHttpUrl(value: string): boolean {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function ShortLink() {
    const [inputUrl, setInputUrl] = useState('');
    const [customCode, setCustomCode] = useState('');
    const [generated, setGenerated] = useState<ShortLinkRecord | null>(null);
    const [recentLinks, setRecentLinks] = useState<ShortLinkRecord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
    const [showLoginModal, setShowLoginModal] = useState(false);

    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    const canSubmit = useMemo(() => inputUrl.trim().length > 0 && !isLoading, [inputUrl, isLoading]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            if (!raw) return;

            const parsed = JSON.parse(raw) as ShortLinkRecord[];
            if (Array.isArray(parsed)) {
                setRecentLinks(parsed);
            }
        } catch {
            setRecentLinks([]);
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(RECENT_KEY, JSON.stringify(recentLinks));
    }, [recentLinks]);

    useEffect(() => {
        if (!copiedCode) return;

        const timeout = window.setTimeout(() => setCopiedCode(null), 1800);
        return () => window.clearTimeout(timeout);
    }, [copiedCode]);

    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (error) {
            console.error('Google sign-in failed', error);
            throw error;
        }
    };

    const handleSubmit = async () => {
        setMessage(null);

        if (!user) {
            setShowLoginModal(true);
            setMessage({ type: 'info', text: 'Vui lòng đăng nhập để tạo link rút gọn.' });
            return;
        }

        const normalizedUrl = normalizeUrl(inputUrl);
        if (!isValidHttpUrl(normalizedUrl)) {
            setMessage({ type: 'error', text: 'Link không hợp lệ. Vui lòng nhập URL dạng http:// hoặc https://.' });
            return;
        }

        try {
            setIsLoading(true);

            const response = await fetch('/api/short-links', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    url: normalizedUrl,
                    customCode: customCode.trim() || undefined,
                })
            });

            const payload = (await response.json()) as Partial<CreateShortLinkResponse> & { error?: string };

            if (!response.ok || !payload.code || !payload.shortUrl || !payload.longUrl || !payload.createdAt) {
                throw new Error(payload.error || 'Không thể tạo link rút gọn.');
            }

            const record: ShortLinkRecord = {
                code: payload.code,
                longUrl: payload.longUrl,
                shortUrl: payload.shortUrl,
                createdAt: payload.createdAt,
            };

            setGenerated(record);
            setRecentLinks((prev) => [record, ...prev.filter((item) => item.code !== record.code)].slice(0, MAX_RECENT_ITEMS));
            setMessage({ type: 'success', text: 'Đã tạo link rút gọn thành công. Link ngắn có thể mở trực tiếp.' });
        } catch (error) {
            const text = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi tạo link.';
            setMessage({ type: 'error', text });
        } finally {
            setIsLoading(false);
        }
    };

    const copyToClipboard = async (text: string, code: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedCode(code);
            setMessage({ type: 'info', text: 'Đã sao chép link rút gọn vào clipboard.' });
        } catch {
            setMessage({ type: 'error', text: 'Không thể sao chép link. Vui lòng thử lại.' });
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <NotifiMMO />
            <HeaderMMO />
            <LuckyWheelButton bottomOffset="3rem" />

            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">


                <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
                    <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                        <div className="mb-5">
                            <h2 className="text-xl font-semibold text-gray-900">Tạo link</h2>
                            <p className="mt-2 text-sm leading-6 text-gray-500">Nhập link dài rồi bấm tạo.</p>
                        </div>

                        <label className="mb-2 block text-sm font-medium text-gray-700" htmlFor="inputUrl">
                            Link gốc
                        </label>
                        <textarea
                            id="inputUrl"
                            value={inputUrl}
                            onChange={(event) => setInputUrl(event.target.value)}
                            placeholder="https://example.com/duong-dan-rat-dai?utm_source=..."
                            className="min-h-28 w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                        />
                        <div className="mt-4">
                            <label
                                className="mb-2 block text-sm font-medium text-gray-700"
                                htmlFor="customCode"
                            >
                                Mã rút gọn (không bắt buộc)
                            </label>

                            <div className="flex items-center rounded-2xl border border-gray-300 focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                                <span className="px-4 text-sm text-gray-500 whitespace-nowrap">
                                    anbi.vn/s/
                                </span>

                                <input
                                    id="customCode"
                                    type="text"
                                    value={customCode}
                                    onChange={(e) =>
                                        setCustomCode(
                                            e.target.value
                                                .toLowerCase()
                                                .replace(/[^a-z0-9-]/g, '')
                                        )
                                    }
                                    placeholder="duong-dan-truy-cap"
                                    className="w-full rounded-r-2xl border-0 px-2 py-3 text-sm text-gray-900 outline-none focus:ring-0"
                                />
                            </div>

                            <p className="mt-2 text-xs text-gray-500">
                                Để trống nếu muốn hệ thống tự tạo mã ngẫu nhiên.
                                Chỉ hỗ trợ chữ thường, số và dấu -.
                            </p>
                        </div>

                        {message && (
                            <div
                                className={`mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${message.type === 'success'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                    : message.type === 'error'
                                        ? 'border-red-200 bg-red-50 text-red-800'
                                        : 'border-blue-200 bg-blue-50 text-blue-800'
                                    }`}
                            >
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                <span>{message.text}</span>
                            </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3">
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isLoading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                                {isLoading ? 'Đang tạo...' : 'Tạo link'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setInputUrl('');
                                    setGenerated(null);
                                    setMessage(null);
                                }}
                                className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-gray-400 hover:bg-gray-50"
                            >
                                <RotateCcw size={16} />
                                Xóa
                            </button>
                        </div>

                        {generated && (
                            <div className="mt-8 rounded-3xl border border-orange-100 bg-orange-50/60 p-5 sm:p-6">
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">Kết quả</h3>
                                        <p className="text-sm text-gray-500">Mã: {generated.code}</p>
                                    </div>
                                    <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-orange-600 shadow-sm">
                                        Sẵn sàng
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="rounded-2xl border border-orange-200 bg-white px-4 py-3">
                                        <div className="text-xs uppercase tracking-[0.18em] text-gray-400">Link</div>
                                        <a
                                            href={generated.shortUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-1 block break-all text-sm font-medium text-orange-700 hover:underline"
                                        >
                                            {generated.shortUrl}
                                        </a>
                                    </div>

                                    <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3">
                                        <div className="text-xs uppercase tracking-[0.18em] text-gray-400">Gốc</div>
                                        <p className="mt-1 break-all text-sm text-gray-700">{generated.longUrl}</p>
                                    </div>
                                </div>

                                <div className="mt-5 flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard(generated.shortUrl, generated.code)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-black"
                                    >
                                        {copiedCode === generated.code ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                                        {copiedCode === generated.code ? 'Đã copy' : 'Copy'}
                                    </button>

                                    <a
                                        href={generated.shortUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-orange-300 hover:bg-orange-50"
                                    >
                                        <ExternalLink size={16} />
                                        Mở
                                    </a>
                                </div>
                            </div>
                        )}
                    </section>

                    <aside className="space-y-6">
                        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-semibold text-gray-900">Gần đây</h2>
                            <div className="mt-4 space-y-3">
                                {recentLinks.length === 0 ? (
                                    <p className="rounded-2xl border border-dashed border-gray-200 px-4 py-6 text-sm text-gray-500">
                                        Chưa có link nào.
                                    </p>
                                ) : (
                                    recentLinks.map((item) => (
                                        <div key={item.code} className="rounded-2xl border border-gray-200 px-4 py-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <a
                                                        href={item.shortUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="break-all text-sm font-medium text-orange-700 hover:underline"
                                                    >
                                                        {item.shortUrl}
                                                    </a>
                                                    <p className="mt-1 line-clamp-2 break-all text-xs text-gray-500">
                                                        {item.longUrl}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => copyToClipboard(item.shortUrl, item.code)}
                                                    className="rounded-lg border border-gray-300 p-2 text-gray-600 transition hover:border-orange-300 hover:text-orange-600"
                                                    aria-label="Sao chép link"
                                                >
                                                    <Copy size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </div>

            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={async () => {
                    await signInWithGoogleRedirect();
                    setShowLoginModal(false);
                }}
            />
        </div>
    );
}

export default ShortLink;