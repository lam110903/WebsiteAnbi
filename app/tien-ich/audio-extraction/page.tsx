'use client';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import { Upload, Link as LinkIcon, Music, Download, RotateCcw, CheckCircle, AlertCircle, Loader, ArrowLeft } from 'lucide-react';
import React from 'react';
import { useRouter } from 'next/navigation';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import LuckyWheelButton from '@/app/components/layout/Lucky';

function AudioExtraction() {
    const router = useRouter();
    const [mode, setMode] = React.useState<'file' | 'url'>('file');
    const [file, setFile] = React.useState<File | null>(null);
    const [videoUrl, setVideoUrl] = React.useState('');
    const [status, setStatus] = React.useState<string | null>(null);
    const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
    const [processing, setProcessing] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
    const previewUrlRef = React.useRef<string | null>(null);
    const { user, signInWithGoogle } = useFirebaseAuth();

    const reset = () => {
        setStatus(null);
        setAudioUrl(null);
        if (previewUrlRef.current) {
            try { URL.revokeObjectURL(previewUrlRef.current); } catch { }
            previewUrlRef.current = null;
        }
        setPreviewUrl(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0] ?? null;
        reset();
        setFile(f);
        if (f) {
            if (previewUrlRef.current) {
                try { URL.revokeObjectURL(previewUrlRef.current); } catch { }
            }
            const obj = URL.createObjectURL(f);
            previewUrlRef.current = obj;
            setPreviewUrl(obj);
        }
    };

    const handleConvert = async () => {
        setAudioUrl(null);
        setStatus(null);
        setProcessing(true);
        try {
            if (mode === 'file') {
                if (!file) {
                    setStatus('Vui lòng chọn file video');
                    return;
                }
                setStatus('Đang tải file lên máy chủ và xử lý...');
                const fd = new FormData();
                fd.append('file', file);
                const resp = await fetch('/api/audio-extract', { method: 'POST', body: fd });
                if (!resp.ok) {
                    const json = await resp.json().catch(() => ({}));
                    throw new Error(json?.error || 'Lỗi khi chuyển đổi');
                }
                const blob = await resp.blob();
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                setStatus('Hoàn thành');
            } else {
                if (!videoUrl) {
                    setStatus('Vui lòng nhập URL video/audio trực tiếp');
                    return;
                }
                setStatus('Đang phân tích trang web và lấy link media thật...');
                const resp = await fetch('/api/audio-extract', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: videoUrl }),
                });
                if (!resp.ok) {
                    const json = await resp.json().catch(() => ({}));
                    throw new Error(json?.error || 'Lỗi khi chuyển đổi');
                }
                const blob = await resp.blob();
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                setStatus('Hoàn thành');
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            setStatus(msg || 'Lỗi khi chuyển đổi');
        } finally {
            setProcessing(false);
        }
    };

    React.useEffect(() => {
        return () => {
            if (previewUrlRef.current) {
                try { URL.revokeObjectURL(previewUrlRef.current); } catch { }
                previewUrlRef.current = null;
            }
            if (audioUrl) {
                try { URL.revokeObjectURL(audioUrl); } catch { }
            }
        };
    }, [audioUrl]);

    return (
        <div className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100">
            <NotifiMMO />
            <HeaderMMO />
            <LuckyWheelButton bottomOffset="3rem" />
            <div className="px-4 pt-4">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                >
                    <ArrowLeft size={20} />
                    <span className="font-semibold">Quay lại</span>
                </button>
            </div>
            <div className="container mx-auto px-4 py-12">
                <div className="max-w-2xl mx-auto">
                    <div className="mb-8 text-center">
                        <div className="flex justify-center mb-4">
                            <Music className="w-12 h-12 text-blue-600" />
                        </div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-2">Trích Xuất Âm Thanh</h1>
                        <p className="text-gray-600">Chuyển đổi video thành file MP3 chất lượng cao</p>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
                        <div className="flex gap-3 mb-8">
                            <button
                                onClick={() => { setMode('file'); reset(); }}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all ${mode === 'file'
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                            >
                                <Upload className="w-5 h-5" />
                                Từ Thiết Bị
                            </button>
                            <button
                                onClick={() => { setMode('url'); reset(); }}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all ${mode === 'url'
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                    }`}
                            >
                                <LinkIcon className="w-5 h-5" />
                                Từ Link
                            </button>
                        </div>

                        {mode === 'file' ? (
                            <div className="space-y-4">
                                <label className="block">
                                    <div className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors bg-blue-50">
                                        <Upload className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                                        <p className="text-lg font-medium text-gray-900">Chọn file video</p>
                                        <p className="text-sm text-gray-600 mt-1">hoặc kéo thả file vào đây</p>
                                        <input
                                            key={mode}
                                            ref={fileInputRef}
                                            type="file"
                                            accept="video/*"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                    </div>
                                </label>
                                {file && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                        <p className="text-sm text-green-900">
                                            ✓ Đã chọn: <span className="font-semibold">{file.name}</span> ({Math.round(file.size / 1024)} KB)
                                        </p>
                                    </div>
                                )}
                                {previewUrl && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-gray-700">Xem trước:</p>
                                        <video
                                            controls
                                            src={previewUrl}
                                            className="w-full rounded-lg border border-gray-200 bg-black max-h-96"
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex gap-2">
                                    <input
                                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="Dán link website hoặc link media trực tiếp"
                                        value={videoUrl}
                                        onChange={(e) => setVideoUrl(e.target.value)}
                                    />
                                    <button
                                        onClick={() => setPreviewUrl(videoUrl)}
                                        className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium rounded-lg transition-colors"
                                    >
                                        Xem trước
                                    </button>
                                </div>
                                {previewUrl && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium text-gray-700">Xem trước:</p>
                                        <video
                                            controls
                                            src={previewUrl}
                                            className="w-full rounded-lg border border-gray-200 bg-black max-h-96"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex gap-3 mt-8">
                            <button
                                onClick={handleConvert}
                                disabled={processing}
                                className="flex-1 flex items-center justify-center gap-2 py-3 px-6 bg-linear-to-r from-blue-600 to-blue-700 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
                            >
                                {processing ? (
                                    <>
                                        <Loader className="w-5 h-5 animate-spin" />
                                        Đang xử lý...
                                    </>
                                ) : (
                                    <>
                                        <Music className="w-5 h-5" />
                                        Chuyển đổi
                                    </>
                                )}
                            </button>
                            <button
                                onClick={() => {
                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                    setFile(null);
                                    setVideoUrl('');
                                    reset();
                                }}
                                className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <RotateCcw className="w-5 h-5" />
                                Đặt lại
                            </button>
                        </div>

                        {status && (
                            <div
                                className={`mt-6 p-4 rounded-lg flex gap-3 items-start ${status.includes('Hoàn thành')
                                    ? 'bg-green-50 border border-green-200 text-green-900'
                                    : status.includes('Đang')
                                        ? 'bg-blue-50 border border-blue-200 text-blue-900'
                                        : 'bg-red-50 border border-red-200 text-red-900'
                                    }`}
                            >
                                {status.includes('Hoàn thành') ? (
                                    <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                ) : status.includes('Đang') ? (
                                    <Loader className="w-5 h-5 shrink-0 mt-0.5 animate-spin" />
                                ) : (
                                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                )}
                                <p className="text-sm font-medium">{status}</p>
                            </div>
                        )}

                        {audioUrl && (
                            <div className="mt-8 bg-linear-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                    <Music className="w-5 h-5 text-purple-600" />
                                    Âm thanh đã sẵn sàng
                                </h3>
                                <div className="space-y-3">
                                    <audio
                                        controls
                                        src={audioUrl}
                                        className="w-full rounded-lg focus:outline-none"
                                    />
                                    {user ? (
                                        <a
                                            href={audioUrl}
                                            download={(file?.name ?? 'extracted').replace(/\.[^/.]+$/, '') + '.mp3'}
                                            className="inline-flex items-center gap-2 px-6 py-3 bg-linear-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-md hover:shadow-lg w-full justify-center"
                                        >
                                            <Download className="w-5 h-5" />
                                            Tải file MP3
                                        </a>
                                    ) : (
                                        <button
                                            onClick={async () => { try { await signInWithGoogle(); } catch (e) { console.error(e); } }}
                                            className="inline-flex items-center gap-2 px-6 py-3 bg-linear-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-md hover:shadow-lg w-full justify-center"
                                        >
                                            <Download className="w-5 h-5" />
                                            Đăng nhập để tải
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
export default AudioExtraction;