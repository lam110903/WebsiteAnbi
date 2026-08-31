'use client';

import Image from 'next/image';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Download, Images, Link2, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';

type MessageState = {
    type: 'success' | 'error' | 'info';
    text: string;
};

type SizeMode = 'sm' | 'md' | 'lg';

type SegmentPreview = {
    id: number;
    title: string;
    timestamp: number;
    image: string;
};

const sizeOptions: Array<{ value: SizeMode; label: string; width: string }> = [
    { value: 'sm', label: 'Nhỏ', width: '320px' },
    { value: 'md', label: 'Vừa', width: '420px' },
    { value: 'lg', label: 'Lớn', width: '560px' },
];

const segmentTimestamps = [0, 2, 4, 6];

function extractVideoId(url: string): string {
    const match = url.match(/video\/(\d+)/i) ?? url.match(/\/(\d{6,})\/?$/i);
    return match?.[1] ?? '';
}

function buildTikTokEmbedUrl(url: string, seekSeconds: number): string {
    const videoId = extractVideoId(url);
    if (!videoId) return url;

    const params = new URLSearchParams({
        autoplay: '0',
        loop: '0',
        controls: '1',
        muted: '1',
    });

    if (seekSeconds > 0) {
        params.set('t', `${seekSeconds}`);
        params.set('start', `${seekSeconds}`);
    }

    const query = params.toString();
    return query ? `https://www.tiktok.com/embed/v2/${videoId}?${query}` : `https://www.tiktok.com/embed/v2/${videoId}`;
}

