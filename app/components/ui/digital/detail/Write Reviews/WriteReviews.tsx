"use client";
// import { uploadImageToCloudinary } from '../../../../../lib/cloudinaryUpload';
import React, { useState, useEffect } from 'react';
import { Star, X, Camera } from 'lucide-react';
import useFirebaseAuth from '../../../../../hooks/useFirebaseAuth';
import dynamic from 'next/dynamic';

const LoginModal = dynamic(() => import('@/app/components/ui/LoginModal'), { ssr: false });

export interface Review {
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

interface WriteReviewProps {
    onClose?: () => void;
    productName?: string;
    productId?: string;
    onReviewSubmitted?: (review: Review) => void;
}

const WriteReview: React.FC<WriteReviewProps> = ({ onClose, productName, productId, onReviewSubmitted }) => {
    const [generalRating, setGeneralRating] = useState<number>(0);
    const [comment, setComment] = useState<string>("");
    const [images, setImages] = useState<string[]>([]);
    const [uploading, setUploading] = useState(false);
    const [previewImg, setPreviewImg] = useState<string | null>(null);
    const [showLogin, setShowLogin] = useState(false);
    const { user, signInWithGoogle } = useFirebaseAuth();

    const ratingLevels = [
        { label: "Rất Tệ", value: 1 },
        { label: "Tệ", value: 2 },
        { label: "Bình thường", value: 3 },
        { label: "Tốt", value: 4 },
        { label: "Tuyệt vời", value: 5 },
    ];

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setUploading(true);
        const uploaded: string[] = [];
        // Sử dụng Promise.all để upload song song nhiều ảnh
        await Promise.all(
            Array.from(files).map(async (file) => {
                const formData = new FormData();
                formData.append('file', file);
                const res = await fetch('/api/cloudinary-upload', {
                    method: 'POST',
                    body: formData,
                });
                const data = await res.json();
                if (data.url) uploaded.push(data.url);
            })
        );
        setImages((prev) => [...prev, ...uploaded]);
        setUploading(false);
    };

    // Hàm xử lý gửi đánh giá
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('[DEBUG] user:', user);
        console.log('[DEBUG] user.email:', user?.email);
        console.log('[DEBUG] productId:', productId);
        if (!user) {
            setShowLogin(true);
            return;
        }
        // Chuẩn bị dữ liệu hình ảnh (chỉ gửi tên, cần upload ảnh riêng nếu muốn lưu file)
        const imageUrls: string[] = images;

