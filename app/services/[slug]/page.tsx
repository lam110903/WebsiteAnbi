'use client';
import React from 'react';
import { useParams } from 'next/navigation';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';

function ServicePage() {
    const params = useParams();
    const slug = (params?.slug as string) || '';

    // Decode slug and convert to display name
    const getServiceName = (slug: string): string => {
        const serviceMap: Record<string, string> = {
            'mang-xa-hoi-seo': 'Mạng Xã Hội & SEO',
            'design-software': 'Thiết Kế Phần Mềm',
            'design-web': 'Thiết Kế Web',
            'dich-vu-seo': 'Dịch Vụ SEO',
        };
        return serviceMap[slug] || slug.replace(/-/g, ' ');
    };

    const serviceName = getServiceName(slug);

    return (
        <>
            <Header />
            <main className="min-h-screen">
                <div className="max-w-4xl mx-auto px-4 py-8">
                    <h1 className="text-4xl font-bold mb-4">{serviceName}</h1>
                    <div className="prose max-w-none">
                        <p className="text-gray-600 mb-6">
                            Dịch vụ {serviceName.toLowerCase()} của chúng tôi mang đến giải pháp toàn diện cho nhu cầu kinh doanh của bạn.
                        </p>

                        {slug === 'mang-xa-hoi-seo' && (
                            <div className="space-y-6">
                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Về Dịch Vụ Mạng Xã Hội & SEO</h2>
                                    <p>
                                        Chúng tôi cung cấp dịch vụ quản lý mạng xã hội và tối ưu hóa công cụ tìm kiếm (SEO)
                                        để giúp doanh nghiệp của bạn tăng cường sự hiện diện trực tuyến.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Các Dịch Vụ Chính</h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Quản lý tài khoản mạng xã hội (Facebook, Instagram, TikTok, LinkedIn)</li>
                                        <li>Tạo nội dung hấp dẫn và lên lịch đăng bài</li>
                                        <li>Tối ưu hóa SEO trên trang (On-page SEO)</li>
                                        <li>Xây dựng liên kết chất lượng (Link Building)</li>
                                        <li>Phân tích từ khóa và đánh giá cạnh tranh</li>
                                        <li>Báo cáo hiệu suất hàng tháng</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Lợi Ích</h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Tăng cường nhận thức thương hiệu</li>
                                        <li>Cải thiện xếp hạng tìm kiếm</li>
                                        <li>Tăng lưu lượng truy cập web</li>
                                        <li>Tăng tương tác khách hàng</li>
                                        <li>Cải thiện tỷ lệ chuyển đổi</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Liên Hệ Với Chúng Tôi</h2>
                                    <p>
                                        Hãy liên hệ với đội ngũ chuyên gia của chúng tôi để thảo luận về chiến lược phù hợp
                                        với nhu cầu của doanh nghiệp bạn.
                                    </p>
                                </section>
                            </div>
                        )}

                        {slug === 'dich-vu-seo' && (
                            <div className="space-y-6">
                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Về Dịch Vụ SEO</h2>
                                    <p>
                                        Dịch vụ SEO của chúng tôi giúp website của bạn đạt được vị trí cao nhất trong kết quả tìm kiếm.
                                        Chúng tôi sử dụng các kỹ thuật SEO hiện đại và tuân thủ quy chuẩn của các công cụ tìm kiếm lớn.
                                    </p>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Các Dịch Vụ Chính</h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Tối ưu hóa On-page SEO (tiêu đề, mô tả, heading, nội dung)</li>
                                        <li>Nghiên cứu từ khóa và lập kế hoạch chiến lược</li>
                                        <li>Xây dựng liên kết chất lượng (Link Building)</li>
                                        <li>Tối ưu hóa tốc độ tải trang (Page Speed Optimization)</li>
                                        <li>Xây dựng Sitemap và cấu trúc URL thân thiện SEO</li>
                                        <li>Quản lý và tối ưu hóa trang Google Business Profile</li>
                                        <li>Báo cáo SEO chi tiết hàng tháng</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Lợi Ích Của SEO</h2>
                                    <ul className="list-disc pl-6 space-y-2">
                                        <li>Tăng lưu lượng truy cập tự nhiên (organic traffic)</li>
                                        <li>Cải thiện độ tin cậy và uy tín của website</li>
                                        <li>Giảm chi phí quảng cáo PPC qua tìm kiếm</li>
                                        <li>Tăng tỷ lệ chuyển đổi khách hàng</li>
                                        <li>Xây dựng sự hiện diện lâu dài trên tìm kiếm</li>
                                        <li>Cạnh tranh hiệu quả với các đối thủ</li>
                                    </ul>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Quy Trình Làm Việc</h2>
                                    <ol className="list-decimal pl-6 space-y-2">
                                        <li><strong>Phân tích hiện trạng:</strong> Kiểm tra kỹ lưỡng website hiện tại của bạn</li>
                                        <li><strong>Nghiên cứu từ khóa:</strong> Tìm các từ khóa có giá trị cao nhất</li>
                                        <li><strong>Tối ưu hóa:</strong> Cải thiện các yếu tố On-page và Technical SEO</li>
                                        <li><strong>Xây dựng liên kết:</strong> Tạo các liên kết chất lượng từ các trang web uy tín</li>
                                        <li><strong>Theo dõi và báo cáo:</strong> Giám sát tiến độ và cung cấp báo cáo chi tiết</li>
                                    </ol>
                                </section>

                                <section>
                                    <h2 className="text-2xl font-semibold mb-3">Liên Hệ Với Chúng Tôi</h2>
                                    <p>
                                        Hãy liên hệ với đội chuyên gia SEO của chúng tôi để nhận tư vấn miễn phí
                                        và biết thêm cách chúng tôi có thể giúp website của bạn xếp hạng cao hơn.
                                    </p>
                                </section>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <Footer />
        </>
    );
}

export default ServicePage;