function TikTokImageSelect() {
    const router = useRouter();
    const [tiktokUrl, setTiktokUrl] = useState('');
    const [message, setMessage] = useState<MessageState | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedSize, setSelectedSize] = useState<SizeMode>('md');
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [segments, setSegments] = useState<SegmentPreview[]>([]);
    const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
    const [downloadingId, setDownloadingId] = useState<number | null>(null);
    const [scrubTime, setScrubTime] = useState(0);
    const [scrubImage, setScrubImage] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [previewRefreshKey, setPreviewRefreshKey] = useState(0);

    const isValidTikTokUrl = useMemo(() => {
        if (!tiktokUrl.trim()) return false;
        return /tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com/i.test(tiktokUrl);
    }, [tiktokUrl]);

    const selectedSizeOption = useMemo(() => sizeOptions.find((option) => option.value === selectedSize) ?? sizeOptions[1], [selectedSize]);
    const previewEmbedUrl = useMemo(() => {
        if (!previewUrl) return null;
        const videoId = extractVideoId(previewUrl);
        return videoId ? buildTikTokEmbedUrl(previewUrl, scrubTime) : null;
    }, [previewUrl, scrubTime]);

    const currentFrameLabel = useMemo(() => {
        if (scrubImage) {
            return `Khung hình ${scrubTime}s`;
        }
        return `Đang chờ ảnh tại ${scrubTime}s`;
    }, [scrubImage, scrubTime]);

    const handlePreview = async (event: FormEvent) => {
        event.preventDefault();

        if (!tiktokUrl.trim()) {
            setMessage({ type: 'error', text: 'Vui lòng dán link TikTok trước khi tiếp tục.' });
            return;
        }

        if (!isValidTikTokUrl) {
            setMessage({ type: 'error', text: 'Link không hợp lệ. Vui lòng nhập link TikTok hoặc đường dẫn rút gọn từ TikTok.' });
            return;
        }

        setIsLoading(true);
        setMessage({ type: 'info', text: 'Đang tạo các phân đoạn preview từ TikTok...' });

        try {
            const response = await fetch('/api/tiktok-segment-preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: tiktokUrl.trim(), segments: segmentTimestamps }),
            });

            const payload = (await response.json()) as { segments?: SegmentPreview[]; error?: string };
            if (!response.ok || !payload.segments?.length) {
                throw new Error(payload.error || 'Không thể tạo phân đoạn preview.');
            }

            const normalizedUrl = tiktokUrl.trim();
            setPreviewUrl(normalizedUrl);
            setSegments(payload.segments);
            setSelectedSegmentId(payload.segments[0]?.id ?? null);
            setScrubTime(0);
            setPreviewRefreshKey((previous) => previous + 1);
            setScrubImage(null);
            setMessage({ type: 'success', text: 'Đã tạo các phân đoạn preview. Bạn có thể tua video và chọn khung hình để tải.' });
            void captureCurrentFrame(normalizedUrl, 0);
        } catch (error) {
            const text = error instanceof Error ? error.message : 'Đã xảy ra lỗi khi tạo preview.';
            setMessage({ type: 'error', text });
            setSegments([]);
            setSelectedSegmentId(null);
            setScrubImage(null);
        } finally {
            setIsLoading(false);
        }
    };

    const captureCurrentFrame = async (sourceUrl: string, time: number) => {
        if (!sourceUrl) return;

        setIsCapturing(true);
        setMessage({ type: 'info', text: 'Đang chụp khung hình tại thời điểm đang tua...' });

        try {
            const response = await fetch('/api/tiktok-segment-preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: sourceUrl, segments: [Math.round(time)] }),
            });

            const payload = (await response.json()) as { segments?: SegmentPreview[]; error?: string };
            if (!response.ok || !payload.segments?.[0]?.image) {
                throw new Error(payload.error || 'Không thể chụp khung hình tại thời điểm này.');
            }

            setScrubImage(payload.segments[0].image);
            setMessage({ type: 'success', text: 'Đã chụp khung hình tại thời điểm đang tua.' });
        } catch (error) {
            const text = error instanceof Error ? error.message : 'Không thể chụp khung hình.';
            setMessage({ type: 'error', text });
        } finally {
            setIsCapturing(false);
        }
    };

    const handleScrubTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextTime = Number(event.target.value);
        setScrubTime(nextTime);
        setPreviewRefreshKey((previous) => previous + 1);
        if (previewUrl) {
            void captureCurrentFrame(previewUrl, nextTime);
        }
    };

    const handleDownloadSegment = async (segment: SegmentPreview) => {
        try {
            setDownloadingId(segment.id);
            const link = document.createElement('a');
            link.href = segment.image;
            link.download = `tiktok-segment-${segment.timestamp}s.png`;
            link.click();
            setMessage({ type: 'success', text: `Đã tải ảnh phân đoạn ${segment.timestamp}s.` });
        } catch {
            setMessage({ type: 'error', text: 'Không thể tải ảnh phân đoạn này.' });
        } finally {
            setDownloadingId(null);
        }
    };

    const selectedSegment = useMemo(() => segments.find((segment) => segment.id === selectedSegmentId) ?? null, [segments, selectedSegmentId]);

    return (
        <div className="min-h-screen bg-gray-100">
            <NotifiMMO />
            <HeaderMMO />

            <div className="px-4 pt-4">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-gray-700 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:text-gray-900"
                >
                    <ArrowLeft size={20} />
                    <span className="font-semibold">Quay lại</span>
                </button>
            </div>

            <div className="mx-auto max-w-5xl px-4 py-8">
                <div className="rounded-3xl border border-orange-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                            <Images size={24} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-semibold text-gray-900">Tải ảnh tự chọn từ TikTok</h1>
                            <p className="mt-1 text-sm text-gray-600">Dán link TikTok để tạo các phân đoạn preview và chọn ảnh muốn tải về.</p>
                        </div>
                    </div>

                    <form onSubmit={handlePreview} className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700" htmlFor="tiktokUrl">
                            Link TikTok
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="flex flex-1 items-center rounded-2xl border border-gray-300 bg-white px-3 py-3 focus-within:border-orange-400 focus-within:ring-4 focus-within:ring-orange-100">
                                <Link2 size={18} className="mr-2 text-gray-400" />
                                <input
                                    id="tiktokUrl"
                                    value={tiktokUrl}
                                    onChange={(event) => {
                                        setTiktokUrl(event.target.value);
                                        if (message) setMessage(null);
                                    }}
                                    placeholder="https://www.tiktok.com/@username/video/1234567890"
                                    className="w-full border-0 bg-transparent text-sm text-gray-900 outline-none"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
                            >
                                {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                                {isLoading ? 'Đang xử lý...' : 'Tạo phân đoạn'}
                            </button>
                        </div>

                        {message && (
                            <div
                                className={`rounded-2xl border px-4 py-3 text-sm ${message.type === 'success'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : message.type === 'error'
                                        ? 'border-red-200 bg-red-50 text-red-700'
                                        : 'border-orange-200 bg-orange-50 text-orange-700'}`}
                            >
                                {message.text}
                            </div>
                        )}
                    </form>

                    <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
                        <div className="mb-3 flex flex-wrap gap-2">
                            {sizeOptions.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setSelectedSize(option.value)}
                                    className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${selectedSize === option.value
                                        ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                                        : 'border-orange-200 bg-white text-gray-700 hover:border-orange-300'}`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-gray-300 bg-white p-3">
                                {previewUrl && previewEmbedUrl ? (
                                    <>
                                        <div className="flex w-full justify-center overflow-hidden rounded-2xl">
                                            <iframe
                                                key={`${previewEmbedUrl}-${previewRefreshKey}`}
                                                src={previewEmbedUrl}
                                                title="TikTok video preview"
                                                allow="autoplay; encrypted-media; picture-in-picture"
                                                allowFullScreen
                                                frameBorder={0}
                                                scrolling="no"
                                                className="mx-auto rounded-2xl"
                                                style={{
                                                    width: '100%',
                                                    maxWidth: selectedSizeOption.width,
                                                    minWidth: '220px',
                                                    height: '720px',
                                                }}
                                            />
                                        </div>
                                        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3">
                                            <div className="mb-2 flex items-center justify-between">
                                                <label className="block text-sm font-medium text-gray-700" htmlFor="scrubTime">
                                                    Tua tới thời điểm: {scrubTime}s
                                                </label>
                                                <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700">
                                                    {isCapturing ? 'Đang chụp...' : 'Sẵn sàng'}
                                                </span>
                                            </div>
                                            <input
                                                id="scrubTime"
                                                type="range"
                                                min="0"
                                                max="20"
                                                step="1"
                                                value={scrubTime}
                                                onChange={handleScrubTimeChange}
                                                className="w-full accent-orange-500"
                                            />
                                            <div className="mt-2 text-xs text-gray-500">{currentFrameLabel}</div>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (previewUrl) {
                                                            void captureCurrentFrame(previewUrl, scrubTime);
                                                        }
                                                    }}
                                                    disabled={isCapturing}
                                                    className="flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
                                                >
                                                    {isCapturing ? <Loader2 size={16} className="animate-spin" /> : <Images size={16} />}
                                                    {isCapturing ? 'Đang chụp...' : 'Chụp khung hình này'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (previewUrl) {
                                                            setScrubTime(0);
                                                            void captureCurrentFrame(previewUrl, 0);
                                                        }
                                                    }}
                                                    className="rounded-2xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-orange-300 hover:text-orange-600"
                                                >
                                                    Đặt về 0s
                                                </button>
                                            </div>
                                        </div>
                                        {scrubImage && (
                                            <div className="rounded-2xl border border-orange-200 bg-white p-3">
                                                <div className="mb-2 text-sm font-semibold text-gray-800">Khung hình đang chọn</div>
                                                <div className="relative h-40 w-full overflow-hidden rounded-xl">
                                                    <Image src={scrubImage} alt="Khung hình TikTok đã chọn" fill unoptimized className="object-cover" />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!scrubImage) return;
                                                        const link = document.createElement('a');
                                                        link.href = scrubImage;
                                                        link.download = `tiktok-frame-${scrubTime}s.png`;
                                                        link.click();
                                                    }}
                                                    className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                                                >
                                                    <Download size={16} />
                                                    Tải khung hình này
                                                </button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="w-full rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
                                        Khi dán link TikTok và tạo phân đoạn, khung preview sẽ xuất hiện ở đây.
                                    </div>
                                )}
                            </div>

                            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4">
                                <div className="mb-3 text-sm font-semibold text-gray-800">Chọn phân đoạn</div>
                                {segments.length > 0 ? (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {segments.map((segment) => {
                                            const hasSegmentImage = Boolean(segment.image?.trim());

                                            return (
                                                <button
                                                    key={segment.id}
                                                    type="button"
                                                    onClick={() => setSelectedSegmentId(segment.id)}
                                                    className={`overflow-hidden rounded-2xl border text-left transition ${selectedSegmentId === segment.id
                                                        ? 'border-orange-500 ring-2 ring-orange-200'
                                                        : 'border-gray-200 hover:border-orange-300'}`}
                                                >
                                                    {hasSegmentImage ? (
                                                        <div className="relative h-28 w-full overflow-hidden">
                                                            <Image
                                                                src={segment.image}
                                                                alt={segment.title}
                                                                fill
                                                                unoptimized
                                                                className="object-cover"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="flex h-28 w-full items-center justify-center bg-gray-100 text-center text-xs font-medium text-gray-500">
                                                            Không có ảnh
                                                        </div>
                                                    )}
                                                    <div className="bg-white px-3 py-2 text-sm text-gray-700">
                                                        <div className="font-medium">{segment.title}</div>
                                                        <div className="text-xs text-gray-500">Tại {segment.timestamp}s</div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
                                        Chưa có phân đoạn nào. Hãy tạo phân đoạn từ link TikTok.
                                    </div>
                                )}
                            </div>
                        </div>

                        {selectedSegment && (
                            <div className="mt-4 rounded-2xl border border-orange-200 bg-white p-4 shadow-sm">
                                <div className="mb-3 text-sm font-semibold text-gray-800">Ảnh đã chọn</div>
                                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium text-gray-900">{selectedSegment.title}</div>
                                        <div className="text-sm text-gray-500">Thời điểm: {selectedSegment.timestamp}s</div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDownloadSegment(selectedSegment)}
                                        disabled={downloadingId === selectedSegment.id}
                                        className="flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
                                    >
                                        {downloadingId === selectedSegment.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                                        {downloadingId === selectedSegment.id ? 'Đang tải...' : 'Tải ảnh phân đoạn'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TikTokImageSelect;