        try {
            // Attach Firebase ID token for server-side verification (if available)
            const token = typeof user?.getIdToken === 'function' ? await user.getIdToken() : null;
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const res = await fetch('/api/reviews', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    productId: productId || '',
                    productName: productName || '',
                    rating: generalRating,
                    comment,
                    images: imageUrls,
                    email: user?.email || '',
                    displayName: user?.displayName || '',
                    photoURL: user?.photoURL || '',
                }),
            });
            const data = await res.json();
            if (data.success) {
                if (typeof onReviewSubmitted === 'function') {
                    onReviewSubmitted(data.review);
                }
                if (onClose) onClose();
            } else {
                alert('Gửi đánh giá thất bại: ' + (data.error || 'Lỗi không xác định'));
            }
        } catch {
            alert('Lỗi gửi đánh giá!');
        }
    };

    // Đảm bảo đúng kiểu trả về cho LoginModal
    const handleGoogleSignIn = async () => {
        await signInWithGoogle();
    };

    useEffect(() => {
        if (user && showLogin) {
            setShowLogin(false);
        }
    }, [user, showLogin]);

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            {/* Modal chính */}
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[550px] flex flex-col max-h-[90vh] overflow-hidden">

                {/* Header - Cố định */}
                <div className="relative border-b py-4">
                    <h2 className="text-xl font-bold text-gray-800 text-center">
                        Đánh giá & nhận xét
                    </h2>
                    <button
                        onClick={onClose}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full transition-all text-gray-500"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Nội dung có thể kéo lên xuống (Scrollable) */}
                <div className="overflow-y-auto p-6 space-y-8 flex-1 scrollbar-thin scrollbar-thumb-gray-300">

                    {/* Thông tin sản phẩm */}
                    <div className="flex gap-4 items-center">
                        <div className="w-20 h-20 bg-white border border-gray-100 rounded-xl p-2 shadow-sm flex items-center justify-center shrink-0">
                            <img
                                src="/images/5 START.png"
                                alt="Logitech Pebble M350S"
                                className="w-full h-full max-h-full object-contain"
                            />
                        </div>
                        <span className="font-semibold text-gray-800 text-lg leading-tight">
                            {productName || "Tên sản phẩm"}
                        </span>
                    </div>

                    {/* Đánh giá chung */}
                    <div className="text-center bg-gray-50/50 py-6 rounded-2xl border border-dashed border-gray-200">
                        <p className="font-bold text-gray-800 mb-5">Đánh giá chung</p>
                        <div className="flex justify-between px-2 max-w-[400px] mx-auto">
                            {ratingLevels.map((item) => (
                                <button
                                    key={item.value}
                                    onClick={() => setGeneralRating(item.value)}
                                    className="flex flex-col items-center group transition-all"
                                >
                                    <Star
                                        size={32}
                                        className={`transition-all duration-200 ${generalRating >= item.value
                                            ? 'fill-yellow-400 text-yellow-400 scale-110'
                                            : 'text-gray-300 group-hover:text-gray-400'
                                            }`}
                                    />
                                    <span className={`text-[11px] mt-2 font-medium ${generalRating === item.value ? 'text-gray-900' : 'text-gray-400'
                                        }`}>
                                        {item.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                    {/* Textarea nhập liệu */}
                    <div className="space-y-2">
                        <textarea
                            className="w-full bg-white border border-gray-200 rounded-xl p-4 min-h-[140px] focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all text-sm resize-none"
                            placeholder="Xin mời chia sẻ một số cảm nhận về sản phẩm (nhập tối thiểu 15 kí tự)"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                        <div className="flex justify-between items-center px-1">
                            <span className={`text-[11px] ${comment.length >= 15 ? 'text-green-500' : 'text-gray-400'}`}>
                                {comment.length}/15 ký tự tối thiểu
                            </span>
                        </div>
                    </div>

                    {/* Phần thêm hình ảnh */}
                    <div>
                        <label className="block font-medium mb-1 text-xs">Thêm hình ảnh (tối đa 3)</label>
                        <div className="flex gap-1 mt-1 flex-wrap">
                            {images.map((img, idx) => (
                                <img
                                    key={idx}
                                    src={img}
                                    alt="preview"
                                    className="w-10 h-10 object-cover rounded border cursor-pointer"
                                    onClick={() => setPreviewImg(img)}
                                />
                            ))}
                            {images.length < 3 && (
                                <label htmlFor="review-image-upload" className="w-24 h-16 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-orange-400 transition-all">
                                    <Camera className="w-6 h-6 text-gray-500 mb-1" />
                                    <span className="text-xs text-gray-500 font-medium">Thêm hình ảnh</span>
                                    <input
                                        id="review-image-upload"
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageUpload}
                                        className="hidden"
                                        disabled={images.length >= 3 || uploading}
                                    />
                                </label>
                            )}
                        </div>
                        {uploading && <div className="text-xs text-blue-500 mt-1">Đang tải ảnh lên...</div>}
                        {images.length >= 3 && (
                            <div className="text-xs text-gray-400 mt-1">Chỉ cho phép tối đa 3 hình ảnh</div>
                        )}
                    </div>
                </div>

                {/* Nút gửi - Cố định */}
                <div className="p-4 bg-white border-t">
                    <button
                        disabled={comment.length < 15 || generalRating === 0 || uploading}
                        onClick={handleSubmit}
                        className="w-full bg-[#E30019] hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all uppercase text-sm tracking-wider shadow-lg shadow-red-500/20"
                    >
                        {uploading ? 'Đang tải ảnh...' : 'Gửi đánh giá'}
                    </button>
                </div>

            </div>

            {/* Modal xem ảnh lớn */}
            {previewImg && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60" onClick={() => setPreviewImg(null)}>
                    <img src={previewImg} alt="preview" className="max-w-full max-h-full rounded-lg shadow-lg" />
                </div>
            )}
            {showLogin && <LoginModal open={showLogin} onClose={() => setShowLogin(false)} onGoogleSignIn={handleGoogleSignIn} />}
        </div>
    );
};

export default WriteReview;