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
        content: (
            <div className="space-y-4 text-gray-700 leading-relaxed">
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">1. Phạm vi bảo hành:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Bảo hành bao gồm các lỗi về kỹ thuật phát sinh trong quá trình sản xuất và lắp ráp của nhà sản xuất.</li>
                        <li>• Thời gian bảo hành được tính từ ngày khách hàng nhận hàng thành công.</li>
                        <li>• Các sản phẩm phần cứng được bảo hành từ 12-24 tháng (tuỳ loại sản phẩm).</li>
                        <li>• Các sản phẩm phần mềm được bảo hành hoặc hỗ trợ kỹ thuật theo quy định của nhà cung cấp.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">2. Điều kiện bảo hành:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Sản phẩm còn trong thời gian bảo hành chính thức.</li>
                        <li>• Sản phẩm chưa bị tháo dỡ, sửa chữa bởi những người không được chính thức uỷ quyền.</li>
                        <li>• Sản phẩm không bị hư hỏng do va đập, tác động vật lý hoặc sử dụng không đúng cách.</li>
                        <li>• Có đầy đủ hóa đơn, chứng thư bảo hành hoặc thông tin đơn hàng ghi nhận trên website.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">3. Không áp dụng bảo hành nếu:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Sản phẩm hư hỏng do lỗi ng nhân dùng hoặc không tuân theo hướng dẫn sử dụng.</li>
                        <li>• Sản phẩm bị rơi, va đập hoặc tiếp xúc với nước/chất lỏng.</li>
                        <li>• Sản phẩm bị sửa chữa bởi những cơ sở sửa chữa không được chính thức uỷ quyền.</li>
                        <li>• Hết hạn bảo hành hoặc không có chứng thư bảo hành hợp lệ.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">4. Quy trình yêu cầu bảo hành:</h3>
                    <p className="pl-4">Khách hàng liên hệ với bộ phận hỗ trợ của Anbi qua email hoặc số điện thoại, cung cấp thông tin sản phẩm và mô tả lỗi. Anbi sẽ hướng dẫn khách hàng gửi sản phẩm về kho bảo hành hoặc xử lý sửa chữa tại chỗ (nếu có thể).</p>
                </section>
            </div>
        )
    },
    {
        key: 'section4',
        label: 'PHẦN IV. HUỶ GIAO DỊCH & ĐỔI TRẢ',
        title: 'IV. CHÍNH SÁCH HUỶ GIAO DỊCH, ĐỔI TRẢ HÀNG',
        content: (
            <div className="space-y-4 text-gray-700 leading-relaxed">
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">1. Chính sách hủy đơn hàng:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Khách hàng có quyền hủy đơn hàng trong vòng 24 giờ kể từ khi đặt hàng.</li>
                        <li>• Hủy đơn sau 24 giờ nhưng trước khi hàng được giao sẽ chịu phí hủy từ 5-10% giá trị đơn hàng.</li>
                        <li>• Không thể hủy đơn hàng sau khi hàng đã được giao cho khách hàng.</li>
                        <li>• Để hủy đơn hàng, khách hàng liên hệ bộ phận CSKH của Anbi hoặc quản lý đơn hàng trên tài khoản của mình.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">2. Chính sách đổi hàng:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Khách hàng có thể đổi hàng trong vòng 7 ngày kể từ ngày nhận hàng.</li>
                        <li>• Sản phẩm đổi phải còn nguyên vẹn, chưa qua sử dụng, có đầy đủ phụ kiện và hộp đóng gói ban đầu.</li>
                        <li>• Hàng đổi không được là mặt hàng khác loại, khác phiên bản (trường hợp ngoại lệ cần thương lượng).</li>
                        <li>• Chi phí vận chuyển để gửi hàng đổi lên do khách hàng chịu, trong khi chi phí gửi hàng mới về tính cước thực tế.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">3. Chính sách hoàn trả hàng:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Khách hàng có thể hoàn trả hàng trong vòng 15 ngày kể từ ngày nhận hàng với những lý do hợp lệ.</li>
                        <li>• Sản phẩm hoàn trả phải còn nguyên vẹn, chưa qua sử dụng, có đầy đủ phụ kiện và hộp đóng gói.</li>
                        <li>• Hoàn tiền được thực hiện trong vòng 5-7 ngày làm việc kể từ khi nhận hàng hoàn trả tại kho.</li>
                        <li>• Với đơn hàng thanh toán bằng chuyển khoản, tiền hoàn sẽ được chuyển lại vào tài khoản ban đầu.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">4. Lý do không được hoàn trả/đổi:</h3>
                    <ul className="list-none pl-4 space-y-2">
                        <li>• Sản phẩm đã qua sử dụng hoặc có dấu hiệu sử dụng.</li>
                        <li>• Hàng bị hư hỏng do va đập, rơi hoặc lỗi người dùng.</li>
                        <li>• Sản phẩm tiêu hao (tóner, ink, pin) sau khi đốc được.</li>
                        <li>• Vượt quá thời hạn 15 ngày kể từ ngày giao hàng.</li>
                        <li>• Thiếu phụ kiện, hộp đóng gói hoặc không còn nguyên vẹn.</li>
                    </ul>
                </section>
                <section>
                    <h3 className="font-bold text-gray-900 mb-2">5. Quy trình hoàn trả/đổi hàng:</h3>
                    <ol className="list-decimal pl-6 space-y-2">
                        <li>Khách hàng liên hệ bộ phận hỗ trợ khách hàng để thông báo muốn hoàn trả/đổi hàng.</li>
                        <li>Anbi xác nhận yêu cầu và cấp phiếu hoàn trả/đổi hàng.</li>
                        <li>Khách hàng đóng gói sản phẩm theo hướng dẫn và gửi về kho theo địa chỉ cung cấp.</li>
                        <li>Anbi kiểm tra sản phẩm nhận được và xác nhận.</li>
                        <li>Thực hiện hoàn tiền hoặc gửi sản phẩm thay thế.</li>
                    </ol>
                </section>
            </div>
        )
    }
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