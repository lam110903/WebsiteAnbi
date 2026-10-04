'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { Download, AlertCircle, CheckCircle, Loader, ArrowLeft, QrCode, ExternalLink, ImagePlus, Trash2, History, X, Link2 } from 'lucide-react';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import LoginModal from '../../components/ui/LoginModal';
import LuckyWheelButton from '../../components/layout/Lucky';

type QrHistoryItem = {
    id: string;
    url: string;
    dataUrl: string;
    size: number;
    darkColor?: string;
    lightColor?: string;
    logoDataUrl?: string;
    createdAt: string;
};

const QR_HISTORY_KEY = 'qr-code-create-history-v1';
const QR_SIZE_OPTIONS = [256, 384, 480, 640];
const DEFAULT_DARK_COLOR = '#111827';
const DEFAULT_LIGHT_COLOR = '#ffffff';
const MAX_LOGO_FILE_SIZE = 1024 * 1024;
const PRESETS = [
    { name: 'Đen', dark: '#111827', light: '#ffffff' },
    { name: 'Cam', dark: '#c2410c', light: '#fff7ed' },
    { name: 'Xanh lá', dark: '#166534', light: '#f0fdf4' },
    { name: 'Xanh dương', dark: '#1d4ed8', light: '#eff6ff' },
    { name: 'Đảo màu', dark: '#ffffff', light: '#111827' },
];

const card = 'rounded-2xl border border-gray-200 bg-white shadow-sm';
const label = 'mb-2 block text-sm font-semibold text-gray-800';
const btnDark = 'inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';
const btnLight = 'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

