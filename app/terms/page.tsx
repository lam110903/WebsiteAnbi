"use client";
import React from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Link from 'next/link';

function TermsPage() {
    return (
        <div className="bg-gray-50 min-h-screen font-sans">
            <Header />

            <div className="max-w-6xl mx-auto px-4 py-8">
                <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-8 bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                    <Link href="/" className="hover:text-red-600 transition-colors flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <span className="text-gray-800 font-medium">Điều khoản dịch vụ</span>
                </nav>

                <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 mb-6 text-center tracking-tight">
                    ĐIỀU KHOẢN DỊCH VỤ
                </h1>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="border-b border-gray-100 bg-gray-50/50 px-8 py-6">
                        <h2 className="text-lg md:text-xl font-bold text-gray-800">Giới thiệu</h2>
                        <p className="text-sm text-gray-600 mt-2">Chào mừng đến với Anbi. Bằng cách sử dụng website, bạn đồng ý tuân thủ các điều khoản sau đây. Vui lòng đọc kỹ trước khi sử dụng dịch vụ.</p>
                    </div>

                    <div className="p-8 space-y-6">
                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">1. Phạm vi áp dụng</h3>
                            <p className="text-gray-700">Các điều khoản này áp dụng cho mọi người dùng truy cập và sử dụng dịch vụ, nội dung, sản phẩm và tính năng trên Anbi.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">2. Tài khoản và bảo mật</h3>
                            <ul className="list-disc pl-6 space-y-2 text-gray-700">
                                <li>Người dùng chịu trách nhiệm về tính chính xác thông tin khi đăng ký tài khoản.</li>
                                <li>Bảo mật mật khẩu và thông tin tài khoản là trách nhiệm của người dùng.</li>
                                <li>Anbi có quyền tạm khóa hoặc chấm dứt tài khoản vi phạm điều khoản.</li>
                            </ul>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">3. Sử dụng hợp pháp</h3>
                            <p className="text-gray-700">Bạn cam kết không sử dụng dịch vụ để thực hiện bất kỳ hành vi trái pháp luật, xâm phạm quyền người khác, hoặc gây hại cho hệ thống.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">4. Thanh toán và hoàn trả</h3>
                            <p className="text-gray-700">Các chính sách thanh toán, hoàn tiền và đổi trả được thực hiện theo quy định hiển thị trên website và chính sách rút gọn cụ thể cho từng sản phẩm/dịch vụ.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">5. Bản quyền và nội dung</h3>
                            <p className="text-gray-700">Mọi nội dung, hình ảnh, văn bản trên Anbi thuộc quyền sở hữu của Anbi hoặc được cấp phép. Nghiêm cấm sao chép, phân phối trái phép.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">6. Giới hạn trách nhiệm</h3>
                            <p className="text-gray-700">Anbi cố gắng đảm bảo tính chính xác của thông tin nhưng không chịu trách nhiệm cho mọi thiệt hại trực tiếp/gián tiếp phát sinh từ việc sử dụng dịch vụ ngoài quy định pháp luật cho phép.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">7. Quyền thay đổi</h3>
                            <p className="text-gray-700">Anbi có quyền sửa đổi, cập nhật điều khoản và chính sách. Mọi thay đổi sẽ được thông báo trên website; việc tiếp tục sử dụng dịch vụ sau khi thông báo có hiệu lực được coi là chấp nhận thay đổi.</p>
                        </section>

                        <section>
                            <h3 className="font-bold text-gray-900 mb-2">8. Liên hệ</h3>
                            <p className="text-gray-700">Mọi thắc mắc hoặc khiếu nại xin gửi về bộ phận hỗ trợ khách hàng của Anbi qua kênh liên hệ trên website.</p>
                        </section>

                        <div className="pt-4 text-sm text-gray-500">
                            <p>Ngày cập nhật: {new Date().toLocaleDateString('vi-VN')}</p>
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default TermsPage;
