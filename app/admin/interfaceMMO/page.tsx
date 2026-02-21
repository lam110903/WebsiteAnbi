'use client';
import React, { useEffect, useState } from 'react';
import { Trash2, Upload, Link as LinkIcon, Type, Image as ImageIcon, Loader2 } from 'lucide-react'; // Nếu bạn dùng lucide-react
import ImageMMO from '../components/interfaceMMO/ImageMMO';

type Banner = {
    _id: string;
    title?: string;
    link?: string;
    imageUrl: string;
};

export default function InterfaceMMO() {
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [link, setLink] = useState('');
    const [banners, setBanners] = useState<Banner[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchBanners();
    }, []);

    // Xử lý preview ảnh
    useEffect(() => {
        if (!file) {
            setPreview(null);
            return;
        }
        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    async function fetchBanners() {
        try {
            const res = await fetch('/api/banner-mmo');
            const json = await res.json();
            if (json.success) setBanners(json.data || []);
        } catch (err) {
            console.error(err);
        }
    }

    async function handleUpload(e: React.FormEvent) {
        e.preventDefault();
        if (!file) return alert('Vui lòng chọn ảnh');

        setLoading(true);
        try {
            const form = new FormData();
            form.append('file', file);
            form.append('title', title);
            form.append('link', link);

            const res = await fetch('/api/banner-mmo', {
                method: 'POST',
                body: form,
            });

            const json = await res.json();
            if (json.success) {
                setTitle('');
                setLink('');
                setFile(null);
                fetchBanners();
            } else {
                alert(json.error || 'Upload lỗi');
            }
        } catch (err) {
            console.error(err);
            alert('Lỗi khi upload');
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Xác nhận xóa banner này?')) return;
        try {
            const res = await fetch(`/api/banner-mmo?id=${id}`, { method: 'DELETE' });
            const json = await res.json();
            if (json.success) fetchBanners();
            else alert(json.error || 'Lỗi khi xóa');
        } catch (err) {
            console.error(err);
            alert('Lỗi khi xóa');
        }
    }

    return (
        <div className="max-w-6xl mx-auto p-6 bg-gray-50 min-h-screen">
            <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Quản lý Banner MMO</h1>
                <p className="text-gray-500">Tải lên và quản lý các biểu ngữ quảng cáo của bạn</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* CỘT TRÁI: FORM UPLOAD */}
                <div className="lg:col-span-1">
                    <form onSubmit={handleUpload} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Upload size={18} /> Thêm Banner Mới
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                                <div className="relative">
                                    <Type className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                    <input
                                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        placeholder="Nhập tiêu đề..."
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Đường dẫn (URL)</label>
                                <div className="relative">
                                    <LinkIcon className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                    <input
                                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        placeholder="https://..."
                                        value={link}
                                        onChange={e => setLink(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Hình ảnh</label>
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-400 transition-colors cursor-pointer relative">
                                    <div className="space-y-1 text-center">
                                        {preview ? (
                                            <img src={preview} alt="Preview" className="mx-auto h-32 w-full object-cover rounded-md" />
                                        ) : (
                                            <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                                        )}
                                        <div className="flex text-sm text-gray-600">
                                            <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500">
                                                <span>{file ? 'Đổi ảnh khác' : 'Chọn tệp tin'}</span>
                                                <input type="file" className="sr-only" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} />
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg transition-all flex justify-center items-center gap-2 disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
                                {loading ? 'Đang tải...' : 'Đăng Banner'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* CỘT PHẢI: DANH SÁCH */}
                <div className="lg:col-span-2">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                            <ImageIcon size={18} /> Danh sách ({banners.length})
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {banners.length === 0 && (
                                <p className="text-gray-400 italic col-span-full text-center py-10">Chưa có banner nào được tải lên.</p>
                            )}
                            {banners.map(b => (
                                <div key={b._id} className="group relative border rounded-xl overflow-hidden hover:shadow-md transition-shadow">
                                    <img
                                        src={b.imageUrl}
                                        alt={b.title}
                                        className="w-full h-40 object-cover"
                                    />
                                    <div className="p-3">
                                        <h3 className="font-bold text-gray-800 truncate">{b.title || 'Không có tiêu đề'}</h3>
                                        <p className="text-xs text-blue-500 truncate mb-2">{b.link || 'Không có link'}</p>
                                        <button
                                            onClick={() => handleDelete(b._id)}
                                            className="flex items-center gap-1 text-red-500 hover:text-white hover:bg-red-500 border border-red-500 px-2 py-1 rounded text-xs transition-all w-fit"
                                        >
                                            <Trash2 size={14} /> Xóa banner
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            <ImageMMO />
        </div>
    );
}