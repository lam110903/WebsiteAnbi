'use client';
import React, { useState, useEffect } from 'react';

type Slot = {
    file: File | null;
    title: string;
    link: string;
    uploading: boolean;
    uploadedId?: string;
    previewUrl?: string;
    isObjectUrl?: boolean;
    error?: string;
};

export default function ImageMMO() {
    const initialSlots: Slot[] = Array.from({ length: 4 }, () => ({ file: null, title: '', link: '', uploading: false }));
    const [slots, setSlots] = useState<Slot[]>(initialSlots);

    useEffect(() => {
        let mounted = true;
        async function loadExisting() {
            try {
                const res = await fetch('/api/image-mmo');
                const json = await res.json();
                if (mounted && json?.success && Array.isArray(json.data)) {
                    const newSlots = Array.from({ length: 4 }, () => ({ file: null, title: '', link: '', uploading: false } as Slot));
                    (json.data as unknown[]).forEach((imgRaw) => {
                        const img = imgRaw as Record<string, unknown>;
                        const slotIndex = typeof img.slotIndex === 'number' ? (img.slotIndex as number) : undefined;
                        if (slotIndex !== undefined && slotIndex >= 0 && slotIndex < 4) {
                            newSlots[slotIndex] = {
                                file: null,
                                title: typeof img.title === 'string' ? (img.title as string) : '',
                                link: typeof img.link === 'string' ? (img.link as string) : '',
                                uploading: false,
                                uploadedId: String(img._id),
                                previewUrl: String(img.imageUrl),
                                isObjectUrl: false,
                            };
                        }
                    });
                    setSlots(newSlots);
                }
            } catch (err) {
                console.error('Lỗi khi load ImageMMO:', err);
            }
        }

        loadExisting();
        return () => { mounted = false; };
    }, []);

    function setSlot(index: number, patch: Partial<Slot>) {
        setSlots(prev => prev.map((s, i) => i === index ? { ...s, ...patch } : s));
    }

    async function handleUpload(index: number) {
        const slot = slots[index];
        if (!slot.file) return setSlot(index, { error: 'Vui lòng chọn file' });

        setSlot(index, { uploading: true, error: undefined });
        try {
            const form = new FormData();
            form.append('file', slot.file);
            form.append('title', slot.title);
            form.append('link', slot.link);
            form.append('slotIndex', String(index));

            const res = await fetch('/api/image-mmo', { method: 'POST', body: form });
            const json = await res.json();
            if (json?.success && json.data) {
                const data = json.data as Record<string, unknown>;
                // revoke previous object URL if any
                const prev = slots[index]?.previewUrl;
                if (prev && prev.startsWith('blob:')) {
                    try { URL.revokeObjectURL(prev); } catch { /* ignore */ }
                }
                setSlot(index, { uploading: false, uploadedId: String(data._id), previewUrl: String(data.imageUrl), isObjectUrl: false, file: null });
            } else {
                setSlot(index, { uploading: false, error: json?.error || 'Lỗi upload' });
            }
        } catch (err) {
            console.error(err);
            setSlot(index, { uploading: false, error: 'Lỗi khi upload' });
        }
    }

    async function handleUpdate(index: number) {
        const slot = slots[index];
        if (!slot.uploadedId) return setSlot(index, { error: 'Ảnh chưa được upload' });

        setSlot(index, { uploading: true, error: undefined });
        try {
            const form = new FormData();
            form.append('id', String(slot.uploadedId));
            if (slot.file) form.append('file', slot.file);
            form.append('title', slot.title);
            form.append('link', slot.link);
            form.append('slotIndex', String(index));

            const res = await fetch('/api/image-mmo', { method: 'PUT', body: form });
            const json = await res.json();
            if (json?.success && json.data) {
                const data = json.data as Record<string, unknown>;
                // revoke previous object URL if any
                const prev = slots[index]?.previewUrl;
                if (prev && prev.startsWith('blob:')) {
                    try { URL.revokeObjectURL(prev); } catch { }
                }
                setSlot(index, { uploading: false, uploadedId: String(data._id), previewUrl: String(data.imageUrl), isObjectUrl: false, file: null });
            } else {
                setSlot(index, { uploading: false, error: json?.error || 'Lỗi cập nhật' });
            }
        } catch (err) {
            console.error(err);
            setSlot(index, { uploading: false, error: 'Lỗi khi cập nhật' });
        }
    }

    async function handleDelete(index: number) {
        const id = slots[index]?.uploadedId;
        if (!id) {
            // just clear
            setSlot(index, { file: null, previewUrl: undefined, title: '', link: '', uploading: false, uploadedId: undefined, error: undefined, isObjectUrl: false });
            return;
        }

        if (!confirm('Xác nhận xóa ảnh này?')) return;

        setSlot(index, { uploading: true, error: undefined });
        try {
            const res = await fetch(`/api/image-mmo?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
            const json = await res.json();
            if (json?.success) {
                // revoke object url if any
                const prev = slots[index]?.previewUrl;
                if (prev && prev.startsWith('blob:')) {
                    try { URL.revokeObjectURL(prev); } catch { }
                }
                setSlot(index, { file: null, previewUrl: undefined, title: '', link: '', uploading: false, uploadedId: undefined, error: undefined, isObjectUrl: false });
            } else {
                setSlot(index, { uploading: false, error: json?.error || 'Lỗi khi xóa' });
            }
        } catch (err) {
            console.error(err);
            setSlot(index, { uploading: false, error: 'Lỗi khi xóa' });
        }
    }

    function handleFileChange(index: number, file: File | null) {
        if (file) {
            const url = URL.createObjectURL(file);
            // revoke previous object URL if present
            const prev = slots[index]?.previewUrl;
            if (prev && prev.startsWith('blob:')) {
                try { URL.revokeObjectURL(prev); } catch { /* ignore */ }
            }
            setSlot(index, { file, previewUrl: url, isObjectUrl: true, error: undefined });
        } else {
            const prev = slots[index]?.previewUrl;
            if (prev && prev.startsWith('blob:')) {
                try { URL.revokeObjectURL(prev); } catch { /* ignore */ }
            }
            setSlot(index, { file: null, previewUrl: undefined, isObjectUrl: false });
        }
    }

    return (
        <div style={{ padding: 12 }}>
            <h3 className="text-lg font-medium mb-4">ImageMMO — Thêm 4 ảnh (tiêu đề + link)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                {slots.map((s, idx) => (
                    <div key={idx} style={{ border: '1px solid #e5e7eb', padding: 12, borderRadius: 8 }}>
                        <div style={{ marginBottom: 8 }}><strong>Ảnh #{idx + 1}</strong></div>

                        <div style={{ marginBottom: 8 }}>
                            <input type="file" accept="image/*" onChange={e => handleFileChange(idx, e.target.files?.[0] || null)} />
                        </div>

                        {s.previewUrl && (
                            <div style={{ marginBottom: 8 }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={s.previewUrl} alt={`preview-${idx}`} style={{ width: '100%', height: 120, objectFit: 'cover' }} />
                            </div>
                        )}

                        <div style={{ marginBottom: 8 }}>
                            <input placeholder="Tiêu đề" value={s.title} onChange={e => setSlot(idx, { title: e.target.value })} className="w-full" />
                        </div>
                        <div style={{ marginBottom: 8 }}>
                            <input placeholder="Link (http://...)" value={s.link} onChange={e => setSlot(idx, { link: e.target.value })} className="w-full" />
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                            {s.uploadedId ? (
                                <>
                                    <button onClick={() => handleUpdate(idx)} disabled={s.uploading} className="px-3 py-1 bg-green-600 text-white rounded">
                                        {s.uploading ? 'Đang lưu...' : 'Lưu'}
                                    </button>
                                    <button onClick={() => handleDelete(idx)} disabled={s.uploading} className="px-3 py-1 border rounded">
                                        Xóa
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => handleUpload(idx)} disabled={s.uploading} className="px-3 py-1 bg-blue-600 text-white rounded">
                                        {s.uploading ? 'Đang tải...' : 'Tải lên'}
                                    </button>
                                    <button onClick={() => setSlot(idx, { file: null, previewUrl: undefined, title: '', link: '', error: undefined })} className="px-3 py-1 border rounded">
                                        Xóa
                                    </button>
                                </>
                            )}
                        </div>

                        {s.error && <div style={{ color: 'red', marginTop: 8 }}>{s.error}</div>}
                        {s.uploadedId && <div style={{ color: 'green', marginTop: 8 }}>Đã upload (id: {s.uploadedId})</div>}
                    </div>
                ))}
            </div>
        </div>
    );
}