'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
    Star, Trash2, Eye, Plus, Search,
    MessageSquare, BarChart3, X,
    ExternalLink, Calendar, Upload, PlusCircle, CheckCircle
} from 'lucide-react';

interface Review {
    _id: string;
    productId: string;
    productName?: string;
    rating: number;
    comment: string;
    images: string[];
    email?: string;
    photoURL?: string;
    displayName?: string;
    createdAt?: string;
}

interface Product { _id: string; name: string }

export default function AdminEvaluate() {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedReview, setSelectedReview] = useState<Review | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAdd, setShowAdd] = useState(false);
    const [fakeReview, setFakeReview] = useState({
        productId: '',
        productName: '',
        displayName: '',
        email: '',
        rating: 5,
        comment: '',
        images: '',
        photoURL: '', // Thêm trường avatar
    });
    const [productList, setProductList] = useState<Product[]>([]);

    useEffect(() => {
        const fetchReviews = async () => {
            setLoading(true);
            try {
                const res = await fetch('/api/reviews');
                const data = await res.json();
                setReviews(data.reviews || []);
            } catch {
                setReviews([]);
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, []);

    useEffect(() => {
        // Lấy danh sách sản phẩm (id, name) từ API admin
        const fetchProducts = async () => {
            try {
                const res = await fetch('/api/admin/products');
                const data = await res.json();
                if (Array.isArray(data.data) && data.data.length > 0) {
                    setProductList(data.data.map((p: Product) => ({ _id: p._id, name: p.name })));
                } else {
                    setProductList([]);
                }
            } catch {
                setProductList([]);
            }
        };
        fetchProducts();
    }, []);

    const handleDelete = async (id: string) => {
        if (!window.confirm('Hành động này không thể hoàn tác. Bạn chắc chắn chứ?')) return;
        try {
            await fetch(`/api/reviews?id=${id}`, { method: 'DELETE' });
            setReviews((prev) => prev.filter(r => r._id !== id));
        } catch (error) {
            alert("Lỗi khi xóa đánh giá");
        }
    };

    // --- Thống kê thông minh ---
    const productStats = useMemo(() => {
        const stats: Record<string, { name: string, count: number, totalStars: number }> = {};
        reviews.forEach(r => {
            const key = r.productName || r.productId;
            if (!stats[key]) stats[key] = { name: key, count: 0, totalStars: 0 };
            stats[key].count++;
            stats[key].totalStars += r.rating;
        });
        return Object.values(stats).sort((a, b) => b.count - a.count);
    }, [reviews]);

    const filteredReviews = reviews.filter(r =>
        r.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.comment.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const averageRating = reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
        : '0.0';

    // Thêm đánh giá ảo
    const handleAddFakeReview = async (e: React.FormEvent) => {
        e.preventDefault();
        const body = {
            productId: fakeReview.productId,
            productName: fakeReview.productName,
            displayName: fakeReview.displayName,
            email: fakeReview.email,
            rating: Number(fakeReview.rating),
            comment: fakeReview.comment,
            images: fakeReview.images.split(',').map(s => s.trim()).filter(Boolean),
            photoURL: fakeReview.photoURL,
        };
        const res = await fetch('/api/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (res.ok) {
            const data = await res.json();
            setReviews(prev => [data.review, ...prev]);
            // notify telegram (server-side will use env vars)
            try {
                await fetch('/api/telegram-evaluate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ review: data.review }),
                });
            } catch (err) {
                console.error('Telegram notify failed', err);
            }
            setShowAdd(false);
            setFakeReview({ productId: '', productName: '', displayName: '', email: '', rating: 5, comment: '', images: '', photoURL: '' });
        } else {
            alert('Thêm đánh giá thất bại');
        }
    };

    // Thêm upload ảnh Cloudinary cho đánh giá ảo
    const handleFakeImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const uploaded: string[] = [];
        for (let i = 0; i < files.length; i++) {
            const formData = new FormData();
            formData.append('file', files[i]);
            const res = await fetch('/api/cloudinary-upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (data.url) uploaded.push(data.url);
        }
        setFakeReview(f => ({ ...f, images: (f.images ? f.images + ',' : '') + uploaded.join(',') }));
    };

    // Thêm upload avatar cho đánh giá ảo
    const handleFakeAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const formData = new FormData();
        formData.append('file', files[0]);
        const res = await fetch('/api/cloudinary-upload', {
            method: 'POST',
            body: formData,
        });
        const data = await res.json();
        if (data.url) setFakeReview(f => ({ ...f, photoURL: data.url }));
    };

    return (
        <div className="p-4 md:p-8 bg-slate-50 min-h-screen font-sans text-slate-900">

            {/* Header & Stats Cards */}
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black flex items-center gap-2 text-slate-800">
                            <MessageSquare className="w-8 h-8 text-blue-600" /> Quản lý Đánh giá
                        </h1>
                        <p className="text-slate-500 text-sm">Theo dõi và kiểm duyệt phản hồi từ khách hàng</p>
                    </div>
                    <button
                        onClick={() => setShowAdd(true)}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-100 active:scale-95"
                    >
                        <Plus className="w-5 h-5" /> Thêm đánh giá ảo
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                            <MessageSquare className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500">Tổng số lượng</p>
                            <p className="text-2xl font-black">{reviews.length}</p>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center text-yellow-600">
                            <Star className="w-6 h-6 fill-yellow-500" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500">Điểm trung bình</p>
                            <p className="text-2xl font-black">{averageRating} / 5.0</p>
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
                            <BarChart3 className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500">Sản phẩm có đánh giá</p>
                            <p className="text-2xl font-black">{productStats.length}</p>
                        </div>
                    </div>
                </div>

                {/* Product Breakdown Cards */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="p-4 bg-slate-50/50 border-b border-slate-200 font-bold text-sm text-slate-600 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" /> THỐNG KÊ THEO SẢN PHẨM
                    </div>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {productStats.map((p) => (
                            <div key={p.name} className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex flex-col gap-1">
                                <span className="font-bold text-slate-800 line-clamp-1">{p.name}</span>
                                <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded-md border">{p.count} lượt</span>
                                    <div className="flex items-center gap-1 text-yellow-600 font-bold">
                                        {(p.totalStars / p.count).toFixed(1)} <Star className="w-3 h-3 fill-yellow-500" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Main Table Section */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <h3 className="font-bold text-lg">Danh sách chi tiết</h3>
                        <div className="relative w-full md:w-80">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Tìm tên khách, sản phẩm, nội dung..."
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 text-slate-500 text-xs uppercase tracking-wider">
                                    <th className="p-4 font-bold border-b border-slate-100">Khách hàng</th>
                                    <th className="p-4 font-bold border-b border-slate-100">Sản phẩm</th>
                                    <th className="p-4 font-bold border-b border-slate-100">Đánh giá</th>
                                    <th className="p-4 font-bold border-b border-slate-100">Nội dung</th>
                                    <th className="p-4 font-bold border-b border-slate-100">Hình ảnh</th>
                                    <th className="p-4 font-bold border-b border-slate-100 text-center">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-slate-400 animate-pulse font-medium">Đang tải dữ liệu...</td></tr>
                                ) : filteredReviews.length === 0 ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-slate-400 font-medium">Không tìm thấy đánh giá nào</td></tr>
                                ) : (
                                    filteredReviews.map((r) => (
                                        <tr key={r._id} className="hover:bg-slate-50/80 transition-colors group">
                                            <td className="p-4">
                                                <div className="flex items-center gap-3">
                                                    <img
                                                        src={r.photoURL || `https://ui-avatars.com/api/?name=${r.displayName || 'U'}&background=random`}
                                                        className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                                        alt={`Avatar của ${r.displayName || 'U'}`}
                                                    />
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-800 text-sm">{r.displayName || 'Ẩn danh'}</span>
                                                        <span className="text-xs text-slate-500 line-clamp-1">{r.email || 'N/A'}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer flex items-center gap-1 line-clamp-1">
                                                    {r.productName || 'N/A'} <ExternalLink className="w-3 h-3" />
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center bg-yellow-50 w-fit px-2 py-1 rounded-lg border border-yellow-100">
                                                    <span className="text-yellow-700 font-bold text-sm mr-1">{r.rating}</span>
                                                    <Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <p className="text-sm text-slate-600 line-clamp-2 max-w-[200px]">{r.comment}</p>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex -space-x-3 overflow-hidden">
                                                    {r.images?.slice(0, 3).map((img, idx) => (
                                                        <img
                                                            key={idx} src={img}
                                                            className="w-8 h-8 rounded-lg border-2 border-white object-cover shadow-sm inline-block"
                                                            alt={`Hình ảnh đánh giá ${idx + 1}`}
                                                        />
                                                    ))}
                                                    {r.images?.length > 3 && (
                                                        <div className="w-8 h-8 rounded-lg bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-500 shadow-sm">
                                                            +{r.images.length - 3}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all"
                                                        onClick={() => setSelectedReview(r)}
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"
                                                        onClick={() => handleDelete(r._id)}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modern Modal: Review Detail */}
            {selectedReview && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in" onClick={() => setSelectedReview(null)} />
                    <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-black text-xl text-slate-800">Chi tiết nhận xét</h3>
                            <button onClick={() => setSelectedReview(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-8 space-y-6">
                            <div className="flex items-center gap-4">
                                <img src={selectedReview.photoURL || `https://ui-avatars.com/api/?name=${selectedReview.displayName}`} className="w-16 h-16 rounded-2xl object-cover" alt={`Avatar của ${selectedReview.displayName}`} />
                                <div>
                                    <h4 className="font-bold text-lg leading-none mb-1">{selectedReview.displayName}</h4>
                                    <p className="text-slate-500 text-sm">{selectedReview.email}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <span className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-tighter">Sản phẩm</span>
                                    <span className="font-bold text-slate-700 text-sm line-clamp-1">{selectedReview.productName}</span>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <span className="block text-xs font-bold text-slate-400 mb-1 uppercase tracking-tighter">Ngày tạo</span>
                                    <span className="font-bold text-slate-700 text-sm flex items-center gap-1">
                                        <Calendar className="w-3 h-3" /> {new Date(selectedReview.createdAt || '').toLocaleDateString('vi-VN')}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <span className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-tighter">Nội dung đánh giá</span>
                                <div className="p-4 bg-blue-50/50 text-slate-700 rounded-2xl border border-blue-100 italic">
                                    {selectedReview.comment}
                                </div>
                            </div>

                            <div>
                                <span className="block text-xs font-bold text-slate-400 mb-2 uppercase tracking-tighter">Hình ảnh đính kèm ({selectedReview.images?.length || 0})</span>
                                <div className="flex gap-2 flex-wrap">
                                    {selectedReview.images?.map((img, idx) => (
                                        <img key={idx} src={img} className="w-20 h-20 object-cover rounded-xl border border-slate-200 shadow-sm hover:scale-105 transition-transform" alt={`Hình ảnh đính kèm ${idx + 1}`} />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setSelectedReview(null)}
                                className="px-8 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-black transition-all shadow-md active:scale-95"
                            >
                                Đóng lại
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal thêm đánh giá ảo */}
            {showAdd && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in" onClick={() => setShowAdd(false)} />
                    <form onSubmit={handleAddFakeReview} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-black text-xl text-slate-800">Thêm đánh giá ảo</h3>
                            <button type="button" onClick={() => setShowAdd(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-8 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">Sản phẩm</label>
                                <select required className="w-full border rounded-lg px-3 py-2" value={fakeReview.productId} onChange={e => {
                                    const selected = productList.find((p) => p._id.toString() === e.target.value);
                                    setFakeReview(f => ({ ...f, productId: e.target.value, productName: selected?.name || '' }));
                                }}>
                                    <option value="">-- Chọn sản phẩm --</option>
                                    {productList.map((p) => (
                                        <option key={p._id.toString()} value={p._id.toString()}>{p.name.toString()}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Hàng 1: Sản phẩm và Người đánh giá */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Sản phẩm mục tiêu</label>
                                    <select
                                        required
                                        className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm font-bold transition-all outline-none"
                                        value={fakeReview.productName}
                                        onChange={e => setFakeReview(f => ({ ...f, productName: e.target.value }))}
                                    >
                                        <option value="">-- Chọn sản phẩm --</option>
                                        {productList.map(p => <option key={p._id.toString()} value={p.name.toString()}>{p.name.toString()}</option>)}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Tên khách hàng ảo</label>
                                    <input
                                        required
                                        placeholder="Nhập tên khách hàng..."
                                        className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm font-bold transition-all outline-none"
                                        value={fakeReview.displayName}
                                        onChange={e => setFakeReview(f => ({ ...f, displayName: e.target.value }))}
                                    />
                                </div>
                            </div>

                            {/* Hàng 2: Email và Số sao */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Email (Không bắt buộc)</label>
                                    <input
                                        type="email"
                                        placeholder="khachhang@gmail.com"
                                        className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm font-medium transition-all outline-none"
                                        value={fakeReview.email}
                                        onChange={e => setFakeReview(f => ({ ...f, email: e.target.value }))}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Xếp hạng sao</label>
                                    <div className="flex gap-2 bg-slate-50 p-2 rounded-2xl w-fit border border-slate-100 shadow-inner">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setFakeReview(f => ({ ...f, rating: star }))}
                                                className={`p-1.5 rounded-xl transition-all ${fakeReview.rating >= star ? 'text-yellow-400 scale-110' : 'text-slate-200'}`}
                                            >
                                                <Star className={`w-6 h-6 ${fakeReview.rating >= star ? 'fill-current' : ''}`} />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Nội dung đánh giá */}
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Nội dung nhận xét</label>
                                <textarea
                                    required
                                    rows={3}
                                    placeholder="Nội dung đánh giá nên tự nhiên, có cả ưu và nhược điểm..."
                                    className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm font-medium transition-all outline-none resize-none shadow-inner"
                                    value={fakeReview.comment}
                                    onChange={e => setFakeReview(f => ({ ...f, comment: e.target.value }))}
                                />
                            </div>

                            {/* Quản lý hình ảnh */}
                            <div className="space-y-3">
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex justify-between">
                                    Hình ảnh đính kèm
                                    <span className="text-[9px] lowercase italic font-normal tracking-normal">Dán link hoặc tải file trực tiếp</span>
                                </label>

                                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                                    {/* Nút upload file chuyên nghiệp */}
                                    <label className="border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition-all aspect-square group/upload">
                                        <Upload className="w-5 h-5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                        <span className="text-[9px] font-black text-slate-400 group-hover:text-indigo-500">TẢI LÊN</span>
                                        <input type="file" multiple accept="image/*" onChange={handleFakeImageUpload} className="hidden" />
                                    </label>

                                    {/* Hiển thị ảnh preview */}
                                    {fakeReview.images && fakeReview.images.split(',').filter(Boolean).map((img, idx) => (
                                        <div key={idx} className="relative aspect-square group/img">
                                            <img src={img} alt={`Ảnh đã upload ${idx + 1}`} className="w-full h-full object-cover rounded-2xl border border-slate-100 shadow-sm" />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const links = fakeReview.images.split(',').filter(Boolean);
                                                    links.splice(idx, 1);
                                                    setFakeReview(f => ({ ...f, images: links.join(',') }));
                                                }}
                                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 shadow-lg opacity-0 group-hover/img:opacity-100 transition-opacity"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <input
                                    placeholder="Dán link ảnh thủ công (cách nhau bởi dấu phẩy)..."
                                    className="w-full bg-slate-50 border-none rounded-xl px-4 py-2 text-[10px] text-slate-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                                    value={fakeReview.images}
                                    onChange={e => setFakeReview(f => ({ ...f, images: e.target.value }))}
                                />
                            </div>

                            {/* Avatar upload section */}
                            <div className="space-y-2">
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Ảnh đại diện (avatar)</label>
                                <div className="flex items-center gap-4">
                                    {fakeReview.photoURL ? (
                                        <img src={fakeReview.photoURL} alt="avatar" className="w-12 h-12 rounded-full object-cover border" />
                                    ) : (
                                        <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-400">?</div>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleFakeAvatarUpload} />
                                </div>
                            </div>
                        </div>

                        {/* Footer chứa nút bấm */}
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                            <p className="text-[10px] text-slate-400 font-medium max-w-[200px]">
                                Mẹo: Nên tạo đánh giá 4 sao kèm hình ảnh để tăng độ tin cậy.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowAdd(false)}
                                    className="px-6 py-3 text-sm font-bold text-slate-500 hover:bg-slate-200 rounded-2xl transition-all"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-200 transition-all active:scale-95 flex items-center gap-2"
                                    style={{ minWidth: 120 }}
                                >
                                    <CheckCircle className="w-5 h-5" />
                                    Lưu đánh giá
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}