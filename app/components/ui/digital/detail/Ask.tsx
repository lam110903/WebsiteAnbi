'use client'
import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import LoginModal from '@/app/components/ui/LoginModal';
import { Send } from 'lucide-react';
import Image from 'next/image';

function Ask() {
    // State for replying to a comment or reply
    const [replying, setReplying] = useState<{ idx: number; parentIdx?: number; adminReplyIdx?: number } | null>(null);
    const [replyContent, setReplyContent] = useState('');
    // State for see more/collapse replies
    const [showRepliesIdx, setShowRepliesIdx] = useState<number | null>(null);

    // Handler for reply submit: save to MongoDB via PATCH API
    const handleReplySubmit = async (e: React.FormEvent, idx: number, parentIdx?: number) => {
        e.preventDefault();
        if (!replyContent.trim()) return;
        const reply = {
            name: user?.displayName || name || 'Ẩn danh',
            content: replyContent.trim(),
            createdAt: new Date().toISOString(),
            photoURL: user?.photoURL || '',
        };
        const questionId = questions[idx]?._id || '';
        let parentReplyId = undefined;
        if (parentIdx !== undefined && questions[idx]?.replies && questions[idx].replies[parentIdx]) {
            parentReplyId = questions[idx].replies[parentIdx]._id;
        }
        const res = await fetch('/api/ask', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ questionId, reply, parentReplyId }),
        });
        if (res.ok) {
            setReplyContent('');
            setReplying(null);
            // Fetch lại danh sách hỏi đáp để tránh trùng lặp reply
            fetchQuestions();
        } else {
            alert('Gửi phản hồi thất bại!');
        }
    };
    const params = useParams();
    console.log('Ask params:', params);
    // Lấy productId là slug cuối cùng trên URL (ví dụ: /product/linh-kien/op-lung-dien-thoai-moi => 'op-lung-dien-thoai-moi')
    let productId = '';
    if (params && typeof params === 'object') {
        // Ưu tiên lấy slug cuối cùng nếu có
        if ('slug' in params && params.slug) {
            if (Array.isArray(params.slug)) {
                productId = params.slug[params.slug.length - 1];
            } else {
                productId = params.slug;
            }
        } else if ('id' in params && params.id) {
            if (Array.isArray(params.id)) {
                productId = params.id[params.id.length - 1];
            } else {
                productId = params.id;
            }
        }
    } else if (typeof params === 'string') {
        productId = params;
    }
    if (!productId) {
        console.warn('Ask.tsx: Không xác định được productId!', params);
    } else {
        console.log('Ask.tsx: productId dùng cho fetch/gửi:', productId);
    }
    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();

    // Wrapper to return Promise<void> for LoginModal
    const handleGoogleSignIn = async () => {
        await signInWithGoogle();
    };

    const handleGoogleSignInRedirect = async () => {
        await signInWithGoogleRedirect();
    };

    const [showLogin, setShowLogin] = useState(false);
    const [name, setName] = useState(user?.displayName || '');
    const [question, setQuestion] = useState('');
    interface Reply {
        _id?: string;
        name: string;
        content: string;
        createdAt: string;
        photoURL?: string;
        replies?: Reply[];
    }
    interface AdminReply {
        _id?: string;
        message: string;
        repliedAt: string;
    }
    interface Question {
        _id?: string;
        name: string;
        content: string;
        createdAt: string;
        email?: string;
        photoURL?: string;
        productId?: string;
        adminReply?: {
            content: string;
            createdAt: string;
        };
        adminReplies?: AdminReply[];
        replies?: Reply[];
    }
    const [questions, setQuestions] = useState<Question[]>([]);

    // Lấy danh sách hỏi đáp từ MongoDB khi load trang
    const fetchQuestions = React.useCallback(async () => {
        if (!productId) {
            console.warn('fetchQuestions: productId undefined!', params);
            return;
        }
        console.log('Fetch với productId:', productId);
        try {
            const res = await fetch(`/api/ask?productId=${encodeURIComponent(productId)}`);
            const data = await res.json();
            if (!res.ok) {
                console.error('API GET /api/ask error:', data);
                return;
            }
            console.log('Fetched questions:', data);
            if (Array.isArray(data)) {
                const mappedQuestions = data.map((q: Question) => {
                    // Xử lý adminReplies array (multiple replies)
                    let adminReplies: AdminReply[] = [];
                    if (q.adminReplies && Array.isArray(q.adminReplies)) {
                        adminReplies = q.adminReplies.map((reply: { _id?: string; message?: string; content?: string; repliedAt?: string; createdAt?: string }) => ({
                            _id: reply._id,
                            message: reply.message || reply.content || '',
                            repliedAt: reply.repliedAt || reply.createdAt || new Date().toISOString(),
                        }));
                    }
                    return {
                        ...q,
                        adminReplies: adminReplies,
                        replies: q.replies || [],
                    };
                });
                setQuestions(mappedQuestions);
            }
        } catch (error) {
            console.error('fetchQuestions error:', error);
        }
    }, [productId, params]);

    React.useEffect(() => {
        fetchQuestions();
        // Auto-refresh questions every 10 seconds to show new admin replies
        const interval = setInterval(() => {
            fetchQuestions();
        }, 10000);
        return () => clearInterval(interval);
    }, [fetchQuestions]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            setShowLogin(true);
            return;
        }
        const finalName = user.displayName || name;
        if (!finalName.trim()) {
            alert('Vui lòng nhập tên!');
            return;
        }
        if (!question.trim()) {
            alert('Vui lòng nhập câu hỏi của bạn!');
            return;
        }
        if (!productId) {
            alert('Không xác định được sản phẩm!');
            return;
        }
        if (!productId) {
            alert('Không xác định được sản phẩm!');
            console.warn('handleSubmit: productId undefined!', params);
            return;
        }
        const newQuestion = {
            name: finalName.trim(),
            content: question.trim(),
            createdAt: new Date().toISOString(),
            email: user.email || '',
            photoURL: user.photoURL || '',
            productId: productId,
        };
        console.log('Gửi câu hỏi:', newQuestion, 'productId:', productId);
        // Gửi lên API để lưu vào MongoDB
        const res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newQuestion),
        });
        if (res.ok) {
            setQuestion('');
            if (!user.displayName) setName('');
            // Luôn fetch lại danh sách bình luận để tránh trùng lặp
            fetchQuestions();
        } else {
            const err = await res.json();
            alert('Gửi câu hỏi thất bại! ' + (err?.error || ''));
            console.error('API POST /api/ask error:', err);
        }
    };

    return (
        <>
            <div className="bg-white rounded-lg border border-gray-200 p-3 sm:p-4 md:p-6 shadow-sm">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">Hỏi Và đáp</h2>
                <div className="bg-gray-50 rounded-lg border border-gray-200 p-3 sm:p-4 md:p-6">
                    <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                        {/* Mascot Icon */}
                        <div className="shrink-0 flex justify-center sm:block">
                            <Image
                                src="/logo1.png"
                                alt="Mascot"
                                width={96}
                                height={96}
                                className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain rounded-full"
                            />
                        </div>

                        {/* Content */}
                        <div className="flex-1">
                            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 sm:mb-3 text-center sm:text-left">
                                Hãy đặt câu hỏi cho chúng tôi
                            </h3>
                            <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4 leading-relaxed text-center sm:text-left">
                                Anbi sẽ phản hồi bạn trong vòng 1 giờ. Nếu bạn gửi câu hỏi sau 22h, chúng tôi sẽ trả lời vào sáng hôm sau.
                                Thông tin có thể thay đổi theo thời gian, vui lòng đặt câu hỏi để nhận được cập nhật mới nhất!
                            </p>

                            {/* Form */}
                            <div className="relative group">
                                {/* Overlay che chắn khi chưa đăng nhập - Click vào đây sẽ hiện Login */}
                                {!user && (
                                    <div
                                        onClick={() => setShowLogin(true)}
                                        className="absolute inset-0 z-20 cursor-pointer rounded-2xl transition-all duration-300 hover:bg-black/5 flex items-center justify-center group/overlay"
                                    >
                                        <div className="opacity-0 group-hover/overlay:opacity-100 transition-opacity bg-white shadow-xl border border-orange-100 px-4 py-2 rounded-full flex items-center gap-2 transform -translate-y-2 group-hover/overlay:translate-y-0 duration-300">
                                            <span className="text-orange-600 text-sm font-bold">Đăng nhập để đặt câu hỏi</span>
                                        </div>
                                    </div>
                                )}

                                {/* Form chính */}
                                <form
                                    onSubmit={handleSubmit}
                                    className={`
            relative z-10 flex flex-col gap-3 p-1 transition-all duration-300
            ${!user ? 'blur-[1.5px] grayscale-[0.5] pointer-events-none' : ''}
        `}
                                >
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        {/* Input tên (Chỉ hiện nếu đã login nhưng chưa có profile name) */}
                                        {user && !user.displayName && (
                                            <div className="sm:w-1/3 relative">
                                                <input
                                                    type="text"
                                                    placeholder="Tên của bạn..."
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 outline-none transition-all text-sm font-medium"
                                                />
                                            </div>
                                        )}

                                        {/* Input câu hỏi chính */}
                                        <div className="flex-1 relative group/input">
                                            <input
                                                type="text"
                                                value={question}
                                                onChange={(e) => setQuestion(e.target.value)}
                                                placeholder="Viết câu hỏi của bạn tại đây..."
                                                className="w-full px-4 py-3 sm:py-4 bg-white border border-gray-200 rounded-xl shadow-sm focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 outline-none transition-all text-sm placeholder:text-gray-400"
                                            />
                                            {/* Đường line trang trí phía dưới khi focus */}
                                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-orange-500 transition-all duration-300 group-focus-within/input:w-[90%] rounded-full" />
                                        </div>

                                        {/* Nút gửi */}
                                        <button
                                            type="submit"
                                            className="bg-linear-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold px-6 py-3 sm:py-4 rounded-xl transition-all shadow-lg shadow-orange-500/20 active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap text-sm tracking-wide"
                                        >
                                            Gửi câu hỏi
                                            <Send className="w-4 h-4" />
                                        </button>
                                    </div>


                                </form>
                            </div>

                            {/* Danh sách hỏi đáp */}
                            {questions.length > 0 ? (
                                <div className="mt-6 space-y-6">
                                    {questions.map((q, idx) => (
                                        <React.Fragment key={idx}>
                                            <div className="">
                                                {/* User question */}
                                                <div className="flex items-start gap-3">
                                                    {q.photoURL ? (
                                                        <Image
                                                            src={q.photoURL}
                                                            alt={q.name}
                                                            width={36}
                                                            height={36}
                                                            className="w-9 h-9 rounded-full object-cover mt-1 border border-gray-200"
                                                        />
                                                    ) : (
                                                        <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-base mt-1">
                                                            {q.name.charAt(0).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="font-semibold text-gray-900 text-base">{q.name}</span>
                                                            <span className="text-xs text-gray-400">{formatTimeAgo(new Date(q.createdAt))}</span>
                                                        </div>
                                                        <div className="text-gray-800 text-sm mb-1">{q.content}</div>
                                                        {/* Merged replies: admin + users sorted by time */}
                                                        {(() => {
                                                            type MergedItem =
                                                                | { kind: 'admin'; data: AdminReply; adminIdx: number }
                                                                | { kind: 'adminLegacy'; data: { content: string; createdAt: string } }
                                                                | { kind: 'user'; data: Reply; rIdx: number };

                                                            const merged: MergedItem[] = [];

                                                            // Add adminReplies (new)
                                                            if (q.adminReplies && q.adminReplies.length > 0) {
                                                                q.adminReplies.forEach((ar: AdminReply, adminIdx: number) => {
                                                                    merged.push({ kind: 'admin', data: ar, adminIdx });
                                                                });
                                                            }
                                                            // Add legacy adminReply (backward compat)
                                                            if (q.adminReply && (!q.adminReplies || q.adminReplies.length === 0)) {
                                                                merged.push({ kind: 'adminLegacy', data: q.adminReply });
                                                            }
                                                            // Add user replies
                                                            if (q.replies && q.replies.length > 0) {
                                                                q.replies.forEach((r: Reply, rIdx: number) => {
                                                                    merged.push({ kind: 'user', data: r, rIdx });
                                                                });
                                                            }

                                                            // Sort by time ascending
                                                            merged.sort((a, b) => {
                                                                const dateA = a.kind === 'admin' ? a.data.repliedAt
                                                                    : a.kind === 'adminLegacy' ? a.data.createdAt
                                                                        : a.data.createdAt;
                                                                const dateB = b.kind === 'admin' ? b.data.repliedAt
                                                                    : b.kind === 'adminLegacy' ? b.data.createdAt
                                                                        : b.data.createdAt;
                                                                return new Date(dateA).getTime() - new Date(dateB).getTime();
                                                            });

                                                            if (merged.length === 0) return null;

                                                            const visibleItems = merged.length > 2 && showRepliesIdx !== idx
                                                                ? merged.slice(0, 2)
                                                                : merged;

                                                            return (
                                                                <div className="mt-3 ml-2 md:ml-6 space-y-3">
                                                                    {visibleItems.map((item) => {
                                                                        if (item.kind === 'admin') {
                                                                            const adminReply = item.data;
                                                                            const adminIdx = item.adminIdx;
                                                                            return (
                                                                                <div key={`admin-${adminIdx}`} className="relative">
                                                                                    <div className="absolute -left-4 top-0 bottom-1/2 w-4 border-l-2 border-b-2 border-gray-100 rounded-bl-xl"></div>
                                                                                    <div className="flex gap-3 p-3 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                                                                        <div className="shrink-0 relative">
                                                                                            <Image src="/logo1.png" alt="Admin Avatar" width={36} height={36} className="w-9 h-9 rounded-full object-cover shadow-sm border-2 border-white" />
                                                                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
                                                                                        </div>
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <div className="flex items-center gap-2 mb-1">
                                                                                                <span className="font-bold text-blue-900 text-sm">CSKH - Anbi</span>
                                                                                                <Image src="/tichxanh.png" alt="verified" width={14} height={14} className="w-3.5 h-3.5 shrink-0" />
                                                                                                <span className="text-[10px] text-gray-400">• {formatTimeAgo(new Date(adminReply.repliedAt))}</span>
                                                                                            </div>
                                                                                            <p className="text-gray-700 text-sm leading-snug">{adminReply.message}</p>
                                                                                        </div>
                                                                                    </div>
                                                                                    <button
                                                                                        className="text-gray-500 text-xs font-bold flex items-center gap-1.5 hover:text-blue-600 transition-colors mt-1 ml-1"
                                                                                        onClick={() => {
                                                                                            if (!user) { setShowLogin(true); }
                                                                                            else { setReplying({ idx, parentIdx: -2, adminReplyIdx: adminIdx }); }
                                                                                        }}
                                                                                    >
                                                                                        <Send className="w-3.5 h-3.5" /><span>Trả lời</span>
                                                                                    </button>
                                                                                    {replying?.idx === idx && replying?.parentIdx === -2 && replying?.adminReplyIdx === adminIdx && (
                                                                                        <form className="mt-3 ml-2 md:ml-6 flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200" onSubmit={e => handleReplySubmit(e, idx)}>
                                                                                            <div className="bg-gray-100 border-l-4 border-blue-500 p-2 rounded text-sm">
                                                                                                <div className="text-blue-600 font-semibold">@CSKH - Anbi</div>
                                                                                                <div className="text-gray-700 text-xs mt-1">{adminReply.message}</div>
                                                                                            </div>
                                                                                            <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" value={replyContent} onChange={e => setReplyContent(e.target.value)} placeholder="Viết phản hồi của bạn..." autoFocus />
                                                                                            <div className="flex gap-2 items-center">
                                                                                                <button type="submit" disabled={!replyContent.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">Gửi</button>
                                                                                                <button type="button" onClick={() => setReplying(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">Hủy</button>
                                                                                            </div>
                                                                                        </form>
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        }

                                                                        if (item.kind === 'adminLegacy') {
                                                                            const ar = item.data;
                                                                            return (
                                                                                <div key="admin-legacy" className="relative">
                                                                                    <div className="absolute -left-4 top-0 bottom-1/2 w-4 border-l-2 border-b-2 border-gray-100 rounded-bl-xl"></div>
                                                                                    <div className="flex gap-3 p-3 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                                                                        <div className="shrink-0 relative">
                                                                                            <Image src="/logo1.png" alt="Admin Avatar" width={36} height={36} className="w-9 h-9 rounded-full object-cover shadow-sm border-2 border-white" />
                                                                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
                                                                                        </div>
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <div className="flex items-center gap-2 mb-1">
                                                                                                <span className="font-bold text-blue-900 text-sm">CSKH - Anbi</span>
                                                                                                <Image src="/tichxanh.png" alt="verified" width={14} height={14} className="w-3.5 h-3.5 shrink-0" />
                                                                                                <span className="text-[10px] text-gray-400">• {formatTimeAgo(new Date(ar.createdAt))}</span>
                                                                                            </div>
                                                                                            <p className="text-gray-700 text-sm leading-snug">{ar.content}</p>
                                                                                        </div>
                                                                                    </div>
                                                                                    <button
                                                                                        className="text-gray-500 text-xs font-bold flex items-center gap-1.5 hover:text-blue-600 transition-colors mt-1 ml-1"
                                                                                        onClick={() => { if (!user) { setShowLogin(true); } else { setReplying({ idx, parentIdx: -3 }); } }}
                                                                                    >
                                                                                        <Send className="w-3.5 h-3.5" /><span>Trả lời</span>
                                                                                    </button>
                                                                                    {replying?.idx === idx && replying?.parentIdx === -3 && (
                                                                                        <form className="mt-3 ml-2 md:ml-6 flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200" onSubmit={e => handleReplySubmit(e, idx)}>
                                                                                            <div className="bg-gray-100 border-l-4 border-blue-500 p-2 rounded text-sm">
                                                                                                <div className="text-blue-600 font-semibold">@CSKH - Anbi</div>
                                                                                                <div className="text-gray-700 text-xs mt-1">{ar.content}</div>
                                                                                            </div>
                                                                                            <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" value={replyContent} onChange={e => setReplyContent(e.target.value)} placeholder="Viết phản hồi của bạn..." autoFocus />
                                                                                            <div className="flex gap-2 items-center">
                                                                                                <button type="submit" disabled={!replyContent.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">Gửi</button>
                                                                                                <button type="button" onClick={() => setReplying(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">Hủy</button>
                                                                                            </div>
                                                                                        </form>
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        }

                                                                        // kind === 'user'
                                                                        const r = item.data;
                                                                        const rIdx = item.rIdx;
                                                                        return (
                                                                            <div key={`user-${rIdx}`} className="flex flex-col gap-1">
                                                                                <div className="flex items-start gap-2">
                                                                                    {r.photoURL ? (
                                                                                        <Image src={r.photoURL} alt={r.name} width={32} height={32} className="w-8 h-8 rounded-full object-cover mt-1" />
                                                                                    ) : (
                                                                                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-purple-600 mt-1">{r.name?.charAt(0).toUpperCase()}</div>
                                                                                    )}
                                                                                    <div className="flex-1">
                                                                                        <div className="flex items-center gap-2 mb-1">
                                                                                            <span className="font-semibold text-gray-900 text-sm">{r.name}</span>
                                                                                            <span className="text-xs text-gray-400">{formatTimeAgo(new Date(r.createdAt))}</span>
                                                                                        </div>
                                                                                        <div className="text-gray-800 text-sm">{r.content}</div>
                                                                                    </div>
                                                                                </div>
                                                                                <button
                                                                                    className="text-gray-500 text-xs font-bold flex items-center gap-1.5 hover:text-blue-600 transition-colors ml-10"
                                                                                    onClick={() => { if (!user) { setShowLogin(true); } else { setReplying({ idx, parentIdx: rIdx }); } }}
                                                                                >
                                                                                    <Send className="w-3.5 h-3.5" /><span>Trả lời</span>
                                                                                </button>
                                                                                {replying && replying.idx === idx && replying.parentIdx === rIdx && (
                                                                                    <form className="mt-1 ml-10 flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200" onSubmit={e => handleReplySubmit(e, idx, rIdx)}>
                                                                                        <div className="bg-gray-100 border-l-4 border-blue-500 p-2 rounded text-sm">
                                                                                            <div className="text-blue-600 font-semibold">@{r.name}</div>
                                                                                            <div className="text-gray-700 text-xs mt-1">{r.content}</div>
                                                                                        </div>
                                                                                        <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" value={replyContent} onChange={e => setReplyContent(e.target.value)} placeholder="Viết phản hồi của bạn..." autoFocus />
                                                                                        <div className="flex gap-2 items-center">
                                                                                            <button type="submit" disabled={!replyContent.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">Gửi</button>
                                                                                            <button type="button" onClick={() => setReplying(null)} className="text-gray-500 hover:text-gray-700 text-sm font-medium">Hủy</button>
                                                                                        </div>
                                                                                    </form>
                                                                                )}
                                                                                {r.replies && r.replies.length > 0 && (
                                                                                    <div className="ml-10 mt-1 space-y-2">
                                                                                        {r.replies.map((rr: Reply, rrIdx: number) => (
                                                                                            <div key={rrIdx} className="flex items-start gap-2">
                                                                                                {rr.photoURL ? (
                                                                                                    <Image src={rr.photoURL} alt={rr.name} width={28} height={28} className="w-7 h-7 rounded-full object-cover mt-1" />
                                                                                                ) : (
                                                                                                    <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-purple-600 mt-1">{rr.name?.charAt(0).toUpperCase()}</div>
                                                                                                )}
                                                                                                <div className="flex-1">
                                                                                                    <div className="flex items-center gap-2 mb-1">
                                                                                                        <span className="font-semibold text-gray-900 text-xs">{rr.name}</span>
                                                                                                        <span className="text-xs text-gray-400">{formatTimeAgo(new Date(rr.createdAt))}</span>
                                                                                                    </div>
                                                                                                    <div className="bg-gray-50 border-l-2 border-blue-400 p-1.5 rounded text-xs mb-1">
                                                                                                        <div className="text-blue-600 font-semibold">@{r.name}</div>
                                                                                                        <div className="text-gray-700 text-xs mt-0.5">{r.content}</div>
                                                                                                    </div>
                                                                                                    <div className="text-gray-800 text-xs mb-1"><span className="font-semibold text-gray-700">{rr.name}:</span> {rr.content}</div>
                                                                                                </div>
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })}
                                                                    {merged.length > 2 && (
                                                                        <button
                                                                            className="text-xs text-blue-600 font-semibold mt-2 ml-2 hover:underline focus:outline-none"
                                                                            onClick={() => setShowRepliesIdx(showRepliesIdx === idx ? null : idx)}
                                                                        >
                                                                            {showRepliesIdx === idx ? 'Thu gọn phản hồi' : `Xem thêm ${merged.length - 2} phản hồi`}
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            );
                                                        })()}

                                                        {/* NÚT TRẢ LỜI câu hỏi gốc */}
                                                        <div className="mt-2 ml-14 flex items-center gap-4">
                                                            <button
                                                                className="text-gray-500 text-xs font-bold flex items-center gap-1.5 hover:text-blue-600 transition-colors"
                                                                onClick={() => {
                                                                    if (!user) { setShowLogin(true); }
                                                                    else { setReplying({ idx }); }
                                                                }}
                                                            >
                                                                <Send className="w-4 h-4 mr-1" />
                                                                <span>Trả lời</span>
                                                            </button>
                                                        </div>

                                                        {/* FORM TRẢ LỜI câu hỏi gốc */}
                                                        {replying && replying.idx === idx && replying.parentIdx === undefined && (
                                                            <form
                                                                className="mt-3 ml-14 flex flex-col gap-2 animate-in fade-in slide-in-from-top-2 duration-200"
                                                                onSubmit={e => handleReplySubmit(e, idx)}
                                                            >
                                                                <div className="bg-gray-100 border-l-4 border-blue-500 p-2 rounded text-sm">
                                                                    <div className="text-blue-600 font-semibold">@{q.name}</div>
                                                                    <div className="text-gray-700 text-xs mt-1">{q.content}</div>
                                                                </div>
                                                                <div className="relative flex-1 group">
                                                                    <input
                                                                        type="text"
                                                                        autoFocus
                                                                        className="w-full bg-white border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all shadow-sm"
                                                                        value={replyContent}
                                                                        onChange={e => setReplyContent(e.target.value)}
                                                                        placeholder="Viết câu trả lời công khai..."
                                                                    />
                                                                </div>
                                                                <div className="flex gap-2">
                                                                    <button type="submit" disabled={!replyContent.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-semibold px-4 py-2 rounded-full text-xs shadow-md shadow-blue-100 transition-all shrink-0">Gửi</button>
                                                                    <button type="button" onClick={() => setReplying(null)} className="text-gray-400 hover:text-red-500 text-xs px-1 py-2">Hủy</button>
                                                                </div>
                                                            </form>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            {idx < questions.length - 1 && (
                                                <hr className="my-4 border-t border-gray-200" />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                            ) : (
                                <div className="mt-6 text-gray-400 text-sm text-center">Chưa có hỏi đáp cho sản phẩm này.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {showLogin && (
                <LoginModal
                    open={showLogin}
                    onClose={() => setShowLogin(false)}
                    onGoogleSignIn={handleGoogleSignIn}
                    onGoogleSignInRedirect={handleGoogleSignInRedirect}
                />
            )}
        </>
    );
}

// Helper: format time ago
function formatTimeAgo(date: Date) {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
    return date.toLocaleDateString('vi-VN');
}

export default Ask;