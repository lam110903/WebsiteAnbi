
"use client";
import { useState, useEffect, FormEvent } from 'react';
import { Plus, Trash2, Edit3, Save, X, MessageCircleQuestion, AlertCircle, Loader2 } from 'lucide-react';

interface FAQ {
    _id?: string;
    question: string;
    answer: string;
    createdAt?: string;
}

export default function FAQComponent() {
    // State
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [faqs, setFaqs] = useState<FAQ[]>([]);
    const [editId, setEditId] = useState<string | null>(null);
    const [editQuestion, setEditQuestion] = useState('');
    const [editAnswer, setEditAnswer] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Fetch FAQ list
    const fetchFaqs = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/faq');
            const data = await res.json();
            // Lọc chỉ lấy FAQ có _id hợp lệ
            const validFaqs = Array.isArray(data.faqs)
                ? data.faqs.filter((faq: FAQ) => typeof faq._id === 'string' && faq._id && faq._id !== 'undefined')
                : [];
            setFaqs(validFaqs);
        } catch {
            setError('Không thể tải danh sách FAQ');
        }
        setLoading(false);
    };

    useEffect(() => { fetchFaqs(); }, []);

    // Add FAQ
    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (!question.trim() || !answer.trim()) {
            setError('Vui lòng nhập đầy đủ câu hỏi và câu trả lời');
            return;
        }
        setLoading(true);
        try {
            const res = await fetch('/api/admin/faq', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, answer })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) setError(data.error || `Thêm thất bại (${res.status})`);
            else {
                setQuestion('');
                setAnswer('');
                fetchFaqs();
            }
        } catch {
            setError('Lỗi khi gửi dữ liệu');
        }
        setLoading(false);
    };

    // Delete FAQ
    const handleDelete = async (id: string | undefined) => {
        if (!id || typeof id !== 'string' || id === 'undefined') {
            setError('Không thể xóa: ID không hợp lệ.');
            return;
        }
        if (!confirm("Bạn có chắc chắn muốn xóa câu hỏi này?")) return;
        setLoading(true);
        setError('');
        try {
            const safeId = encodeURIComponent(id);
            const res = await fetch(`/api/admin/faq/${safeId}`, { method: 'DELETE' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                const msg = data.error || 'Không thể xóa. Có thể mục này đã bị xóa hoặc không tồn tại.';
                setError(`Xóa thất bại: ${msg}`);
            } else {
                fetchFaqs();
            }
        } catch (err) {
            setError('Lỗi khi xóa FAQ');
        }
        setLoading(false);
    };

    // Start edit
    const startEdit = (faq: FAQ) => {
        setEditId(faq._id || null);
        setEditQuestion(faq.question);
        setEditAnswer(faq.answer);
    };

    const cancelEdit = () => {
        setEditId(null);
        setEditQuestion('');
        setEditAnswer('');
    };

    // Edit FAQ
    const handleEdit = async () => {
        if (!editId) return;
        setLoading(true);
        setError('');
        try {
            const safeId = encodeURIComponent(String(editId));
            const res = await fetch(`/api/admin/faq/${safeId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: editQuestion, answer: editAnswer })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error ? `Cập nhật thất bại: ${data.error}` : `Cập nhật thất bại (${res.status})`);
                console.error('FAQ UPDATE error:', data);
            } else {
                cancelEdit();
                fetchFaqs();
            }
        } catch (err) {
            setError('Lỗi khi sửa FAQ');
            console.error('FAQ UPDATE exception:', err);
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-blue-600 rounded-xl shadow-lg shadow-blue-200 text-white">
                        <MessageCircleQuestion size={28} />
                    </div>
                    <div>
                        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Trung tâm FAQ</h2>
                        <p className="text-gray-500 text-sm">Quản lý các câu hỏi thường gặp của khách hàng</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Form Side */}
                    <div className="lg:col-span-5">
                        <div className="sticky top-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Plus size={20} className="text-blue-500" />
                                Tạo câu hỏi mới
                            </h3>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Câu hỏi</label>
                                    <input
                                        type="text"
                                        value={question}
                                        onChange={e => setQuestion(e.target.value)}
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                                        placeholder="Ví dụ: Chính sách bảo hành là gì?"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Câu trả lời</label>
                                    <textarea
                                        value={answer}
                                        onChange={e => setAnswer(e.target.value)}
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                                        placeholder="Nhập nội dung trả lời chi tiết..."
                                        rows={4}
                                    />
                                </div>

                                {error && (
                                    <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100 italic">
                                        <AlertCircle size={16} />
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
                                    Thêm vào danh sách
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* List Side */}
                    <div className="lg:col-span-7">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-800">Danh sách hiện tại ({faqs.length})</h3>
                            {loading && <Loader2 className="animate-spin text-blue-500" size={20} />}
                        </div>

                        {faqs.length === 0 && !loading ? (
                            <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                                <p className="text-gray-400">Chưa có câu hỏi nào được tạo.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {faqs.filter(faq => typeof faq._id === 'string' && faq._id && faq._id !== 'undefined').map(faq => (
                                    <div
                                        key={faq._id}
                                        className={`group bg-white p-5 rounded-2xl border transition-all duration-300 ${editId === faq._id ? 'border-blue-400 ring-2 ring-blue-50 shadow-lg' : 'border-gray-100 hover:shadow-md hover:border-blue-200'
                                            }`}
                                    >
                                        {editId === faq._id ? (
                                            <div className="space-y-3">
                                                <input
                                                    type="text"
                                                    value={editQuestion}
                                                    onChange={e => setEditQuestion(e.target.value)}
                                                    className="w-full border-b-2 border-blue-500 py-1 font-bold outline-none"
                                                />
                                                <textarea
                                                    value={editAnswer}
                                                    onChange={e => setEditAnswer(e.target.value)}
                                                    className="w-full bg-gray-50 border rounded-lg p-2 text-gray-700 outline-none"
                                                    rows={3}
                                                />
                                                <div className="flex gap-2 justify-end">
                                                    <button onClick={handleEdit} className="flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-bold"><Save size={16} /> Lưu</button>
                                                    <button onClick={() => setEditId(null)} className="flex items-center gap-1 px-4 py-1.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold"><X size={16} /> Hủy</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex justify-between items-start gap-4">
                                                <div className="flex-1">
                                                    <h4 className="font-bold text-gray-900 mb-2 leading-snug">
                                                        <span className="text-blue-500 mr-2">Q:</span>
                                                        {faq.question}
                                                    </h4>
                                                    <p className="text-gray-600 text-sm leading-relaxed">
                                                        <span className="text-emerald-500 font-bold mr-2">A:</span>
                                                        {faq.answer}
                                                    </p>
                                                </div>
                                                <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => startEdit(faq)}
                                                        className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors"
                                                        title="Sửa câu hỏi"
                                                    >
                                                        <Edit3 size={18} />
                                                    </button>
                                                    {typeof faq._id === 'string' && faq._id && faq._id !== 'undefined' && (
                                                        <button
                                                            onClick={() => handleDelete(faq._id)}
                                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Xóa câu hỏi"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}