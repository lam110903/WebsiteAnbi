'use client';
import React, { useEffect, useState } from 'react';

function IconPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [chatbotEnabled, setChatbotEnabled] = useState<boolean>(true);
    const [zaloLink, setZaloLink] = useState<string>('');
    const [status, setStatus] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
                (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json();
                if (!mounted) return;
                // prefer explicit key, fallback to other names
                const enabled = typeof data.chatbotEnabled !== 'undefined'
                    ? data.chatbotEnabled
                    : (typeof data.showChatBot !== 'undefined' ? data.showChatBot : true);
                setChatbotEnabled(Boolean(enabled));
                        // load possible zalo link keys
                        const zalo = (data?.zaloLink)
                            || (data?.socials?.zalo)
                            || data?.zalo
                            || data?.zaloNumber
                            || '';
                        setZaloLink(String(zalo || ''));
            } catch (err) {
                console.error('Load settings error', err);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

        const save = async () => {
        setSaving(true);
        setStatus(null);
        try {
            const res = await fetch('/api/site-settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chatbotEnabled, zaloLink })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Save failed');
            setStatus('Lưu thành công');
        } catch (err) {
            console.error(err);
            setStatus('Lưu thất bại');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow">
            <h1 className="text-xl font-bold mb-4">Quản lý Icon Chatbot</h1>
            {loading ? (
                <p>Đang tải...</p>
            ) : (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={chatbotEnabled}
                                onChange={(e) => setChatbotEnabled(e.target.checked)}
                                className="h-5 w-5"
                            />
                            <span>Hiển thị Chatbot trên trang</span>
                        </label>
                    </div>

                    <div className="flex items-center gap-4">
                        <label className="flex flex-col">
                            <span className="text-sm font-medium">Đường dẫn/Zalo số</span>
                            <input
                                type="text"
                                value={zaloLink}
                                onChange={(e) => setZaloLink(e.target.value)}
                                placeholder="https://zalo.me/0123456789 or 0123456789"
                                className="mt-1 px-3 py-2 border rounded w-80"
                            />
                        </label>
                        <button
                            onClick={save}
                            disabled={saving}
                            className="ml-4 px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
                        >
                            {saving ? 'Đang lưu...' : 'Lưu'}
                        </button>
                    </div>
                </div>
            )}
            {status && <p className="mt-3 text-sm">{status}</p>}
        </div>
    );
}

export default IconPage;