'use client';
import React, { useState } from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Link from 'next/link';

const TOS_SECTIONS = [
    {
        key: 'section1',
        label: 'PHẦN I. QUY ĐỊNH CHUNG',
        title: 'I. QUY ĐỊNH CHUNG',
        content: (
            <div className="space-y-4 text-gray-700 leading-relaxed">
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">1. Nguyên tắc chung:</h3>
                    <p className="pl-4">
                        Website thương mại điện tử <strong>Anbi.vn</strong> là sở hữu của Công ty TNHH Công nghệ và Dịch vụ Anbi (“Công ty”). Đối tượng phục vụ là tất cả các khách hàng có nhu cầu mua hàng, đặt hàng thông qua website thương mại điện tử.
                    </p>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">2. Định nghĩa:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li><span className="font-semibold text-red-600">● Người bán:</span> Công ty TNHH Công nghệ và Dịch vụ Anbi.</li>
                        <li><span className="font-semibold text-red-600">● Người mua:</span> Các cá nhân, tổ chức mua sắm sản phẩm và các dịch vụ trên website.</li>
                        <li><span className="font-semibold text-red-600">● Thành viên:</span> Khách hàng đăng ký tài khoản trên hệ thống.</li>
                    </ul>
                </section>
                <p>
                    Thành viên khi tham gia Website phải tự tìm hiểu trách nhiệm pháp lý của mình đối với luật pháp hiện hành của Việt Nam và cam kết thực hiện đúng những nội dung trong Quy chế này.
                </p>
            </div>
        )
    },
    {
        key: 'section2',
        label: 'PHẦN II. QUY TRÌNH GIAO DỊCH',
        title: 'II. QUY TRÌNH GIAO DỊCH',
        content: (
            <>
                <h2 className="text-xl font-bold mb-4 text-gray-800">1. Dành cho người mua hàng tại Website</h2>
                <ul className="pl-6 space-y-2">
                    <li>
                        <b>Bước 1:</b> Quý khách tìm sản phẩm cần mua, đọc và đồng ý với các quy định tại “Quy chế hoạt động website cung cấp dịch vụ TMĐT Anbi.vn”
                    </li>
                    <li>
                        <b>Bước 2:</b> Xem giá và thông tin chi tiết sản phẩm đó, nếu đồng ý muốn mua hàng, Quý khách tùy theo yêu cầu của mình và từng mặt hàng mua để bấm vào một trong nút: “Thanh Toán chọn 1 trong các hình thức thanh toán (Thanh toán COD , Chuyển khoản ngân hàng)”
                    </li>
                    <li>
                        - Nếu có voucher giảm giá, mã khuyến mãi, Quý khách nhập vào ô “Mã giảm giá” và bấm “Áp dụng” để được giảm giá.
                    </li>
                    <li>
                        <b>Bước 3:</b> Quý khách nhập thông tin mua hàng đã mua tại lịch sử đơn hàng hoặc gmail đã được gửi về tài khoản của mình.
                    </li>
                    <li>
                        <b>Bước 4:</b> Theo dõi tiến trình đơn hàng và nhận hàng, Anbi sẽ liên lạc với khách hàng qua thông tin số điện quý khách hàng cung cấp.
                    </li>
                </ul>
            </>
        )
    },
    {
        key: 'section3',
        label: 'PHẦN III. CHÍNH SÁCH BẢO HÀNH',
        title: 'III. CHÍNH SÁCH BẢO HÀNH',
        content: <p className="text-gray-600 italic">Nội dung đang được cập nhật...</p>
    },
    {
        key: 'section4',
        label: 'PHẦN IV. HUỶ GIAO DỊCH & ĐỔI TRẢ',
        title: 'IV. CHÍNH SÁCH HUỶ GIAO DỊCH, ĐỔI TRẢ HÀNG',
        content: <p className="text-gray-600 italic">Nội dung đang được cập nhật...</p>
    },
];

function Tospage() {
    const [activeSection, setActiveSection] = useState(TOS_SECTIONS[0].key);

    return (
        <div className="bg-gray-50 min-h-screen font-sans">
            <Header />

            <div className="max-w-6xl mx-auto px-4 py-8">
                {/* Breadcrumb hiện đại */}
                <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-8 bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                    <Link href="/" className="hover:text-red-600 transition-colors flex items-center">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" /></svg>
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <span className="text-gray-800 font-medium">Quy chế hoạt động</span>
                </nav>

                <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 mb-10 text-center uppercase tracking-tight">
                    QUY CHẾ HOẠT ĐỘNG WEBSITE CUNG CẤP CÔNG NGHỆ VÀ DỊCH VỤ <span className="text-red-600">Anbi</span>
                </h1>

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar: Sticky để khi scroll nội dung dài vẫn nhìn thấy menu */}
                    <aside className="lg:w-1/3">
                        <div className="sticky top-24 space-y-2 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                            {TOS_SECTIONS.map((section) => (
                                <button
                                    key={section.key}
                                    onClick={() => setActiveSection(section.key)}
                                    className={`w-full text-left px-4 py-3.5 rounded-lg text-sm font-bold transition-all duration-200 
                                        ${activeSection === section.key
                                            ? 'bg-red-50 text-red-600 border-l-4 border-red-600 shadow-sm'
                                            : 'text-gray-600 hover:bg-gray-100 border-l-4 border-transparent'
                                        }`}
                                >
                                    {section.label}
                                </button>
                            ))}
                        </div>
                    </aside>

                    {/* Main Content Area */}
                    <main className="lg:w-2/3">
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="border-b border-gray-100 bg-gray-50/50 px-8 py-6">
                                <h2 className="text-xl md:text-2xl font-bold text-gray-800">
                                    {TOS_SECTIONS.find(s => s.key === activeSection)?.title}
                                </h2>
                            </div>
                            <div className="p-8 min-h-[500px]">
                                {TOS_SECTIONS.find(s => s.key === activeSection)?.content}
                            </div>
                        </div>
                    </main>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default Tospage;