'use client'
import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import LoginModal from '@/app/components/ui/LoginModal';
import { Send } from 'lucide-react';

function Ask() {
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
    const [questions, setQuestions] = useState<{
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
    }[]>([]);

    // Lấy danh sách hỏi đáp từ MongoDB khi load trang
    const fetchQuestions = React.useCallback(() => {
        if (!productId) {
            console.warn('fetchQuestions: productId undefined!', params);
            return;
        }
        console.log('Fetch với productId:', productId);
        fetch(`/api/ask?productId=${encodeURIComponent(productId)}`)
            .then(async res => {
                const data = await res.json();
                if (!res.ok) {
                    console.error('API GET /api/ask error:', data);
                } else {
                    console.log('Fetched questions:', data);
                }
                if (Array.isArray(data)) setQuestions(data);
            });
    }, [productId, params]);

    React.useEffect(() => {
        fetchQuestions();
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
            // Thêm bình luận mới vào đầu danh sách mà không cần reload
            setQuestions(prev => [
                {
                    name: finalName.trim(),
                    content: question.trim(),
                    createdAt: new Date().toISOString(),
                    email: user.email || '',
                    photoURL: user.photoURL || '',
                    productId: productId,
                },
                ...prev
            ]);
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
                        <div className="flex-shrink-0 flex justify-center sm:block">
                            <img
                                src="/logo1.png"
                                alt="Mascot"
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
                                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-[2px] bg-orange-500 transition-all duration-300 group-focus-within/input:w-[90%] rounded-full" />
                                        </div>

                                        {/* Nút gửi */}
                                        <button
                                            type="submit"
                                            className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold px-6 py-3 sm:py-4 rounded-xl transition-all shadow-lg shadow-orange-500/20 active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap text-sm tracking-wide"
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
                                        <div key={idx} className="">
                                            {/* User question */}
                                            <div className="flex items-start gap-3">
                                                {q.photoURL ? (
                                                    <img
                                                        src={q.photoURL}
                                                        alt={q.name}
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
                                                        {/* Xóa hiển thị email và productId */}
                                                    </div>
                                                    <div className="text-gray-800 text-sm mb-1">{q.content}</div>
                                                    <button className="text-red-600 text-xs font-semibold flex items-center gap-1 hover:underline">
                                                        <Send className="w-3 h-3" /> Phản hồi
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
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