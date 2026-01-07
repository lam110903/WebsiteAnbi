import React, { useState } from "react";
import { X } from "lucide-react";

// Định nghĩa props cho component
interface BuyWebFormProps {
    productName?: string;
    productPrice?: number;
    productOriginalPrice?: number;
    onClose?: () => void;
}

// Hàm tiện ích để định dạng giá tiền (ví dụ: 1000000₫)
const formatPrice = (price?: number) => {
    if (typeof price !== 'number') return '';
    return price.toLocaleString('vi-VN') + '₫'; // Dùng 'vi-VN' để đảm bảo dấu phân cách đúng chuẩn Việt Nam
};

export default function BuyWebForm({ productName, productPrice, productOriginalPrice, onClose }: BuyWebFormProps) {
    const [form, setForm] = useState({
        name: "",
        phone: "",
        email: "",
    });
    const [submitted, setSubmitted] = useState(false);
    // State để kiểm soát thông báo lỗi (ví dụ: nếu gửi thất bại)
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setError(null); // Xóa lỗi khi người dùng bắt đầu nhập lại
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsSubmitting(true);

        try {
            const response = await fetch('/api/web-consultation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: form.name,
                    phone: form.phone,
                    email: form.email,
                    productName: productName,
                    productPrice: productPrice,
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setSubmitted(true);
                // Reset form sau 3 giây
                setTimeout(() => {
                    setForm({ name: "", phone: "", email: "" });
                    if (onClose) {
                        onClose();
                    }
                }, 3000);
            } else {
                setError(data.message || 'Có lỗi xảy ra khi gửi đăng ký. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Error submitting form:', error);
            setError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối và thử lại.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        // 🎨 Thiết kế form: Bo góc lớn hơn, đổ bóng sâu (shadow-2xl), border nhẹ
        <form
            onSubmit={handleSubmit}
            className="max-w-sm w-full mx-auto bg-white p-2 sm:p-3 rounded-xl space-y-3 relative"
            style={{ minWidth: 0 }}
        >
            {/* Close Button */}
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-2 right-2 z-10 p-1.5 bg-gray-100 hover:bg-red-50 hover:text-red-500 rounded-full transition-colors shadow-sm"
                >
                    <X size={16} />
                </button>
            )}

            {/* 🎯 Tiêu đề & Thông tin sản phẩm (Đã cải tiến) */}
            <div className="text-center pb-2 border-b border-gray-100">
                <h2 className="text-lg font-extrabold text-blue-700 mb-1">
                    Đăng ký tư vấn
                </h2>
                <p className="text-xs text-gray-500 mb-2">
                    Để nhận báo giá và tư vấn miễn phí, vui lòng điền thông tin chi tiết.
                </p>

                {/* 🏷️ Box thông tin sản phẩm */}
                {(productName || typeof productPrice === 'number') && (
                    <div className="p-2 rounded-lg">
                        {productName && (
                            <p className="text-xs font-semibold text-gray-800">
                                Gói website: <span className="text-blue-600 font-bold">{productName}</span>
                            </p>
                        )}
                        {(typeof productOriginalPrice === 'number' || typeof productPrice === 'number') && (
                            <p className="mt-0.5 text-xs">
                                {typeof productOriginalPrice === 'number' && (
                                    <span className="text-gray-500 line-through mr-2">{formatPrice(productOriginalPrice)}</span>
                                )}
                                {typeof productPrice === 'number' && (
                                    <span className="text-red-600 text-sm font-extrabold">
                                        Giá ưu đãi: {formatPrice(productPrice)}
                                    </span>
                                )}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* 📁 Nhóm trường nhập liệu */}

            {/* Trường Họ tên */}
            <div className="space-y-1">
                <label htmlFor="name" className="block text-xs font-semibold text-gray-700">
                    Họ tên <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                    <i className="fas fa-user absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className="w-full border border-gray-300 rounded-lg pl-7 pr-3 py-2 text-sm transition duration-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder-gray-400"
                        placeholder="Nhập họ và tên của bạn"
                    />
                </div>
            </div>

            {/* Trường Số điện thoại */}
            <div className="space-y-1">
                <label htmlFor="phone" className="block text-xs font-semibold text-gray-700">
                    Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                    <i className="fas fa-phone-alt absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
                    <input
                        id="phone"
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        required
                        pattern="^(0|\+84)(3[2-9]|5[6|8|9]|7[0|6-9]|8[1-9]|9[0-9])[0-9]{7}$"
                        title="Vui lòng nhập số điện thoại Việt Nam hợp lệ (10-11 số, bắt đầu bằng 0 hoặc +84)"
                        className="w-full border border-gray-300 rounded-lg pl-7 pr-3 py-2 text-sm transition duration-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder-gray-400"
                        placeholder="Ví dụ: 0901234567"
                    />
                </div>
            </div>

            {/* Trường Email */}
            <div className="space-y-1">
                <label htmlFor="email" className="block text-xs font-semibold text-gray-700">
                    Email
                </label>
                <div className="relative">
                    <i className="fas fa-envelope absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        className="w-full border border-gray-300 rounded-lg pl-7 pr-3 py-2 text-sm transition duration-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder-gray-400"
                        placeholder="abc@example.com"
                    />
                </div>
            </div>

            {/* 🚀 Nút Submit */}
            <button
                type="submit"
                // Màu xanh dương chủ đạo, hiệu ứng hover/shadow rõ ràng
                className="w-full bg-blue-600 text-white text-sm font-bold py-2 rounded-lg hover:bg-blue-700 transition duration-300 shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-gray-400 disabled:shadow-none"
                disabled={submitted || isSubmitting} // Vô hiệu hóa nút sau khi gửi hoặc đang gửi
            >
                {isSubmitting ? (
                    <>
                        <i className="fas fa-spinner fa-spin mr-2"></i> Đang gửi...
                    </>
                ) : submitted ? (
                    <>
                        <i className="fas fa-check-circle mr-2"></i> Đã gửi thành công!
                    </>
                ) : (
                    "Gửi đăng ký tư vấn ngay"
                )}
            </button>

            {/* ✅ Thông báo thành công */}
            {submitted && (
                <div className="flex items-center p-2 text-xs text-green-700 bg-green-50 rounded-lg border border-green-200" role="alert">
                    <i className="fas fa-thumbs-up w-4 h-4 mr-2"></i>
                    <span className="font-medium">Tuyệt vời!</span> Chúng tôi đã nhận được thông tin và sẽ liên hệ với bạn trong thời gian sớm nhất.
                </div>
            )}

            {/* ❌ Thông báo lỗi (nếu có) */}
            {error && (
                <div className="flex items-center p-2 text-xs text-red-700 bg-red-50 rounded-lg border border-red-200" role="alert">
                    <i className="fas fa-exclamation-circle w-4 h-4 mr-2"></i>
                    <span className="font-medium">Lỗi:</span> {error}
                </div>
            )}

        </form>
    );
}