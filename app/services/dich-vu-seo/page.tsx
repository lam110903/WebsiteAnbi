'use client';
import React, { useRef, useEffect, useState, RefObject } from 'react';
import Image from 'next/image';
import { Check, TrendingUp, Zap, Search, BarChart, Link2, FileText, Settings, Users, Target, MapPin } from 'lucide-react';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import Achievements from '@/app/components/ui/seo/achievements';
import Distinctive from '@/app/components/ui/seo/distinctive';
import OurSEO from '@/app/components/ui/seo/ourseo';
import SeoQuestions from '@/app/components/ui/seo/seoquestions';
import ServicePackage from '@/app/components/ui/seo/servicepackage';
// Hook để detect khi element vào viewport
const useInView = (ref: RefObject<HTMLElement | null>, options: IntersectionObserverInit = {}) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                const current = entry.target;
                observer.unobserve(current);
            }
        }, {
            threshold: 0.1,
            ...options
        });

        const currentElement = ref.current;
        if (currentElement) {
            observer.observe(currentElement);
        }

        return () => {
            if (currentElement) {
                observer.unobserve(currentElement);
            }
        };
    }, [ref, options]);

    return isVisible;
};

export default function SEOServicePage() {
    const heroRef = useRef<HTMLElement>(null);
    const aboutRef = useRef<HTMLElement>(null);
    const servicesRef = useRef<HTMLElement>(null);
    const packagesRef = useRef<HTMLElement>(null);
    const timelineRef = useRef<HTMLElement>(null);
    const benefitsRef = useRef<HTMLElement>(null);

    const heroVisible = useInView(heroRef);
    const aboutVisible = useInView(aboutRef);
    const servicesVisible = useInView(servicesRef);
    const packagesVisible = useInView(packagesRef);
    const timelineVisible = useInView(timelineRef);
    const benefitsVisible = useInView(benefitsRef);
    const steps = [
        {
            num: "01",
            title: "Tiếp nhận yêu cầu và mong muốn SEO",
            desc: "Anbi bắt đầu bằng việc lắng nghe và thu thập đầy đủ thông tin từ khách hàng, bao gồm mục tiêu kinh doanh, thị trường mục tiêu và các từ khóa mong muốn.",
            subDesc: "Chúng tôi phân tích website hiện tại, đánh giá điểm mạnh, hạn chế để định hướng chiến lược SEO tổng thể, mang lại hiệu quả nhanh chóng và bền vững.",
            icon: Users,
            image: "/stepseo/tiepnhan.png"
        },
        {
            num: "02",
            title: "Nghiên cứu từ khóa chiến lược",
            desc: "Tiến hành nghiên cứu từ khóa dựa trên hành vi tìm kiếm, thị trường và đối thủ. Mục tiêu là xác định những từ khóa có lượng tìm kiếm cao và phù hợp ngành nghề.",
            subDesc: "Phân loại từ khóa theo mục tiêu: tăng traffic, tăng chuyển đổi hoặc thương hiệu. Đây là nền tảng giúp tiếp cận khách hàng tiềm năng chính xác nhất.",
            icon: Search,
            image: "/stepseo/nghiencuu.png"
        },
        {
            num: "03",
            title: "Phân tích website và tối ưu kỹ thuật",
            desc: "Đánh giá cấu trúc website, tốc độ tải trang và khả năng hiển thị di động. Xác định những điểm cần cải thiện để website thân thiện với thuật toán Google.",
            subDesc: "Thực hiện tối ưu On-Page (sitemap, schema, meta tags...) đảm bảo mọi trang trên website chuẩn SEO và sẵn sàng cho chiến dịch lên TOP.",
            icon: Settings,
            image: "/stepseo/phantichweb.png"
        },
        {
            num: "04",
            title: "Tối ưu nội dung chuẩn SEO",
            desc: "Nội dung là cốt lõi. Chúng tôi xây dựng bài viết, hình ảnh, video đảm bảo từ khóa xuất hiện tự nhiên, vừa thỏa mãn Google vừa đáp ứng nhu cầu người dùng.",
            subDesc: "Triển khai Content Marketing chuyên sâu giúp tăng thời gian truy cập, giảm tỷ lệ thoát trang và nâng cao độ uy tín (E-E-A-T) của website.",
            icon: FileText,
            image: "/stepseo/toiuu.png"
        },
        {
            num: "05",
            title: "Xây dựng liên kết chất lượng (Off-Page)",
            desc: "Triển khai chiến lược link building uy tín từ website có thẩm quyền, mạng xã hội và diễn đàn. Điều này giúp tăng sức mạnh SEO và hỗ trợ từ khóa lên TOP.",
            subDesc: "Chú trọng chất lượng liên kết tự nhiên, không vi phạm chính sách Google, giúp duy trì thứ hạng bền vững trước mọi cập nhật thuật toán.",
            icon: Link2,
            image: "/stepseo/xaydung.png"
        },
        {
            num: "06",
            title: "Theo dõi, đánh giá và điều chỉnh",
            desc: "Giám sát thứ hạng, lưu lượng truy cập và hành vi người dùng bằng công cụ chuyên nghiệp. Báo cáo định kỳ minh bạch để khách hàng nắm rõ hiệu quả.",
            subDesc: "Điều chỉnh chiến lược liên tục dựa trên dữ liệu thực tế, đảm bảo duy trì vị thế dẫn đầu và tối ưu tỷ lệ chuyển đổi cho doanh nghiệp.",
            icon: BarChart,
            image: "/stepseo/danhgia.png"
        },
    ];

    const packages = [
        {
            name: "GÓI SEO BASIC",
            price: "10.000.000",
            period: "đ/ Tháng",
            icon: Search,
            color: "border-orange-200 bg-orange-50",
            titleColor: "text-orange-600",
            buttonColor: "bg-orange-500 hover:bg-orange-600 text-white",
            description: "Dành cho doanh nghiệp Startup",
            features: [
                "Cam kết 50-60% từ khóa nằm trong top 10",
                "Cam kết 30% từ khóa nằm trong top 5",
                "Mức độ cạnh tranh thị trường dễ",
                "Tăng lưu lượng truy cập tự nhiên",
                "Tối ưu tỷ lệ chuyển đổi",
                "Báo cáo tiến độ công việc hàng tuần",
                "Bảo hành dịch vụ 3 tháng",
            ],
            notIncluded: [],
            recommended: false,
        },
        {
            name: "GÓI SEO BUSINESS",
            price: "13.000.000",
            period: "đ/ Tháng",
            icon: TrendingUp,
            color: "border-orange-300 bg-orange-50",
            titleColor: "text-orange-700",
            buttonColor: "bg-orange-600 hover:bg-orange-700 text-white",
            description: "Dành cho doanh nghiệp vừa",
            features: [
                "Cam kết trên 80% từ khóa nằm trong top 10",
                "Cam kết trên 30% từ khóa nằm trong top 5",
                "Mức độ cạnh tranh thị trường trung bình",
                "Tăng lưu lượng tự nhiên",
                "Tối ưu tỷ lệ chuyển đổi",
                "Báo cáo tiến độ công việc hàng tuần",
                "Bảo hành dịch vụ 3 tháng",
                "Hỗ trợ liên tục khi có vấn đề kỹ thuật",
                "Tăng chuyển đổi từ truy cập thành khách hàng thực tế",
                "Xây dựng uy tín thương hiệu mạnh trên Google",
            ],
            notIncluded: [],
            recommended: true,
        },
        {
            name: "GÓI SEO PRO",
            price: "Liên hệ",
            period: "",
            icon: Zap,
            color: "border-orange-400 bg-orange-50",
            titleColor: "text-orange-800",
            buttonColor: "bg-orange-700 hover:bg-orange-800 text-white",
            description: "Dành cho doanh nghiệp lớn",
            features: [
                "Cam kết trên 80% từ khóa nằm trong top 10",
                "Cam kết trên 30 từ khóa nằm trong top 5",
                "Mức độ cạnh tranh thị trường cao",
                "Nội dung hấp dẫn, gia tăng tỷ lệ khách hàng quay lại",
                "Website chuẩn SEO toàn diện, thân thiện với mọi thiết bị",
                "Báo cáo ROI chi tiết, đo lường được hiệu quả",
                "Bảo hành dịch vụ 3 tháng",
                "Chiến lược từ khóa mở rộng và bền vững",
                "Hỗ trợ kỹ thuật và tư vấn chiến lược 24/7",
                "Tăng doanh số ổn định từ khách hàng trực tuyến",
                "Xây dựng thương hiệu uy tín lâu dài, cạnh tranh mạnh trên thị trường",
            ],
            notIncluded: [],
            recommended: false,
        },
    ];

    return (
        <>
            <Header />
            <main className="min-h-screen bg-white">
                {/* Hero Section */}
                <section
                    ref={heroRef}
                    className="bg-white border-b border-gray-200 py-24 transition-all duration-1000"
                    style={{
                        opacity: heroVisible ? 1 : 0,
                        transform: heroVisible ? 'translateY(0)' : 'translateY(30px)'
                    }}
                >
                    <div className="max-w-6xl mx-auto px-4">
                        <div className="grid md:grid-cols-2 gap-16 items-center">
                            <div>
                                <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
                                    Dịch Vụ SEO <span className="text-orange-600">Chuyên Nghiệp</span>
                                </h1>
                                <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                                    Tăng thứ hạng website trên Google, nhận khách hàng tiềm năng từ tìm kiếm hữu cơ với các chiến lược SEO được chứng minh hiệu quả.
                                </p>
                                <div className="flex gap-4 flex-wrap mb-12">
                                    <button className="bg-orange-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-orange-700 transition">
                                        Liên Hệ Tư Vấn
                                    </button>
                                    <button className="border-2 border-orange-600 text-orange-600 px-8 py-3 rounded-lg font-semibold hover:bg-orange-50 transition">
                                        Tìm Hiểu Thêm
                                    </button>
                                </div>
                                <div className="grid grid-cols-3 gap-8">
                                    <div>
                                        <div className="text-3xl font-bold text-orange-600">500+</div>
                                        <div className="text-gray-600 text-sm">Dự án thành công</div>
                                    </div>
                                    <div>
                                        <div className="text-3xl font-bold text-orange-600">95%</div>
                                        <div className="text-gray-600 text-sm">Khách hàng hài lòng</div>
                                    </div>
                                    <div>
                                        <div className="text-3xl font-bold text-orange-600">8+</div>
                                        <div className="text-gray-600 text-sm">Năm kinh nghiệm</div>
                                    </div>
                                </div>
                            </div>
                            <div className="w-full flex justify-center md:justify-end">
                                <div className="w-full md:w-full max-w-sm md:max-w-none h-80 md:h-96 relative">
                                    <Image
                                        src="/images/seo-analytics.png"
                                        alt="SEO Analytics & Performance"
                                        fill
                                        className="object-contain rounded-xl md:rounded-2xl"
                                        priority
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="max-w-7xl mx-auto px-4 py-24">
                    {/* Về Dịch Vụ */}
                    <section
                        ref={aboutRef}
                        className="mb-24 transition-all duration-1000"
                        style={{
                            opacity: aboutVisible ? 1 : 0,
                            transform: aboutVisible ? 'translateY(0)' : 'translateY(30px)'
                        }}
                    >
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">Về Dịch Vụ SEO</h2>
                        <div className="w-16 h-1 bg-orange-600 mb-12 rounded-full"></div>
                        <div className="grid md:grid-cols-2 gap-12">
                            <div>
                                <p className="text-lg text-gray-700 leading-relaxed mb-6">
                                    SEO (Search Engine Optimization) là quá trình tối ưu hóa website để đạt được xếp hạng cao hơn trong kết quả tìm kiếm. Đến với <strong className="font-bold text-gray-900">Anbi</strong> sẽ cung cấp dịch vụ SEO <strong className="font-bold text-gray-900">toàn diện</strong> với các chiến lược được <strong className="font-bold text-gray-900">chứng minh hiệu quả</strong> từ 90% - 99 %.
                                </p>
                                <p className="text-lg text-gray-700 leading-relaxed">
                                    Tại Anbi Với đội ngũ <strong className="font-bold text-gray-900">chuyên gia SEO</strong> có kinh nghiệm 8+ năm trong mọi lĩnh vực của kinh doanh từ doanh nghiệp nhỏ đến tập đoàn lớn, Anbi sẽ giúp website tiếp cận đúng <strong className="font-bold text-gray-900">khách hàng tiềm năng</strong> thông qua tìm kiếm trên Google.
                                </p>
                                <p className="text-lg text-gray-700 leading-relaxed italic">
                                    &ldquo; SEO không chỉ là về thứ hạng, mà là về việc mang lại <strong className="font-bold text-orange-600">giá trị thực sự</strong> cho khách hàng của bạn &rdquo; - Anbi
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                {[
                                    { icon: Search, label: "Tìm Kiếm", value: "100%+" },
                                    { icon: TrendingUp, label: "Tăng Trưởng", value: "300%+" },
                                    { icon: Target, label: "Xếp Hạng", value: "Top 10" },
                                    { icon: Zap, label: "Tốc Độ", value: "1-6M" },
                                ].map((item, idx) => {
                                    const IconComponent = item.icon;
                                    return (
                                        <div
                                            key={idx}
                                            className="bg-white border border-gray-200 rounded-xl p-6 text-center hover:border-orange-200 transition-all duration-700"
                                            style={{
                                                opacity: aboutVisible ? 1 : 0,
                                                transform: aboutVisible ? `translateY(0) scale(1)` : `translateY(20px) scale(0.95)`,
                                                transitionDelay: aboutVisible ? `${idx * 100}ms` : '0ms'
                                            }}
                                        >
                                            <IconComponent className="w-10 h-10 text-orange-600 mx-auto mb-3" />
                                            <div className="text-2xl font-bold text-gray-900 mb-1">{item.value}</div>
                                            <div className="text-gray-600 text-sm">{item.label}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                    <section>
                        <Achievements />
                    </section>

                    {/* Các Dịch Vụ Chính */}
                    <section
                        ref={servicesRef}
                        className="mb-24 transition-all duration-1000"
                        style={{
                            opacity: servicesVisible ? 1 : 0,
                            transform: servicesVisible ? 'translateY(0)' : 'translateY(30px)'
                        }}
                    >
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">Dịch Vụ Chính</h2>
                        <div className="w-16 h-1 bg-orange-600 mb-12 rounded-full"></div>
                        <div className="grid md:grid-cols-3 gap-8">
                            {[
                                { title: "On-Page SEO", desc: "Tối ưu tiêu đề, mô tả, heading, nội dung", icon: FileText },
                                { title: "Nghiên Cứu Từ Khóa", desc: "Tìm từ khóa giá trị cao, lưu lượng chất lượng", icon: Search },
                                { title: "Xây Dựng Liên Kết", desc: "Liên kết chất lượng từ web uy tín", icon: Link2 },
                                { title: "Technical SEO", desc: "Tối ưu cấu trúc, tốc độ, Mobile-friendly", icon: Settings },
                                { title: "Tốc Độ Trang", desc: "Giảm thời gian tải, cải thiện UX", icon: Zap },
                                { title: "SEO Local", desc: "Google Business Profile & Local SEO", icon: MapPin },
                            ].map((service, idx) => {
                                const IconComponent = service.icon;
                                return (
                                    <div
                                        key={idx}
                                        className="bg-white border border-gray-200 rounded-xl p-8 hover:border-orange-300 hover:shadow-md transition-all duration-700"
                                        style={{
                                            opacity: servicesVisible ? 1 : 0,
                                            transform: servicesVisible ? `translateY(0) scale(1)` : `translateY(20px) scale(0.95)`,
                                            transitionDelay: servicesVisible ? `${idx * 100}ms` : '0ms'
                                        }}
                                    >
                                        <IconComponent className="w-12 h-12 text-orange-600 mb-4" />
                                        <h3 className="text-xl font-semibold text-gray-900 mb-3">{service.title}</h3>
                                        <p className="text-gray-600">{service.desc}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                    <section>
                        <ServicePackage packages={packages} packagesRef={packagesRef} packagesVisible={packagesVisible} />
                    </section>
                    <section
                        ref={timelineRef}
                        className="py-24 bg-[#FAFAFA] transition-all duration-1000"
                        style={{
                            opacity: timelineVisible ? 1 : 0,
                            transform: timelineVisible ? 'translateY(0)' : 'translateY(30px)'
                        }}
                    >
                        <div className="max-w-6xl mx-auto px-6">
                            {/* Header */}
                            <div className="text-center mb-20">
                                <h2 className="text-sm font-bold tracking-[0.2em] text-orange-600 uppercase mb-4">
                                    Workflow
                                </h2>
                                <h3 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight">
                                    Quy trình triển khai <span className="text-orange-500">6 bước</span>
                                </h3>
                            </div>

                            {/* Timeline Container */}
                            <div className="space-y-12 md:space-y-16">
                                {steps.map((step, idx) => {
                                    const isImageLeft = idx % 2 === 0;

                                    return (
                                        <div
                                            key={idx}
                                            className={`flex flex-col ${isImageLeft ? 'md:flex-row' : 'md:flex-row-reverse'} items-stretch gap-8 transition-all duration-700`}
                                            style={{
                                                opacity: timelineVisible ? 1 : 0,
                                                transform: timelineVisible ? `translateY(0) scale(1)` : `translateY(30px) scale(0.98)`,
                                                transitionDelay: timelineVisible ? `${idx * 150}ms` : '0ms'
                                            }}
                                        >
                                            {/* Image/Illustration Side */}
                                            <div className="w-full md:w-[40%] flex items-center justify-center">
                                                <div className="w-full h-64 md:h-96 relative rounded-3xl border-2 border-orange-200 overflow-hidden shadow-md hover:shadow-lg transition-shadow">
                                                    <Image
                                                        src={step.image}
                                                        alt={step.title}
                                                        fill
                                                        className="object-cover"
                                                        quality={90}
                                                    />
                                                </div>
                                            </div>

                                            {/* Separator Line - hidden on mobile */}
                                            <div className="hidden md:flex flex-col items-center">
                                                <div className="w-1 h-32 bg-gradient-to-b from-orange-300 to-orange-200 rounded-full"></div>
                                                <div className="w-4 h-4 bg-orange-500 rounded-full border-4 border-white shadow-md"></div>
                                                <div className="w-1 h-32 bg-gradient-to-b from-orange-200 to-orange-100 rounded-full"></div>
                                            </div>

                                            {/* Content Card */}
                                            <div className="w-full md:w-[40%] flex items-center">
                                                <div className="w-full bg-white p-8 rounded-3xl border border-slate-100 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.05)] hover:border-orange-200 transition-all duration-300 group">
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <span className="text-3xl font-black text-orange-200 group-hover:text-orange-300 transition-colors">
                                                            {step.num}
                                                        </span>
                                                        <h4 className="text-lg md:text-xl font-bold text-slate-900 leading-tight">
                                                            {step.title}
                                                        </h4>
                                                    </div>

                                                    <div className="space-y-4">
                                                        <p className="text-slate-600 leading-relaxed text-sm">
                                                            {step.desc}
                                                        </p>
                                                        <p className="text-slate-500 leading-relaxed text-sm italic border-t border-slate-50 pt-4">
                                                            {step.subDesc}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Bottom CTA within section */}
                            <div className="mt-20 text-center">
                                <button className="bg-slate-900 text-white px-10 py-4 rounded-full font-bold hover:bg-orange-600 transition-all shadow-xl shadow-slate-200">
                                    Bắt đầu dự án cùng Anbi
                                </button>
                            </div>
                        </div>
                    </section>
                    <section>
                        <Distinctive />
                    </section>
                    <section>
                        <OurSEO />
                    </section>

                    {/* Lợi Ích */}
                    <section
                        ref={benefitsRef}
                        className="mb-24 transition-all duration-1000"
                        style={{
                            opacity: benefitsVisible ? 1 : 0,
                            transform: benefitsVisible ? 'translateY(0)' : 'translateY(30px)'
                        }}
                    >
                        <h2 className="text-4xl font-bold text-gray-900 mb-4">Lợi Ích Dịch Vụ SEO</h2>
                        <div className="w-16 h-1 bg-orange-600 mb-12 rounded-full"></div>
                        <div className="grid md:grid-cols-2 gap-6">
                            {[
                                "Tăng lưu lượng truy cập tự nhiên mà không cần PPC",
                                "Cải thiện độ tin cậy và uy tín website",
                                "Giảm chi phí tiếp thị dài hạn",
                                "Tăng tỷ lệ chuyển đổi khách hàng",
                                "Xây dựng sự hiện diện lâu dài",
                                "Cạnh tranh hiệu quả với đối thủ",
                                "Tiếp cận khách hàng tìm kiếm",
                                "ROI cao từ dài hạn"
                            ].map((benefit, idx) => (
                                <div
                                    key={idx}
                                    className="flex gap-4 bg-white border border-gray-200 rounded-lg p-6 transition-all duration-700 hover:border-orange-300 hover:shadow-md"
                                    style={{
                                        opacity: benefitsVisible ? 1 : 0,
                                        transform: benefitsVisible ? `translateY(0) scale(1)` : `translateY(20px) scale(0.95)`,
                                        transitionDelay: benefitsVisible ? `${idx * 100}ms` : '0ms'
                                    }}
                                >
                                    <Check className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" />
                                    <span className="text-gray-700">{benefit}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                    <section>
                        <SeoQuestions />
                    </section>

                    {/* CTA Section */}
                    <section className="bg-gray-900 text-white rounded-2xl p-16 text-center">
                        <h2 className="text-4xl font-bold mb-6">Sẵn Sàng Tăng Thứ Hạng Website?</h2>
                        <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto">
                            Liên hệ với chúng tôi hôm nay để nhận tư vấn SEO miễn phí và tìm hiểu cách tăng traffic hữu cơ
                        </p>
                        <div className="flex gap-6 justify-center flex-wrap">
                            <button className="bg-orange-600 text-white px-10 py-4 rounded-lg font-bold hover:bg-orange-700 transition">
                                📞 Gọi Ngay
                            </button>
                            <button className="border-2 border-orange-600 text-orange-600 bg-white px-10 py-4 rounded-lg font-bold hover:bg-orange-50 transition">
                                💬 Chat Với Chúng Tôi
                            </button>
                        </div>
                    </section>
                </div>
            </main>
            <Footer />
        </>
    );
}