function QRCodeCreate() {
    const router = useRouter();
    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    const [inputUrl, setInputUrl] = useState('');
    const [normalizedUrl, setNormalizedUrl] = useState('');
    const [qrDataUrl, setQrDataUrl] = useState('');
    const [qrSize, setQrSize] = useState(480);
    const [qrDarkColor, setQrDarkColor] = useState(DEFAULT_DARK_COLOR);
    const [qrLightColor, setQrLightColor] = useState(DEFAULT_LIGHT_COLOR);
    const [useCenterLogo, setUseCenterLogo] = useState(false);
    const [logoDataUrl, setLogoDataUrl] = useState('');
    const [history, setHistory] = useState<QrHistoryItem[]>([]);
    const [historyReady, setHistoryReady] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

    const lastKeyRef = useRef('');
    const canGenerate = useMemo(() => inputUrl.trim().length > 0 && !isGenerating, [inputUrl, isGenerating]);

    const normalizeUrl = (raw: string): string => {
        const value = raw.trim();
        if (!value) return '';
        return /^https?:\/\//i.test(value) ? value : `https://${value}`;
    };

    const validateHttpUrl = (value: string): boolean => {
        try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
            return false;
        }
    };

    const normalizeHexColor = (value: string, fallback: string): string => {
        const normalized = value.trim().toLowerCase();
        return /^#[0-9a-f]{6}$/i.test(normalized) ? normalized : fallback;
    };

    const loadImage = (src: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('Cannot load image'));
            image.src = src;
        });

    const composeQrWithCenterLogo = async (baseQrDataUrl: string, logoSrc: string, size: number): Promise<string> => {
        const [qrImage, logoImage] = await Promise.all([loadImage(baseQrDataUrl), loadImage(logoSrc)]);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return baseQrDataUrl;

        ctx.drawImage(qrImage, 0, 0, size, size);
        const logoSize = Math.round(size * 0.22);
        const logoX = Math.round((size - logoSize) / 2);
        const logoY = logoX;
        const padding = Math.max(6, Math.round(size * 0.015));
        const boxSize = logoSize + padding * 2;
        const boxX = logoX - padding;
        const boxY = logoY - padding;
        const radius = Math.max(10, Math.round(size * 0.03));

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(boxX + radius, boxY);
        ctx.lineTo(boxX + boxSize - radius, boxY);
        ctx.quadraticCurveTo(boxX + boxSize, boxY, boxX + boxSize, boxY + radius);
        ctx.lineTo(boxX + boxSize, boxY + boxSize - radius);
        ctx.quadraticCurveTo(boxX + boxSize, boxY + boxSize, boxX + boxSize - radius, boxY + boxSize);
        ctx.lineTo(boxX + radius, boxY + boxSize);
        ctx.quadraticCurveTo(boxX, boxY + boxSize, boxX, boxY + boxSize - radius);
        ctx.lineTo(boxX, boxY + radius);
        ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
        return canvas.toDataURL('image/png');
    };

    const buildQr = async (url: string, size: number, dark: string, light: string, logo: string): Promise<string> => {
        lastKeyRef.current = `${url}|${size}|${dark}|${light}|${logo.length}`;
        const base = await QRCode.toDataURL(url, {
            width: size,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark, light },
        });
        return logo ? composeQrWithCenterLogo(base, logo, size) : base;
    };

    // Tự cập nhật ảnh QR khi đổi màu, kích thước hoặc logo (chỉ khi đã tạo QR trước đó)
    useEffect(() => {
        if (!normalizedUrl) return;
        const dark = normalizeHexColor(qrDarkColor, DEFAULT_DARK_COLOR);
        const light = normalizeHexColor(qrLightColor, DEFAULT_LIGHT_COLOR);
        const logo = useCenterLogo && logoDataUrl ? logoDataUrl : '';
        if (lastKeyRef.current === `${normalizedUrl}|${qrSize}|${dark}|${light}|${logo.length}`) return;

        let cancelled = false;
        buildQr(normalizedUrl, qrSize, dark, light, logo)
            .then((dataUrl) => {
                if (!cancelled) setQrDataUrl(dataUrl);
            })
            .catch(() => {
                if (!cancelled) setMessage({ type: 'error', text: 'Không thể cập nhật mã QR. Vui lòng thử lại.' });
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [normalizedUrl, qrSize, qrDarkColor, qrLightColor, useCenterLogo, logoDataUrl]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(QR_HISTORY_KEY);
            if (!raw) {
                setHistoryReady(true);
                return;
            }
            const parsed = JSON.parse(raw) as QrHistoryItem[];
            if (Array.isArray(parsed)) {
                setHistory(
                    parsed.map((item) => ({
                        ...item,
                        darkColor: normalizeHexColor(item.darkColor ?? DEFAULT_DARK_COLOR, DEFAULT_DARK_COLOR),
                        lightColor: normalizeHexColor(item.lightColor ?? DEFAULT_LIGHT_COLOR, DEFAULT_LIGHT_COLOR),
                    }))
                );
            }
        } catch {
            setHistory([]);
        } finally {
            setHistoryReady(true);
        }
    }, []);

    useEffect(() => {
        if (!historyReady) return;
        localStorage.setItem(QR_HISTORY_KEY, JSON.stringify(history));
    }, [history, historyReady]);

    useEffect(() => {
        if (user) setShowLoginModal(false);
    }, [user]);

    const handleGenerate = async () => {
        setMessage(null);
        const url = normalizeUrl(inputUrl);

        if (!validateHttpUrl(url)) {
            setQrDataUrl('');
            setNormalizedUrl('');
            setMessage({ type: 'error', text: 'Link không hợp lệ. Vui lòng nhập URL dạng http:// hoặc https://.' });
            return;
        }

        try {
            setIsGenerating(true);
            const darkColor = normalizeHexColor(qrDarkColor, DEFAULT_DARK_COLOR);
            const lightColor = normalizeHexColor(qrLightColor, DEFAULT_LIGHT_COLOR);
            const logoToUse = useCenterLogo && logoDataUrl ? logoDataUrl : '';
            const dataUrl = await buildQr(url, qrSize, darkColor, lightColor, logoToUse);

            setNormalizedUrl(url);
            setQrDataUrl(dataUrl);
            setQrDarkColor(darkColor);
            setQrLightColor(lightColor);
            const createdAt = new Date().toISOString();
            const item: QrHistoryItem = {
                id: createdAt,
                url,
                dataUrl,
                size: qrSize,
                darkColor,
                lightColor,
                logoDataUrl: logoToUse || undefined,
                createdAt,
            };
            setHistory((prev) => [item, ...prev].slice(0, 20));
            setMessage({ type: 'success', text: 'Tạo mã QR thành công. Bạn có thể tải ảnh hoặc quét ngay.' });
        } catch {
            setMessage({ type: 'error', text: 'Không thể tạo mã QR. Vui lòng thử lại.' });
        } finally {
            setIsGenerating(false);
        }
    };

    const handleLogoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > MAX_LOGO_FILE_SIZE) {
            setMessage({ type: 'error', text: 'Logo vượt quá 1MB. Vui lòng chọn ảnh nhỏ hơn hoặc bằng 1MB.' });
            event.target.value = '';
            return;
        }
        if (!file.type.startsWith('image/')) {
            setMessage({ type: 'error', text: 'File logo không hợp lệ. Vui lòng chọn ảnh.' });
            event.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            setLogoDataUrl(reader.result);
            setUseCenterLogo(true);
            setMessage({ type: 'info', text: 'Đã chọn logo. QR tiếp theo sẽ chèn logo ở giữa.' });
        };
        reader.onerror = () => setMessage({ type: 'error', text: 'Không thể đọc file logo. Vui lòng thử ảnh khác.' });
        reader.readAsDataURL(file);
    };

    const downloadDataUrl = (dataUrl: string, createdAt?: string) => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = createdAt
            ? `qr-code-${createdAt.slice(0, 10)}-${createdAt.slice(11, 19).replace(/:/g, '-')}.png`
            : `qr-code-${new Date().toISOString().slice(0, 10)}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (err) {
            console.error('Google sign-in failed', err);
            throw err;
        }
    };

    const requireLoginBeforeDownload = (dataUrl: string, createdAt?: string) => {
        if (!user) {
            setShowLoginModal(true);
            setMessage({ type: 'info', text: 'Vui lòng đăng nhập để tải ảnh QR.' });
            return;
        }
        downloadDataUrl(dataUrl, createdAt);
    };

    const handleDownload = () => {
        if (!qrDataUrl) return;
        requireLoginBeforeDownload(qrDataUrl);
    };

    const handleOpenUrl = () => {
        if (!normalizedUrl) return;
        window.open(normalizedUrl, '_blank', 'noopener,noreferrer');
    };

    const msgStyle = {
        success: 'border-green-200 bg-green-50 text-green-700',
        error: 'border-red-200 bg-red-50 text-red-700',
        info: 'border-blue-200 bg-blue-50 text-blue-700',
    };

    return (
        <div className="min-h-screen bg-linear-to-b from-orange-50/60 via-gray-50 to-white">
            <NotifiMMO />
            <HeaderMMO />
            <LuckyWheelButton bottomOffset="3rem" />
            <div className="container mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
                <button type="button" onClick={() => router.back()} className={`${btnLight} !py-2`}>
                    <ArrowLeft size={18} />
                    Quay lại
                </button>

                <header className="mb-6 mt-5 flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm">
                        <QrCode size={26} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Tạo mã QR</h1>
                        <p className="text-sm text-gray-600">Dán link, chọn màu và logo, rồi tải ảnh QR về máy.</p>
                    </div>
                </header>

                <div className="grid gap-5 lg:grid-cols-[1fr_380px] lg:items-start">
                    {/* Cột trái: tùy chỉnh */}
                    <section className={`${card} space-y-6 p-4 sm:p-6`}>
                        <div>
                            <label htmlFor="url-input" className={label}>Link đích</label>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <div className="relative flex-1">
                                    <Link2 size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        id="url-input"
                                        type="text"
                                        value={inputUrl}
                                        onChange={(e) => setInputUrl(e.target.value)}
                                        placeholder="https://example.com"
                                        className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && canGenerate) void handleGenerate();
                                        }}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void handleGenerate()}
                                    disabled={!canGenerate}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
                                >
                                    {isGenerating ? (
                                        <><Loader size={16} className="animate-spin" />Đang tạo...</>
                                    ) : (
                                        <><CheckCircle size={16} />Tạo QR</>
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <span className={label}>Kích thước</span>
                            <div className="inline-flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
                                {QR_SIZE_OPTIONS.map((size) => (
                                    <button
                                        key={size}
                                        type="button"
                                        onClick={() => setQrSize(size)}
                                        aria-pressed={qrSize === size}
                                        className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${qrSize === size ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                                    >
                                        {size}px
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <span className={label}>Màu sắc</span>
                            <div className="mb-3 flex flex-wrap gap-2">
                                {PRESETS.map((p) => {
                                    const active = qrDarkColor === p.dark && qrLightColor === p.light;
                                    return (
                                        <button
                                            key={p.name}
                                            type="button"
                                            onClick={() => { setQrDarkColor(p.dark); setQrLightColor(p.light); }}
                                            aria-pressed={active}
                                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${active ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
                                        >
                                            <span className="h-4 w-4 rounded-full border border-gray-300" style={{ background: `linear-gradient(135deg, ${p.dark} 50%, ${p.light} 50%)` }} />
                                            {p.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {[
                                    { id: 'qr-dark-color', text: 'Màu QR', value: qrDarkColor, set: setQrDarkColor },
                                    { id: 'qr-light-color', text: 'Màu nền', value: qrLightColor, set: setQrLightColor },
                                ].map((c) => (
                                    <label key={c.id} htmlFor={c.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-300 bg-white p-2 pr-3">
                                        <input id={c.id} type="color" value={c.value} onChange={(e) => c.set(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border-0 bg-transparent p-0" aria-label={`Chọn ${c.text.toLowerCase()}`} />
                                        <span className="text-sm font-semibold text-gray-800">{c.text}</span>
                                        <span className="ml-auto font-mono text-xs text-gray-500">{c.value}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-gray-800">
                                <input
                                    type="checkbox"
                                    checked={useCenterLogo}
                                    onChange={(e) => setUseCenterLogo(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                                />
                                Chèn logo vào giữa QR
                                <span className="font-normal text-gray-500">(tùy chọn)</span>
                            </label>

                            {useCenterLogo && (
                                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                                    {logoDataUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={logoDataUrl} alt="Logo đã chọn" className="h-14 w-14 rounded-xl border border-gray-300 bg-white object-cover" />
                                    ) : (
                                        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white text-gray-400">
                                            <ImagePlus size={22} />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <label htmlFor="qr-logo-upload" className="mb-1 block text-xs font-semibold text-gray-600">
                                            PNG, JPG hoặc WebP, tối đa 1MB
                                        </label>
                                        <input
                                            id="qr-logo-upload"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleLogoFileChange}
                                            className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-900"
                                        />
                                        <p className="mt-1 text-xs text-gray-500">Logo nằm trên nền trắng ở tâm để QR dễ quét.</p>
                                    </div>
                                    {logoDataUrl && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setLogoDataUrl('');
                                                setUseCenterLogo(false);
                                                setMessage({ type: 'info', text: 'Đã bỏ logo khỏi QR.' });
                                            }}
                                            className={`${btnLight} !px-3 !py-2 text-xs`}
                                        >
                                            <X size={14} />
                                            Bỏ logo
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {message && (
                            <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${msgStyle[message.type]}`}>
                                <div className="flex items-start gap-2">
                                    {message.type === 'success' ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
                                    <span>{message.text}</span>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Cột phải: kết quả */}
                    <aside className={`${card} p-4 sm:p-6 lg:sticky lg:top-4`}>
                        <div
                            className="mx-auto flex aspect-square w-full max-w-72 items-center justify-center rounded-2xl border border-gray-200 p-3"
                            style={{ backgroundColor: qrDataUrl ? qrLightColor : '#f9fafb' }}
                        >
                            {qrDataUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={qrDataUrl} alt="Mã QR đã tạo" className="h-full w-full object-contain" />
                            ) : (
                                <div className="px-4 text-center text-gray-400">
                                    <QrCode size={56} className="mx-auto mb-3" strokeWidth={1.25} />
                                    <p className="text-sm">Mã QR của bạn sẽ hiện ở đây</p>
                                </div>
                            )}
                        </div>

                        {qrDataUrl && (
                            <div className="mt-5 min-w-0">
                                <p className="text-xs font-semibold text-gray-600">Link khi quét QR</p>
                                <p className="mt-1 break-all rounded-xl bg-gray-50 p-3 text-sm text-gray-800">{normalizedUrl}</p>
                                <p className="mt-2 text-xs text-gray-500">
                                    {qrSize} x {qrSize}px, logo giữa QR: {useCenterLogo && logoDataUrl ? 'có' : 'không'}
                                </p>
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <button type="button" onClick={handleDownload} className={btnDark}>
                                        <Download size={16} />
                                        Tải ảnh QR
                                    </button>
                                    <button type="button" onClick={handleOpenUrl} className={btnLight}>
                                        <ExternalLink size={16} />
                                        Mở thử link
                                    </button>
                                </div>
                                {!user && <p className="mt-3 text-xs text-gray-500">Cần đăng nhập để tải ảnh.</p>}
                            </div>
                        )}
                    </aside>
                </div>

                {/* Lịch sử */}
                <section className={`${card} mt-5 p-4 sm:p-6`}>
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                            <History size={20} className="text-orange-500" />
                            Lịch sử QR đã tạo
                            {history.length > 0 && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{history.length}</span>}
                        </h2>
                        <button
                            type="button"
                            onClick={() => {
                                setHistory([]);
                                setMessage({ type: 'info', text: 'Đã xóa lịch sử QR đã lưu trên trình duyệt.' });
                            }}
                            disabled={history.length === 0}
                            className={`${btnLight} !px-3 !py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                            <Trash2 size={14} />
                            Xóa lịch sử
                        </button>
                    </div>

                    {history.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500">
                            Chưa có QR nào. Tạo mã đầu tiên ở phía trên, nó sẽ được lưu tại đây.
                        </p>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {history.map((item) => (
                                <article key={item.id} className="flex gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={item.dataUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg border border-gray-200 bg-white object-contain" />
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <p className="line-clamp-2 break-all text-sm font-semibold text-gray-800" title={item.url}>{item.url}</p>
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            {new Date(item.createdAt).toLocaleString('vi-VN')} - {item.size}px
                                        </p>
                                        <div className="mt-auto flex gap-2 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setNormalizedUrl(item.url);
                                                    setInputUrl(item.url);
                                                    setQrDataUrl(item.dataUrl);
                                                    setQrSize(item.size);
                                                    setQrDarkColor(normalizeHexColor(item.darkColor ?? DEFAULT_DARK_COLOR, DEFAULT_DARK_COLOR));
                                                    setQrLightColor(normalizeHexColor(item.lightColor ?? DEFAULT_LIGHT_COLOR, DEFAULT_LIGHT_COLOR));
                                                    setLogoDataUrl(item.logoDataUrl ?? '');
                                                    setUseCenterLogo(Boolean(item.logoDataUrl));
                                                    setMessage({ type: 'info', text: 'Đã tải lại mã QR từ lịch sử.' });
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }}
                                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                            >
                                                Dùng lại
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => requireLoginBeforeDownload(item.dataUrl, item.createdAt)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900"
                                            >
                                                <Download size={14} />
                                                Tải
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={signInWithGoogleRedirect}
            />
        </div>
    );
}
export default QRCodeCreate;