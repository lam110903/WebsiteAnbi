'use client';
import React, { useEffect, useState } from 'react';

type SiteSettings = {
    chatbotEnabled?: boolean;
    showChatBot?: boolean;
    zaloLink?: string;
    socials?: { zalo?: string } | Record<string, unknown>;
    zalo?: string;
    zaloNumber?: string;
    [key: string]: unknown;
};

type SaveResponse = Record<string, unknown>;

function IconPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [chatbotEnabled, setChatbotEnabled] = useState<boolean>(true);
    const [zaloLink, setZaloLink] = useState<string>('');
    const [status, setStatus] = useState<string | null>(null);
    const [savedMeta, setSavedMeta] = useState<Record<string, unknown> | null>(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings');
                if (!res.ok) return;
                const data = await res.json() as SiteSettings;
                if (!mounted) return;
                // prefer explicit key, fallback to other names
                const enabled = typeof data.chatbotEnabled !== 'undefined'
                    ? data.chatbotEnabled
                    : (typeof data.showChatBot !== 'undefined' ? data.showChatBot : true);
                setChatbotEnabled(Boolean(enabled));
                // load possible zalo link keys
                const socialsObj = data?.socials as Record<string, unknown> | undefined;
                const socialZalo = socialsObj && typeof socialsObj['zalo'] === 'string' ? socialsObj['zalo'] as string : undefined;
                const zalo = (data?.zaloLink)
                    || socialZalo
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
            const data = await res.json() as SaveResponse;
            if (!res.ok) {
                const rawErr = data?.error as unknown;
                const errMsg = typeof rawErr === 'string' ? rawErr : (rawErr ? String(rawErr) : 'Save failed');
                throw new Error(errMsg);
            }
            setStatus('Lưu thành công');
            setSavedMeta(data || null);
            // re-fetch current settings to reflect persisted state
            try {
                const r2 = await fetch('/api/site-settings');
                if (r2.ok) {
                    const current = await r2.json() as SiteSettings;
                    const enabled = typeof current.chatbotEnabled !== 'undefined'
                        ? current.chatbotEnabled
                        : (typeof current.showChatBot !== 'undefined' ? current.showChatBot : true);
                    setChatbotEnabled(Boolean(enabled));
                    const socialsObj2 = current?.socials as Record<string, unknown> | undefined;
                    const socialZalo2 = socialsObj2 && typeof socialsObj2['zalo'] === 'string' ? socialsObj2['zalo'] as string : undefined;
                    const zalo = (current?.zaloLink)
                        || socialZalo2
                        || current?.zalo
                        || current?.zaloNumber
                        || '';
                    setZaloLink(String(zalo || ''));
                }
            } catch (e) {
                console.error('Re-fetch after save failed', e);
            }
        } catch (err) {
            console.error(err);
            const message = err instanceof Error ? err.message : 'Lưu thất bại';
            setStatus('Lưu thất bại');
            setSavedMeta({ error: message });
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
            {savedMeta && (
                <div className="mt-2 text-sm text-gray-600">
                    <div>{'wroteTo' in savedMeta ? `Đã lưu: ${String(savedMeta['wroteTo'])}` : ('error' in savedMeta ? `Lỗi: ${String(savedMeta['error'])}` : 'Response:')}</div>
                    <pre className="text-xs mt-1 whitespace-pre-wrap">{JSON.stringify(savedMeta, null, 2)}</pre>
                </div>
            )}
        </div>
    );
}

export default IconPage;