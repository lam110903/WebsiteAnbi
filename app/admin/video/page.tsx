'use client';
import React, { useEffect, useState } from 'react';
import { Trash2, Plus, Edit2, X } from 'lucide-react';

interface Product {
    _id: string;
    name: string;
    image?: string;
}

interface Video {
    _id: string;
    title: string;
    youtubeLink: string;
    channelName: string;
    channelUrl: string;
    productIds: string[];
    createdAt: string;
}

function AdminVideoPage() {
    const [videos, setVideos] = useState<Video[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form states
    const [title, setTitle] = useState('');
    const [youtubeLink, setYoutubeLink] = useState('');
    const [channelName, setChannelName] = useState('');
    const [channelUrl, setChannelUrl] = useState('');
    const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
    const [formLoading, setFormLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch videos and products
    useEffect(() => {
        fetchVideos();
        fetchProducts();
    }, []);

    const fetchVideos = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/admin/videos');
            if (res.ok) {
                const data = await res.json();
                setVideos(data.data || []);
            }
        } catch (err) {
            console.error('Error fetching videos:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const res = await fetch('/api/admin/products');
            if (res.ok) {
                const data = await res.json();
                const prods = Array.isArray(data) ? data : data.products || data.data || [];
                setProducts(prods);
            }
        } catch (err) {
            console.error('Error fetching products:', err);
        }
    };

    const extractYouTubeId = (link: string) => {
        // Support: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID
        const regex = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        const match = link.match(regex);
        return match ? match[1] : null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!youtubeLink?.trim()) {
            setError('Vui lòng nhập link YouTube');
            return;
        }

        const youtubeId = extractYouTubeId(youtubeLink);
        if (!youtubeId) {
            setError('Link YouTube không hợp lệ');
            return;
        }

        try {
            setFormLoading(true);
            const url = editingId ? `/api/admin/videos/${editingId}` : '/api/admin/videos';
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title?.trim() || 'Video từ YouTube',
                    youtubeLink: youtubeLink?.trim() || '',
                    channelName: channelName?.trim() || '',
                    channelUrl: channelUrl?.trim() || '',
                    productIds: selectedProducts,
                }),
            });

            const responseData = await res.json();

            if (res.ok) {
                setSuccess(editingId ? 'Cập nhật video thành công!' : 'Thêm video thành công!');
                setTitle('');
                setYoutubeLink('');
                setChannelName('');
                setChannelUrl('');
                setSelectedProducts([]);
                setShowForm(false);
                setEditingId(null);
                fetchVideos();
            } else {
                setError(responseData.error || 'Có lỗi khi lưu video');
                console.log('Response status:', res.status);
                console.log('Response data:', responseData);
            }
        } catch (err) {
            setError('Có lỗi xảy ra: ' + (err instanceof Error ? err.message : ''));
            console.error('Fetch error:', err);
        } finally {
            setFormLoading(false);
        }
    };

    const handleEdit = (video: Video) => {
        setTitle(video.title);
        setYoutubeLink(video.youtubeLink);
        setChannelName(video.channelName);
        setChannelUrl(video.channelUrl);
        setSelectedProducts(video.productIds);
        setEditingId(video._id);
        setShowForm(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bạn chắc chắn muốn xóa video này?')) return;

        try {
            const res = await fetch(`/api/admin/videos/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setSuccess('Xóa video thành công!');
                fetchVideos();
            }
        } catch (err) {
            setError('Có lỗi khi xóa video');
        }
    };

    const toggleProduct = (productId: string) => {
        setSelectedProducts(prev =>
            prev.includes(productId)
                ? prev.filter(id => id !== productId)
                : [...prev, productId]
        );
    };

    const getYouTubeEmbedUrl = (link: string) => {
        const id = extractYouTubeId(link);
        return id ? `https://www.youtube.com/embed/${id}` : '';
    };

    return (
        <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Quản Lý Video</h1>
                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            setEditingId(null);
                            setTitle('');
                            setYoutubeLink('');
                            setSelectedProducts([]);
                        }}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition"
                    >
                        <Plus className="w-5 h-5" />
                        Thêm Video
                    </button>
                </div>

                {/* Messages */}
                {error && (
                    <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
                        {success}
                    </div>
                )}

                {/* Form */}
                {showForm && (
                    <div className="bg-white rounded-lg shadow-md p-4 md:p-6 mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">
                                {editingId ? 'Cập Nhật Video' : 'Thêm Video Mới'}
                            </h2>
                            <button
                                onClick={() => {
                                    setShowForm(false);
                                    setEditingId(null);
                                }}
                                className="text-gray-500 hover:text-gray-700"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            {/* Title */}
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Tiêu Đề Video <span className="text-gray-500">(Tùy chọn)</span>
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                                    placeholder="Để trống để sử dụng tiêu đề từ YouTube"
                                />
                            </div>

                            {/* YouTube Link */}
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Link YouTube
                                </label>
                                <input
                                    type="text"
                                    value={youtubeLink}
                                    onChange={(e) => setYoutubeLink(e.target.value)}
                                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                                    placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/... hoặc https://youtube.com/shorts/..."
                                />
                                {youtubeLink && extractYouTubeId(youtubeLink) && (
                                    <div className="mt-4">
                                        <p className="text-sm text-gray-600 mb-2">Xem trước:</p>
                                        <iframe
                                            width="100%"
                                            height="250"
                                            src={getYouTubeEmbedUrl(youtubeLink)}
                                            frameBorder="0"
                                            allowFullScreen
                                            className="rounded-lg"
                                        ></iframe>
                                    </div>
                                )}
                            </div>

                            {/* Channel Name */}
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Tên Kênh YouTube
                                </label>
                                <input
                                    type="text"
                                    value={channelName}
                                    onChange={(e) => setChannelName(e.target.value)}
                                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                                    placeholder="VD: CellphoneS"
                                />
                            </div>

                            {/* Channel URL */}
                            <div className="mb-4">
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Link Kênh YouTube (Subscribe)
                                </label>
                                <input
                                    type="text"
                                    value={channelUrl}
                                    onChange={(e) => setChannelUrl(e.target.value)}
                                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
                                    placeholder="https://www.youtube.com/@ChannelName"
                                />
                            </div>

                            {/* Products Selection */}
                            <div className="mb-6">
                                <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Chọn Sản Phẩm Liên Quan
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4">
                                    {products.length === 0 ? (
                                        <p className="text-gray-500">Không có sản phẩm</p>
                                    ) : (
                                        products.map((product) => (
                                            <label
                                                key={product._id}
                                                className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 p-2 rounded"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedProducts.includes(product._id)}
                                                    onChange={() => toggleProduct(product._id)}
                                                    className="w-4 h-4 rounded"
                                                />
                                                <span className="text-sm text-gray-700">{product.name}</span>
                                            </label>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Buttons */}
                            <div className="flex gap-3">
                                <button
                                    type="submit"
                                    disabled={formLoading}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-semibold transition"
                                >
                                    {formLoading ? 'Đang lưu...' : editingId ? 'Cập Nhật' : 'Thêm'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingId(null);
                                    }}
                                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 px-4 py-2 rounded-lg font-semibold transition"
                                >
                                    Hủy
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Videos List */}
                {loading ? (
                    <div className="text-center py-20">
                        <div className="inline-block animate-spin">⏳</div>
                        <p className="text-gray-600">Đang tải...</p>
                    </div>
                ) : videos.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-lg shadow-md">
                        <p className="text-gray-600 text-lg">Chưa có video nào. Hãy thêm video mới!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {videos.map((video) => (
                            <div key={video._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                                {/* Video Thumbnail */}
                                <div className="relative bg-black h-40">
                                    <iframe
                                        width="100%"
                                        height="100%"
                                        src={getYouTubeEmbedUrl(video.youtubeLink)}
                                        frameBorder="0"
                                        allowFullScreen
                                        className="w-full h-full"
                                    ></iframe>
                                </div>

                                {/* Content */}
                                <div className="p-4">
                                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">{video.title}</h3>

                                    {/* Products */}
                                    {video.productIds.length > 0 && (
                                        <div className="mb-3">
                                            <p className="text-xs font-semibold text-gray-600 mb-1">
                                                Sản phẩm liên quan: ({video.productIds.length})
                                            </p>
                                            <div className="flex flex-wrap gap-1">
                                                {video.productIds.slice(0, 3).map((productId) => {
                                                    const product = products.find(p => p._id === productId);
                                                    return product ? (
                                                        <span
                                                            key={productId}
                                                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                                                        >
                                                            {product.name.substring(0, 15)}...
                                                        </span>
                                                    ) : null;
                                                })}
                                                {video.productIds.length > 3 && (
                                                    <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">
                                                        +{video.productIds.length - 3}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Meta */}
                                    <p className="text-xs text-gray-500 mb-4">
                                        {new Date(video.createdAt).toLocaleDateString('vi-VN')}
                                    </p>

                                    {/* Actions */}
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEdit(video)}
                                            className="flex-1 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded font-semibold transition text-sm"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                            Sửa
                                        </button>
                                        <button
                                            onClick={() => handleDelete(video._id)}
                                            className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded font-semibold transition text-sm"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default AdminVideoPage;