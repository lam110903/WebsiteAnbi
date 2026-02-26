"use client";
import React, { useEffect, useState } from "react";

const ICONS = [
    { key: 'handshake', label: 'Handshake' },
    { key: 'grid', label: 'Grid' },
    { key: 'calendar', label: 'Calendar' },
    { key: 'history', label: 'History' },
    { key: 'github', label: 'Github' },
    { key: 'chevron', label: 'Chevron' },
    { key: 'file', label: 'File' },
];

type LinkConfig = { id?: number; iconName?: string; href?: string; title?: string };

const LinkSidebar = () => {
    const [items, setItems] = useState<{ id: number; iconName: string; href: string; title?: string }[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await fetch('/api/admin/settings/sidebar-links');
                const data = await res.json();
                if (!cancelled && Array.isArray(data)) {
                    const arr = data as LinkConfig[];
                    setItems(arr.map((it, i) => ({ id: it.id ?? i + 1, iconName: it.iconName ?? 'handshake', href: it.href ?? '#', title: it.title ?? '' })));
                }
            } catch (e) {
                console.error('failed load sidebar links', e);
            } finally { if (!cancelled) setLoading(false); }
        })();
        return () => { cancelled = true; };
    }, []);

    const onChange = (idx: number, key: string, value: string) => {
        setItems(prev => prev.map((it, i) => i === idx ? { ...it, [key]: value } : it));
    };

    const addItem = () => setItems(prev => [...prev, { id: Date.now(), iconName: 'handshake', href: '#', title: '' }]);
    const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx));

    const save = async () => {
        try {
            const res = await fetch('/api/admin/settings/sidebar-links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(items) });
            if (!res.ok) throw new Error('save failed');
            alert('Lưu thành công');
        } catch (e) {
            console.error(e);
            alert('Lưu thất bại');
        }
    };

    if (loading) return <div>Đang tải...</div>;

    return (
        <div className="space-y-3">
            {items.map((it, idx) => (
                <div key={it.id} className="p-3 border rounded-lg flex gap-3 items-center">
                    <div className="w-28">
                        <select value={it.iconName} onChange={e => onChange(idx, 'iconName', e.target.value)} className="w-full p-2 border rounded">
                            {ICONS.map(ic => <option key={ic.key} value={ic.key}>{ic.label}</option>)}
                        </select>
                    </div>
                    <input value={it.title} onChange={e => onChange(idx, 'title', e.target.value)} placeholder="Tiêu đề" className="flex-1 p-2 border rounded" />
                    <input value={it.href} onChange={e => onChange(idx, 'href', e.target.value)} placeholder="/path or https://..." className="flex-1 p-2 border rounded" />
                    <div className="flex items-center gap-2">
                        <button onClick={() => removeItem(idx)} className="px-3 py-1 bg-red-500 text-white rounded">Xóa</button>
                    </div>
                </div>
            ))}
            <div className="flex gap-2">
                <button onClick={addItem} className="px-4 py-2 bg-green-500 text-white rounded">Thêm link</button>
                <button onClick={save} className="px-4 py-2 bg-indigo-600 text-white rounded">Lưu cấu hình</button>
            </div>
        </div>
    );
};

export default LinkSidebar;
