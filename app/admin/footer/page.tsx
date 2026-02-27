'use client'
import React, { useEffect, useState } from 'react';
import { FaPlus, FaTrash, FaSave } from 'react-icons/fa';
import Image from 'next/image';
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";

type Item = { id: string; text: string; url: string };
type Section = { id: string; title: string; items: Item[] };

function uid() {
    return Math.random().toString(36).slice(2, 9);
}

function FooterPage() {
    const [sections, setSections] = useState<Section[]>([]);
    const [socials, setSocials] = useState({ facebook: '', instagram: '', tiktok: '', youtube: '' });
    const [certs, setCerts] = useState<{ src: string; href: string }[]>([]);
    const [support, setSupport] = useState<{ label: string; value: string; href?: string }[]>([]);
    const [legal, setLegal] = useState<{ address: string; show: boolean; text?: string }>({ address: 'TP. Hồ Chí Minh, Việt Nam', show: true, text: 'Mã số thuế: 0312345678 |\nGiấy phép ĐKKD số: 0312345678\ndo Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026' });
    const [loading, setLoading] = useState(false);
    const [savedMeta, setSavedMeta] = useState<{ wroteTo?: string; ephemeral?: boolean; message?: string } | null>(null);

    async function fetchFooter() {
        try {
            const r = await fetch('/api/admin/footer');
            const res = await r.json();
            const data = res?.data || {};
            if (data.sections) setSections(data.sections);
            if (data.socials) setSocials({
                facebook: data.socials.facebook || '',
                instagram: data.socials.instagram || '',
                tiktok: data.socials.tiktok || '',
                youtube: data.socials.youtube || ''
            });
            // support both `cert` (legacy) and `certs` (new)
            if (Array.isArray(data.certs)) {
                setCerts(data.certs.map((c: unknown) => {
                    const obj = c as Record<string, unknown>;
                    return {
                        src: typeof obj.src === 'string' ? obj.src : '',
                        href: typeof obj.href === 'string' ? obj.href : ''
                    };
                }));
            } else if (data.cert) {
                const obj = data.cert as Record<string, unknown>;
                setCerts([{ src: typeof obj.src === 'string' ? obj.src : '', href: typeof obj.href === 'string' ? obj.href : '' }]);
            }
            // support can be an array (new) or object (legacy)
            if (Array.isArray(data.support)) {
                setSupport(data.support.map((it: unknown) => {
                    const obj = it as Record<string, unknown>;
                    return {
                        label: typeof obj.label === 'string' ? obj.label : (typeof obj.hotline === 'string' ? 'Hotline' : 'Item'),
                        value: typeof obj.value === 'string' ? obj.value : (typeof obj.hotline === 'string' ? obj.hotline as string : ''),
                        href: typeof obj.href === 'string' ? obj.href : undefined
                    };
                }));
            } else if (data.support && typeof data.support === 'object') {
                const s = data.support as Record<string, unknown>;
                setSupport([
                    { label: 'Hotline', value: typeof s.hotline === 'string' ? s.hotline : '19001903', href: typeof s.hotline === 'string' ? `tel:${s.hotline}` : undefined },
                    { label: 'Email', value: typeof s.email === 'string' ? s.email : 'support@anbishop.vn', href: typeof s.email === 'string' ? `mailto:${s.email}` : undefined }
                ]);
            } else {
                setSupport([{ label: 'Hotline', value: '19001903', href: 'tel:19001903' }, { label: 'Email', value: 'support@anbishop.vn', href: 'mailto:support@anbishop.vn' }]);
            }
            if (data.legal && typeof data.legal === 'object') {
                const l = data.legal as Record<string, unknown>;
                setLegal({ address: typeof l.address === 'string' ? l.address : 'TP. Hồ Chí Minh, Việt Nam', show: typeof l.show === 'boolean' ? l.show : true, text: typeof l.text === 'string' ? l.text : 'Mã số thuế: 0312345678 |\nGiấy phép ĐKKD số: 0312345678\ndo Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026' });
            }
        } catch (e) {
            console.error('Failed to load footer', e);
        }
    }

    useEffect(() => {
        fetchFooter();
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
            setSavedMeta(null);
            const res = await fetch('/api/admin/footer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sections, socials, certs, support, legal })
            });
            const data = await res.json();
            if (!data.ok) {
                setSavedMeta({ message: data.message || 'Lưu thất bại' });
                alert('Lưu thất bại: ' + (data.message || ''));
            } else {
                setSavedMeta({ wroteTo: data.wroteTo, ephemeral: data.ephemeral, message: 'Lưu thành công' });
                // refresh canonical data from server (DB or fallback) so UI reflects saved state
                await fetchFooter();
            }
            console.info('Footer save response:', data);
        } catch (error) {
            console.error(error);
            setSavedMeta({ message: 'Lưu thất bại' });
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

            {savedMeta && (
                <div className="mt-3">
                    <div className="text-sm">
                        <strong>Trạng thái:</strong> {savedMeta.message}
                        {savedMeta.wroteTo && <span className="ml-3 font-medium">(Đã ghi vào: {savedMeta.wroteTo})</span>}
                        {savedMeta.ephemeral && <span className="ml-3 text-yellow-600 font-medium">*** LƯU TẠM THỜI (KHÔNG BỀN VỮNG) ***</span>}
                    </div>
                </div>
            )}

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
            <div>
                <h4 className="text-gray-900 font-medium mb-3">Kết nối với Anbi</h4>
                <div className="flex gap-3 text-lg">
                    <a href={socials.facebook || '#'} aria-label="Facebook" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#1877F2] text-white hover:opacity-90 transition" title="Facebook" target="_blank" rel="noopener noreferrer"><FaFacebookF /></a>
                    <a href={socials.instagram || '#'} aria-label="Instagram" className="w-9 h-9 flex items-center justify-center rounded-md bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white hover:opacity-90 transition" title="Instagram" target="_blank" rel="noopener noreferrer"><FaInstagram /></a>
                    <a href={socials.tiktok || '#'} aria-label="TikTok" className="w-9 h-9 flex items-center justify-center rounded-md bg-black text-white hover:opacity-90 transition" title="TikTok" target="_blank" rel="noopener noreferrer"><FaTiktok /></a>
                    <a href={socials.youtube || '#'} aria-label="YouTube" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#FF0000] text-white hover:opacity-90 transition" title="YouTube" target="_blank" rel="noopener noreferrer"><FaYoutube /></a>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">Facebook</label>
                        <input value={socials.facebook} onChange={(e) => setSocials(s => ({ ...s, facebook: e.target.value }))} className="w-full p-2 border rounded" placeholder="https://facebook.com/yourpage" />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">Instagram</label>
                        <input value={socials.instagram} onChange={(e) => setSocials(s => ({ ...s, instagram: e.target.value }))} className="w-full p-2 border rounded" placeholder="https://instagram.com/yourpage" />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">TikTok</label>
                        <input value={socials.tiktok} onChange={(e) => setSocials(s => ({ ...s, tiktok: e.target.value }))} className="w-full p-2 border rounded" placeholder="https://tiktok.com/@yourpage" />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">YouTube</label>
                        <input value={socials.youtube} onChange={(e) => setSocials(s => ({ ...s, youtube: e.target.value }))} className="w-full p-2 border rounded" placeholder="https://youtube.com/channel/yourchannel" />
                    </div>
                </div>
                <div className="mt-4">
                    <h4 className="text-gray-900 font-medium mb-2">Tổng đài hỗ trợ</h4>
                    <div className="space-y-3">
                        {support.map((it, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <input value={it.label} onChange={(e) => setSupport(s => s.map((x, i) => i === idx ? { ...x, label: e.target.value } : x))} className="w-40 p-2 border rounded" />
                                <input value={it.value} onChange={(e) => setSupport(s => s.map((x, i) => i === idx ? { ...x, value: e.target.value } : x))} className="flex-1 p-2 border rounded" />
                                <input value={it.href || ''} onChange={(e) => setSupport(s => s.map((x, i) => i === idx ? { ...x, href: e.target.value || undefined } : x))} className="w-64 p-2 border rounded" placeholder="href (optional)" />
                                <button type="button" onClick={() => setSupport(s => s.filter((_, i) => i !== idx))} className="text-sm text-red-600 px-2 py-1 rounded hover:bg-red-50">Xóa</button>
                            </div>
                        ))}
                        <div>
                            <button type="button" onClick={() => setSupport(s => [...s, { label: 'Mục mới', value: '', href: undefined }])} className="px-3 py-1 bg-white border rounded hover:bg-gray-50">Thêm mục</button>
                        </div>
                    </div>
                </div>
                <div className="mt-4">
                    <h4 className="text-gray-900 font-medium mb-2">Thông tin pháp lý</h4>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm text-gray-600 mb-1">Địa chỉ hiển thị</label>
                            <input value={legal.address} onChange={(e) => setLegal(l => ({ ...l, address: e.target.value }))} className="w-full p-2 border rounded" placeholder="Ví dụ: TP. Hồ Chí Minh, Việt Nam" />
                        </div>
                        <div>
                            <label className="block text-sm text-gray-600 mb-1">Nội dung pháp lý (dòng / xuống dòng được giữ)</label>
                            <textarea value={legal.text} onChange={(e) => setLegal(l => ({ ...l, text: e.target.value }))} rows={4} className="w-full p-2 border rounded" />
                        </div>
                        <div className="flex items-center gap-2">
                            <input id="legal-show" type="checkbox" checked={legal.show} onChange={(e) => setLegal(l => ({ ...l, show: e.target.checked }))} className="w-4 h-4" />
                            <label htmlFor="legal-show" className="text-sm text-gray-700">Hiển thị phần pháp lý ở trang người dùng</label>
                        </div>
                    </div>
                </div>
                <div className="mt-4">
                    <h4 className="text-gray-900 font-medium mb-2">Chứng nhận</h4>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm text-gray-600 mb-1">Tải ảnh từ thiết bị (có thể chọn nhiều)</label>
                            <input type="file" accept="image/*" multiple onChange={async (e) => {
                                const files = Array.from(e.target.files || []);
                                const readPromises = files.map(file => new Promise<string>((res, rej) => {
                                    const fr = new FileReader();
                                    fr.onload = () => res(String(fr.result));
                                    fr.onerror = rej;
                                    fr.readAsDataURL(file);
                                }));
                                try {
                                    const dataUrls = await Promise.all(readPromises);
                                    setCerts(s => [...s, ...dataUrls.map(d => ({ src: d, href: '' }))]);
                                } catch (err) {
                                    console.error('Failed reading images', err);
                                }
                            }} className="w-full" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {certs.map((c, idx) => (
                                <div key={idx} className="flex items-start gap-3 border p-2 rounded">
                                    <div className="w-20 h-20 flex-shrink-0 overflow-hidden rounded">
                                        <Image src={c.src} alt={`cert-${idx}`} width={80} height={80} className="object-contain" unoptimized />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-sm text-gray-600 mb-1">Link khi click (tùy chọn)</label>
                                        <input value={c.href} onChange={(e) => setCerts(s => s.map((it, i) => i === idx ? { ...it, href: e.target.value } : it))} className="w-full p-2 border rounded" placeholder="https://..." />
                                        <div className="mt-2 text-right">
                                            <button type="button" onClick={() => setCerts(s => s.filter((_, i) => i !== idx))} className="text-sm text-red-600 px-2 py-1 rounded hover:bg-red-50">Xóa</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FooterPage;