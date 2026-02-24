'use client';
import React, { useEffect, useState } from 'react';

function LayoutContact() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [form, setForm] = useState({
        companyName: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        facebook: '',
        instagram: '',
        youtube: '',
        zalo: '',
        linkedin: '',
        mapIframe: '',
    });

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await fetch('/api/site-settings/contact');
                if (!res.ok) throw new Error('Không thể tải dữ liệu');
                const data = await res.json();
                if (!mounted) return;
                setForm((prev) => ({
                    ...prev,
                    companyName: data?.companyName || data?.legal?.text || prev.companyName,
                    address: data?.legal?.address || prev.address,
                    phone: data?.support?.[0]?.value || prev.phone,
                    email: data?.support?.[1]?.value || prev.email,
                    website: data?.socials?.website || prev.website,
                    facebook: data?.socials?.facebook || prev.facebook,
                    instagram: data?.socials?.instagram || prev.instagram,
                    youtube: data?.socials?.youtube || prev.youtube,
                    zalo: data?.socials?.zalo || prev.zalo,
                    linkedin: data?.socials?.linkedin || prev.linkedin,
                    mapIframe: data?.map?.iframeSrc || prev.mapIframe,
                }));
            } catch (err) {
                console.error(err);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => { mounted = false; };
    }, []);

    const onChange = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }));

    const handleSave = async () => {
        setSaving(true);
        setStatus(null);
            try {
            const payload = {
                legal: { text: form.companyName, address: form.address },
                support: [{ label: 'Hotline', value: form.phone }, { label: 'Email', value: form.email }],
                socials: { facebook: form.facebook, instagram: form.instagram, youtube: form.youtube, linkedin: form.linkedin, zalo: form.zalo, website: form.website },
                map: { iframeSrc: form.mapIframe },
            };

            const res = await fetch('/api/site-settings/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data?.error || 'Lỗi lưu');
            setStatus('Lưu thành công');
        } catch (err: unknown) {
            console.error(err);
            setStatus('Lưu thất bại');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow">
            <h1 className="text-xl font-bold mb-4">Quản lý giao diện trang liên hệ</h1>

            {loading ? (
                <p>Đang tải...</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Tên công ty</label>
                        <input value={form.companyName} onChange={(e) => onChange('companyName', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Địa chỉ</label>
                        <input value={form.address} onChange={(e) => onChange('address', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Hotline</label>
                        <input value={form.phone} onChange={(e) => onChange('phone', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input value={form.email} onChange={(e) => onChange('email', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Website</label>
                        <input value={form.website} onChange={(e) => onChange('website', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Facebook</label>
                        <input value={form.facebook} onChange={(e) => onChange('facebook', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Instagram</label>
                        <input value={form.instagram} onChange={(e) => onChange('instagram', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Youtube</label>
                        <input value={form.youtube} onChange={(e) => onChange('youtube', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">LinkedIn</label>
                        <input value={form.linkedin} onChange={(e) => onChange('linkedin', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Zalo</label>
                        <input value={form.zalo} onChange={(e) => onChange('zalo', e.target.value)} className="w-full border rounded px-3 py-2" />
                    </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium mb-1">Bản đồ (Google Maps iframe src)</label>
                            <textarea value={form.mapIframe} onChange={(e) => onChange('mapIframe', e.target.value)} rows={3} className="w-full border rounded px-3 py-2" placeholder="Dán URL hoặc phần src của iframe Google Maps ở đây" />
                            <p className="text-xs text-gray-500 mt-1">Ví dụ: https://www.google.com/maps/embed?... hoặc dán thẳng thẻ &lt;iframe src=...&gt;</p>
                        </div>

                    <div className="md:col-span-2 flex items-center gap-3 mt-2">
                        <button onClick={handleSave} disabled={saving} className="bg-blue-600 text-white px-4 py-2 rounded">
                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                        {status && <span className="text-sm">{status}</span>}
                    </div>
                </div>
            )}
        </div>
    );
}

export default LayoutContact;