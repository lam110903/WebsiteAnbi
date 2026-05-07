'use client';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import React from 'react';

function AudioExtraction() {
    const [mode, setMode] = React.useState<'file' | 'url'>('file');
    const [file, setFile] = React.useState<File | null>(null);
    const [videoUrl, setVideoUrl] = React.useState('');
    const [status, setStatus] = React.useState<string | null>(null);
    const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
    const [processing, setProcessing] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
    const previewUrlRef = React.useRef<string | null>(null);

    const reset = () => {
        setStatus(null);
        setAudioUrl(null);
        if (previewUrlRef.current) {
            try { URL.revokeObjectURL(previewUrlRef.current); } catch { }
            previewUrlRef.current = null;
        }
        setPreviewUrl(null);
    };

    const extractFromVideoBlob = async (blob: Blob, originalName = 'video') => {
        setProcessing(true);
        setStatus('Đang xử lý...');
        try {
            const video = document.createElement('video');
            video.muted = true;
            video.playsInline = true;
            video.crossOrigin = 'anonymous';
            const objectUrl = URL.createObjectURL(blob);
            video.src = objectUrl;

            // wait for metadata
            await new Promise<void>((resolve, reject) => {
                const onLoaded = () => {
                    resolve();
                };
                const onError = () => reject(new Error('Error loading video'));
                video.addEventListener('loadedmetadata', onLoaded, { once: true });
                video.addEventListener('error', onError, { once: true });
            });

            // play (required by captureStream in many browsers)
            try {
                await video.play();
            } catch {
                // autoplay may be blocked; proceed anyway
            }

            const stream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.() as MediaStream | undefined;
            if (!stream) throw new Error('Trình duyệt không hỗ trợ captureStream');

            const audioTracks = stream.getAudioTracks();
            if (audioTracks.length === 0) throw new Error('Video không chứa track âm thanh');

            const audioStream = new MediaStream(audioTracks);

            const mimeType = 'audio/webm';
            const recorder = new MediaRecorder(audioStream, { mimeType });
            const chunks: BlobPart[] = [];
            recorder.ondataavailable = (e: BlobEvent) => {
                if (e.data && e.data.size) chunks.push(e.data);
            };

            const stopped = new Promise<void>((resolve) => {
                recorder.onstop = () => resolve();
            });

            recorder.start();

            // stop recorder when video ends or after duration
            const stopWhenDone = () => {
                try { if (recorder.state === 'recording') recorder.stop(); } catch { }
            };

            video.addEventListener('ended', () => stopWhenDone(), { once: true });

            // fallback: stop after video.duration + 1s
            const duration = isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
            setTimeout(() => stopWhenDone(), Math.max(3000, (duration + 1) * 1000));

            await stopped;
            const audioBlob = new Blob(chunks, { type: mimeType });
            const audioObjectUrl = URL.createObjectURL(audioBlob);
            setAudioUrl(audioObjectUrl);
            setStatus(`Hoàn thành: ${originalName}`);

            // cleanup
            video.pause();
            video.src = '';
            URL.revokeObjectURL(objectUrl);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            setStatus(msg || 'Lỗi khi trích xuất âm thanh');
        } finally {
            setProcessing(false);
        }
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
        // Use server-side ffmpeg conversion to MP3 for faster, reliable output
        setAudioUrl(null);
        setStatus(null);
        setProcessing(true);
        try {
            if (mode === 'file') {
                if (!file) return setStatus('Vui lòng chọn file video');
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
                if (!videoUrl) return setStatus('Vui lòng nhập URL video');
                setStatus('Đang gửi yêu cầu chuyển đổi...');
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
        <div>
            <NotifiMMO />
            <HeaderMMO />
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-4">TẢI AUDIO TỪ VIDEO</h1>

                <div className="mb-4">
                    <label className="mr-4">
                        <input type="radio" checked={mode === 'file'} onChange={() => setMode('file')} /> Tải từ máy
                    </label>
                    <label>
                        <input type="radio" checked={mode === 'url'} onChange={() => setMode('url')} className="ml-4" /> Tải từ link
                    </label>
                </div>

                {mode === 'file' ? (
                    <div className="mb-4">
                        <input key={mode} ref={fileInputRef} type="file" accept="video/*" onChange={handleFileChange} />
                        {file && <div className="mt-2">Chọn: {file.name} ({Math.round(file.size / 1024)} KB)</div>}
                        {previewUrl && (
                            <div className="mt-4">
                                <p className="font-medium">Xem trước video đã chọn</p>
                                <video controls src={previewUrl} className="mt-2 w-full max-w-md" />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="mb-4">
                        <div className="flex gap-2">
                            <input className="flex-1 p-2 border rounded" placeholder="https://..." value={videoUrl} onChange={e => setVideoUrl(e.target.value)} />
                            <button className="px-3 py-2 border rounded" onClick={() => setPreviewUrl(videoUrl)}>Xem trước</button>
                        </div>
                        {previewUrl && (
                            <div className="mt-4">
                                <p className="font-medium">Xem trước video từ link</p>
                                <video controls src={previewUrl} className="mt-2 w-full max-w-md" />
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50" onClick={handleConvert} disabled={processing}>
                        {processing ? 'Đang xử lý...' : 'Chuyển đổi'}
                    </button>
                    <button className="px-4 py-2 border rounded" onClick={() => { if (fileInputRef.current) fileInputRef.current.value = ''; setFile(null); setVideoUrl(''); reset(); }}>
                        Đặt lại
                    </button>
                </div>

                {status && <div className="mt-4 text-sm">{status}</div>}

                {audioUrl && (
                    <div className="mt-4">
                        <p className="font-medium">Xem trước / Tải xuống</p>
                        <audio controls src={audioUrl} className="mt-2" />
                        <div className="mt-2">
                            <a className="text-blue-600 underline" href={audioUrl} download={(file?.name ?? 'extracted').replace(/\.[^/.]+$/, '') + '.webm'}>Tải file âm thanh (.webm)</a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
export default AudioExtraction;