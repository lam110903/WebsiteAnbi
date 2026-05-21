'use client';
import React, { useState } from 'react';

export default function ClipScriptPage() {
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [transcript, setTranscript] = useState('');

    async function generate() {
        setError(null);
        setTranscript('');
        if (!url) {
            setError('Vui lòng nhập link video.');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch('/api/clip-script/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url }),
            });
            const rawResponse = await res.text();
            let data: { text?: string; error?: string } = {};

            try {
                data = rawResponse ? JSON.parse(rawResponse) : {};
            } catch {
                data = { error: rawResponse };
            }

            if (!res.ok) {
                throw new Error(data.error || rawResponse || 'Lỗi khi lấy script');
            }

            setTranscript(data.text || 'Không có transcript nào.');
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : String(e);
            setError(msg || 'Lỗi không xác định');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="p-6 max-w-3xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">Clip Script</h1>

            <label className="block mb-2">Link video (YouTube):</label>
            <div className="flex gap-2 mb-4">
                <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="flex-1 border p-2 rounded"
                />
                <button
                    onClick={generate}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded"
                >
                    {loading ? 'Đang tạo...' : 'Tạo script'}
                </button>
            </div>

            {error && <div className="text-red-600 mb-4">{error}</div>}

            {transcript ? (
                <div className="mt-4">
                    <h2 className="font-semibold mb-2">Transcript</h2>
                    <textarea
                        readOnly
                        value={transcript}
                        rows={15}
                        className="w-full border p-2 rounded font-mono text-sm"
                    />
                    <div className="flex gap-2 mt-2">
                        <button
                            onClick={() => navigator.clipboard.writeText(transcript)}
                            className="px-3 py-1 bg-green-600 text-white rounded"
                        >
                            Sao chép
                        </button>
                        <a
                            href={`data:text/plain;charset=utf-8,${encodeURIComponent(transcript)}`}
                            download={`transcript.txt`}
                            className="px-3 py-1 bg-gray-800 text-white rounded"
                        >
                            Tải xuống
                        </a>
                    </div>
                </div>
            ) : (
                !loading && <div className="text-gray-600">Chưa có script.</div>
            )}
        </div>
    );
}