'use client'
import React, { useEffect, useState } from 'react';
import { FaPlus, FaTrash, FaSave } from 'react-icons/fa';

type Item = { id: string; text: string; url: string };
type Section = { id: string; title: string; items: Item[] };

function uid() {
    return Math.random().toString(36).slice(2, 9);
}

function FooterPage() {
    const [sections, setSections] = useState<Section[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetch('/api/admin/footer')
            .then((r) => r.json())
            .then((res) => {
                if (res?.data?.sections) setSections(res.data.sections);
            })
            .catch(() => { })
    }, []);

    function addSection() {
        setSections((s) => [...s, { id: uid(), title: 'Tiêu đề mới', items: [] }]);
    }

    function removeSection(id: string) {
        setSections((s) => s.filter(x => x.id !== id));
    }

    function updateSectionTitle(id: string, title: string) {
        setSections((s) => s.map(sec => sec.id === id ? { ...sec, title } : sec));
    }

    function addItem(sectionId: string) {
        const newItem: Item = { id: uid(), text: 'Mục mới', url: '#' };
        setSections((s) => s.map(sec => sec.id === sectionId ? { ...sec, items: [...sec.items, newItem] } : sec));
    }

    function updateItem(sectionId: string, itemId: string, key: 'text' | 'url', value: string) {
        setSections((s) => s.map(sec => {
            if (sec.id !== sectionId) return sec;
            return { ...sec, items: sec.items.map(it => it.id === itemId ? { ...it, [key]: value } : it) };
        }));
    }

    function removeItem(sectionId: string, itemId: string) {
        setSections((s) => s.map(sec => sec.id === sectionId ? { ...sec, items: sec.items.filter(i => i.id !== itemId) } : sec));
    }

    async function save() {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/footer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sections })
            });
            const data = await res.json();
            if (!data.ok) alert('Lưu thất bại: ' + (data.message || ''));
            else alert('Lưu thành công');
        } catch (error) {
            // log error for debugging
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore-next-line
            console.error(error);
            alert('Lưu thất bại');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="p-6 bg-white rounded-lg shadow-md max-w-5xl mx-auto">
            <div className="flex items-start justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Quản lý Footer</h2>
                    <p className="text-sm text-gray-500">Tạo các tiêu đề và gắn link cho từng mục. Nhấn Lưu để cập nhật.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={addSection} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded shadow-sm hover:opacity-95"><FaPlus /> Thêm tiêu đề</button>
                    <button onClick={save} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded shadow-sm disabled:opacity-60" disabled={loading}><FaSave /> {loading ? 'Đang lưu...' : 'Lưu'}</button>
                </div>
            </div>

            <div className="space-y-4">
                {sections.length === 0 && (
                    <div className="text-sm text-gray-500 p-4 bg-gray-50 border rounded">Chưa có tiêu đề nào. Nhấn &quot;Thêm tiêu đề&quot; để bắt đầu.</div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sections.map((sec) => (
                        <div key={sec.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4 shadow-sm">
                            <div className="flex items-start gap-3">
                                <input value={sec.title} onChange={(e) => updateSectionTitle(sec.id, e.target.value)} className="text-lg font-semibold flex-1 p-2 border rounded" />
                                <button onClick={() => removeSection(sec.id)} title="Xóa tiêu đề" className="p-2 text-red-600 rounded hover:bg-red-50"><FaTrash /></button>
                            </div>

                            <div className="mt-3 space-y-2">
                                {sec.items.map(it => (
                                    <div key={it.id} className="flex items-center gap-2">
                                        <input value={it.text} onChange={(e) => updateItem(sec.id, it.id, 'text', e.target.value)} className="flex-1 p-2 border rounded" placeholder="Tên mục" />
                                        <input value={it.url} onChange={(e) => updateItem(sec.id, it.id, 'url', e.target.value)} className="w-56 p-2 border rounded" placeholder="Link (ví dụ: /san-pham)" />
                                        <button onClick={() => removeItem(sec.id, it.id)} title="Xóa mục" className="p-2 text-red-600 rounded hover:bg-red-50"><FaTrash /></button>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4">
                                <button onClick={() => addItem(sec.id)} className="flex items-center gap-2 text-sm px-3 py-1 bg-white border rounded hover:bg-gray-100"><FaPlus /> Thêm mục</button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default FooterPage;