"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';

declare global {
    interface Window {
        FB?: {
            XFBML?: {
                parse?: () => void;
            };
        };
        fbAsyncInit?: () => void;
        tiktok?: Record<string, unknown>;
    }
}

type ProductDetail = {
    _id: string;
    name: string;
    description?: string;
    images?: string[];
    sellingPrice?: number;
    price?: number;
    isActive?: boolean;
    category?: string;
    videoUrl?: string;
};

export default function EditProductPage() {
    const params = useParams() as { id?: string };
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const id = params?.id || '';

    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [localImages, setLocalImages] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [expandDescription, setExpandDescription] = useState(false);

    const categories = [
        { value: '', label: 'Chọn danh mục' },
        { value: 'tool', label: 'Tool' },
        { value: 'service', label: 'Dịch vụ' },
        { value: 'software', label: 'Phần mềm' },
        { value: 'account', label: 'Tài khoản' },
        { value: 'course', label: 'Khóa học' },
        { value: 'other', label: 'Khác' },
    ];

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        fetch(`/api/shopmmo/products/${id}`)
            .then((r) => r.json())
            .then((b) => {
                setProduct(b.data || null);
                setLocalImages((b.data && Array.isArray(b.data.images)) ? b.data.images : []);
            })
            .catch((e) => setError(e?.message || String(e)))
            .finally(() => setLoading(false));
    }, [id]);

    // Load SDK cho các video platform
    useEffect(() => {
        if (!product?.videoUrl) return;

        // Load TikTok embed script
        if (product.videoUrl.includes('tiktok.com')) {
            const script = document.createElement('script');
            script.src = 'https://www.tiktok.com/embed.js';
            script.async = true;
            document.body.appendChild(script);
            return () => {
                if (document.body.contains(script)) {
                    document.body.removeChild(script);
                }
            };
        }

        // Load Instagram embed script
        if (product.videoUrl.includes('instagram.com')) {
            const script = document.createElement('script');
            script.src = 'https://www.instagram.com/embed.js';
            script.async = true;
            document.body.appendChild(script);
            return () => {
                if (document.body.contains(script)) {
                    document.body.removeChild(script);
                }
            };
        }

        // Load Facebook SDK
        if (product.videoUrl.includes('facebook.com') || product.videoUrl.includes('fb.watch')) {
            window.fbAsyncInit = function () {
                window.FB?.XFBML?.parse?.();
            };
            if (!window.FB) {
                const script = document.createElement('script');
                script.src = 'https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v18.0';
                script.async = true;
                script.defer = true;
                script.crossOrigin = 'anonymous';
                document.body.appendChild(script);
                return () => {
                    if (document.body.contains(script)) {
                        document.body.removeChild(script);
                    }
                };
            }
        }
    }, [product?.videoUrl]);

    if (!id) return <div className="p-6">Không có sản phẩm</div>;

    const handleSave = async () => {
        if (!product) return;
        setSaving(true);
        try {
            const body = {
                name: product.name,
                description: product.description,
                price: product.sellingPrice ?? product.price,
                isActive: !!product.isActive,
                userId: user?.uid,
            };
            const res = await fetch(`/api/shopmmo/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                router.push('/forum/manage');
            } else {
                setError(data?.error || 'Không thể lưu sản phẩm');
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Xóa sản phẩm này?')) return;
        try {
            const res = await fetch(`/api/shopmmo/products/${id}?userId=${user?.uid}`, { method: 'DELETE' });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                router.push('/forum/manage');
            } else {
                setError(data?.error || 'Không thể xóa sản phẩm');
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
        }
    };

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30 p-6">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold mb-4">Chỉnh sửa sản phẩm</h1>
                {loading ? (
                    <div>Đang tải...</div>
                ) : product ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-3">
                            <div className="text-sm font-semibold">Hình ảnh (tối đa 2)</div>
                            <div className="space-y-2">
                                {localImages.length === 0 ? (
                                    <div className="w-full h-40 rounded-lg border-dashed border-2 border-slate-200 flex flex-col items-center justify-center text-slate-400">
                                        <div>Không có tệp nào được chọn</div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-2">
                                        {localImages.map((src, i) => (
                                            <div key={src + i} className="w-full h-40 relative rounded-lg overflow-hidden">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={src} alt={`img-${i}`} className="w-full h-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => setLocalImages((prev) => prev.filter((_, idx) => idx !== i))}
                                                    className="absolute top-2 right-2 bg-white/80 hover:bg-red-500 hover:text-white text-red-500 rounded-full p-1"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="mt-2">
                                    {localImages.length < 2 && (
                                        <div className="flex items-center gap-3">
                                            <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 bg-white border rounded text-sm hover:bg-slate-50">
                                                Chọn tệp
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={async (e) => {
                                                        const file = e.target.files?.[0];
                                                        if (!file) return;
                                                        setUploading(true);
                                                        const reader = new FileReader();
                                                        reader.readAsDataURL(file);
                                                        reader.onloadend = async () => {
                                                            try {
                                                                const base64String = reader.result as string;
                                                                const res = await fetch('/api/upload-image', {
                                                                    method: 'POST',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ image: base64String, folder: 'shopmmo' }),
                                                                });
                                                                const j = await res.json();
                                                                if (j.success && j.url) {
                                                                    setLocalImages((prev) => [...prev, j.url].slice(0, 2));
                                                                } else {
                                                                    alert(j.error || 'Lỗi upload ảnh');
                                                                }
                                                            } catch (err) {
                                                                alert(err instanceof Error ? err.message : String(err));
                                                            } finally {
                                                                setUploading(false);
                                                            }
                                                        };
                                                    }}
                                                    className="hidden"
                                                />
                                            </label>
                                            {uploading && <div className="text-sm text-blue-600">Đang upload...</div>}
                                            <div className="text-sm text-slate-500">{localImages.length === 0 ? 'Không có tệp nào được chọn' : `${localImages.length} tệp đã chọn`}</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block font-semibold">Tên sản phẩm <span className="text-red-500">*</span></label>
                            <input value={product.name} onChange={(e) => setProduct({ ...product, name: e.target.value })} className="w-full border rounded px-3 py-2 mb-3" />

                            <label className="block font-semibold">Danh mục <span className="text-red-500">*</span></label>
                            <select value={product.category || ''} onChange={(e) => setProduct({ ...product, category: e.target.value })} className="w-full border rounded px-3 py-2 mb-3">
                                {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                            </select>

                            <label className="block font-semibold">Giá bán <span className="text-red-500">*</span></label>
                            <input value={String(product.sellingPrice ?? product.price ?? '')} onChange={(e) => setProduct({ ...product, sellingPrice: Number(e.target.value) })} type="number" className="w-full border rounded px-3 py-2 mb-3" />

                            <label className="block font-semibold">Mô tả</label>
                            <textarea value={product.description || ''} onChange={(e) => setProduct({ ...product, description: e.target.value })} className="w-full border rounded px-3 py-2 mb-3" rows={6} />

                            <label className="block font-semibold">Link video (nếu có)</label>
                            <input value={product.videoUrl || ''} onChange={(e) => setProduct({ ...product, videoUrl: e.target.value })} className="w-full border rounded px-3 py-2 mb-3" />

                            {/* Video preview */}
                            {product.videoUrl && (
                                <div className="mb-4 bg-white rounded-lg p-4 border border-orange-100">
                                    <h3 className="font-semibold text-slate-900 mb-3">🎥 Xem trước video</h3>
                                    {product.videoUrl.includes('tiktok.com') || product.videoUrl.includes('vm.tiktok.com') || product.videoUrl.includes('vt.tiktok.com') ? (
                                        <div className="rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center min-h-80" suppressHydrationWarning>
                                            {React.createElement('tiktok-embed', { href: product.videoUrl }, null) as React.ReactElement}
                                        </div>
                                    ) : product.videoUrl.includes('instagram.com') ? (
                                        <div className="rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center min-h-80 p-4">
                                            <iframe
                                                src={`https://www.instagram.com/p/${product.videoUrl.match(/\/p\/([A-Za-z0-9_-]+)/)?.[1]}/embed`}
                                                width="100%"
                                                height="500"
                                                frameBorder="0"
                                                scrolling="no"
                                                allowTransparency
                                            ></iframe>
                                        </div>
                                    ) : product.videoUrl.includes('facebook.com') || product.videoUrl.includes('fb.watch') ? (
                                        <div className="rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center min-h-80">
                                            <iframe
                                                src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(product.videoUrl)}&show_text=false&appId=`}
                                                width="100%"
                                                height="500"
                                                frameBorder="0"
                                                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                                                allowFullScreen
                                            ></iframe>
                                        </div>
                                    ) : (
                                        <div className="rounded-xl overflow-hidden aspect-video bg-slate-900">
                                            <iframe
                                                className="w-full h-full"
                                                src={product.videoUrl}
                                                title="video"
                                                frameBorder="0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                                                allowFullScreen
                                            />
                                        </div>
                                    )}
                                </div>
                            )}

                            {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-red-700">{error}</div>}

                            {success && (
                                <div className="mb-3 rounded-lg bg-green-50 p-3 text-green-700 flex items-center gap-2">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    Sản phẩm của bạn đã được đăng thành công!
                                </div>
                            )}

                            <div className="flex gap-2">
                                <button onClick={() => router.push('/forum/manage')} className="px-4 py-2 rounded border">Quay lại</button>
                                <button
                                    onClick={async () => {
                                        // validation
                                        if (!product.name?.trim()) return setError('Vui lòng nhập tên sản phẩm');
                                        if (!product.category) return setError('Vui lòng chọn danh mục');
                                        if (!String(product.sellingPrice ?? product.price ?? '').trim()) return setError('Vui lòng nhập giá bán');
                                        setError(null);
                                        setSaving(true);
                                        try {
                                            const body = {
                                                name: product.name,
                                                description: product.description,
                                                category: product.category,
                                                images: localImages,
                                                videoUrl: product.videoUrl,
                                                price: product.sellingPrice ?? product.price,
                                                isActive: !!product.isActive,
                                                userId: user?.uid,
                                            };
                                            const res = await fetch(`/api/shopmmo/products/${id}`, {
                                                method: 'PUT',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify(body),
                                            });
                                            const data = await res.json().catch(() => ({}));
                                            if (res.ok) {
                                                setSuccess(true);
                                                setError(null);
                                                // Auto redirect after 2 seconds
                                                setTimeout(() => {
                                                    router.push('/forum/manage');
                                                }, 2000);
                                            } else {
                                                setError(data?.error || 'Không thể lưu sản phẩm');
                                            }
                                        } catch (e) {
                                            setError(e instanceof Error ? e.message : String(e));
                                        } finally {
                                            setSaving(false);
                                        }
                                    }}
                                    disabled={saving}
                                    className="px-4 py-2 rounded bg-orange-500 text-white"
                                >
                                    {saving ? 'Đang lưu...' : 'Lưu'}
                                </button>
                                <button onClick={handleDelete} className="px-4 py-2 rounded border text-red-600">Xóa</button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div>Không tìm thấy sản phẩm</div>
                )}
            </div>
        </div>
    );
}
