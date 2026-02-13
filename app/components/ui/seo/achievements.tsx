'use client';
import React, { useRef, useEffect, useState, RefObject } from 'react';
import Image from 'next/image';
import { Award, Trophy, Star, Target, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

const useInView = (ref: RefObject<HTMLElement | null>, options: IntersectionObserverInit = {}) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                if (entry.target) observer.unobserve(entry.target);
            }
        }, { threshold: 0.1, ...options });

        const currentElement = ref.current;
        if (currentElement) observer.observe(currentElement);

        return () => {
            if (currentElement) observer.unobserve(currentElement);
        };
    }, [ref, options]);

    return isVisible;
};

function Achievements() {
    const sectionRef = useRef<HTMLElement>(null);
    const isVisible = useInView(sectionRef);
    const [currentIndex, setCurrentIndex] = useState(0);

    const achievements = [
        {
            icon: Trophy,
            title: "SEO Từ Khóa: Thiết Kế Website",
            description: "Khẳng định vị thế dẫn đầu trong lĩnh vực thiết kế web tối ưu chuyển đổi. Chúng tôi không chỉ làm web đẹp, chúng tôi làm web để bán hàng.",
            image: "/seo/thietkewebsite11.png",
            stat: "Top 1 & 2",
            subStat: "18,300+ lượt tìm kiếm/tháng",
            color: "from-orange-500 to-amber-500"
        },
        {
            icon: Award,
            title: "SEO Từ Khóa: Seo Website",
            description: "Giải pháp tăng trưởng traffic bền vững cho doanh nghiệp. Hệ thống hóa quy trình đưa website lên đỉnh Google một cách an toàn.",
            image: "/seo/seowebsite.png",
            stat: "Top 1, 2 & 3",
            subStat: "63,300+ lượt tìm kiếm/tháng",
            color: "from-blue-600 to-indigo-600"
        },
        {
            icon: Star,
            title: "SEO Từ Khóa: Website Chuẩn SEO",
            description: "Sự hài lòng của khách hàng là thước đo duy nhất cho thành công của chúng tôi. Hơn 500+ doanh nghiệp đã tin tưởng đồng hành.",
            image: "/seo/websitechuanseo.png",
            stat: "Top 1 & Top 2",
            subStat: "12,600+ lượt tìm kiếm/tháng",
            color: "from-rose-500 to-pink-500"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: Phần mềm quản lý",
            description: "Tối ưu hóa hệ thống quản lý để nâng cao hiệu suất và giảm chi phí vận hành. Giúp doanh nghiệp quản lý hiệu quả hơn.",
            image: "/seo/phanmemquanly.png",
            stat: "Top 1 ",
            subStat: "9,230+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: Dịch Vụ Marketing",
            description: "Gần một thập kỷ thực chiến trong môi trường Digital Marketing đầy biến động tại thị trường Việt Nam.",
            image: "/seo/dichvumarketing.png",
            stat: "Top 1 & Top 2",
            subStat: "112,000+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: marketing",
            description: "Chiến lược marketing toàn diện giúp tăng nhận diện thương hiệu và doanh số bán hàng. Chúng tôi tối ưu từ khía cạnh SEO, quảng cáo, và truyền thông.",
            image: "/seo/marketing.png",
            stat: "Top 1 & Top 2",
            subStat: "97,700+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: dịch vụ mạng xã hội",
            description: "Quản lý và phát triển các kênh mạng xã hội để xây dựng cộng đồng khách hàng trung thành. Tăng engagement và bán hàng thông qua nội dung chất lượng.",
            image: "/seo/dichvumangxahoi.png",
            stat: "Top 1 & Top 2",
            subStat: "134,000+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: dịch vụ mmo",
            description: "Cung cấp dịch vụ MMO chuyên nghiệp với độ uy tín cao. Hỗ trợ kinh doanh online và tăng doanh thu bán hàng trực tuyến.",
            image: "/seo/dichvummo.png",
            stat: "Top 1",
            subStat: "3,410+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: linh kiện máy tính",
            description: "Xây dựng chiến lược SEO cho ngành công nghiệp phụ kiện máy tính. Tăng traffic và doanh số qua các từ khóa có giá trị cao.",
            image: "/seo/linhkienmaytinh.png",
            stat: "Top 1 & Top 2",
            subStat: "151,000+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        },
        {
            icon: Target,
            title: "SEO Từ Khóa: Phụ kiện điện thoại",
            description: "Tối ưu hóa thị trường phụ kiện điện thoại với chiến lược SEO hiệu quả. Giúp cửa hàng online bán hàng nhiều hơn và xây dựng thương hiệu mạnh.",
            image: "/seo/phukiendienthoai.png",
            stat: "Top 1 & Top 2",
            subStat: "10,700+ lượt tìm kiếm/tháng",
            color: "from-emerald-600 to-teal-600"
        }
    ];

    const goToNext = () => setCurrentIndex((prev) => (prev === achievements.length - 1 ? 0 : prev + 1));
    const goToPrevious = () => setCurrentIndex((prev) => (prev === 0 ? achievements.length - 1 : prev - 1));

    return (
        <section
            ref={sectionRef}
            className={`py-24 px-4 transition-all duration-1000 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
                }`}
        >
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col items-center justify-center mb-16 gap-6 text-center">
                    <div className="max-w-3xl">
                        <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">
                            Thành Tựu <span className="text-orange-600">Nổi Bật.</span>
                        </h2>
                        <p className="text-lg md:text-xl text-slate-600 leading-relaxed">
                            Những con số không biết nói dối. Anbi tự hào là đối tác chiến lược giúp doanh nghiệp bứt phá doanh thu qua kênh tìm kiếm.
                        </p>
                    </div>
                </div>

                {/* Main Display Card */}
                <div className="relative bg-white border border-slate-100 rounded-2xl lg:rounded-[2rem] overflow-hidden shadow-lg lg:shadow-2xl shadow-slate-200/50">
                    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[400px] sm:min-h-[520px] md:min-h-[580px] lg:min-h-[600px]">

                        {/* Left: Image Side (Large) */}
                        <div className="lg:col-span-6 relative bg-slate-50 overflow-hidden group h-72 sm:h-96 md:h-[420px] lg:h-auto">
                            {achievements.map((item, idx) => (
                                <div
                                    key={idx}
                                    className={`absolute inset-0 transition-all duration-1000 ease-in-out ${idx === currentIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
                                        }`}
                                >
                                    <Image
                                        src={item.image}
                                        alt={item.title}
                                        fill
                                        quality={90}
                                        className="object-cover"
                                        priority
                                    />
                                    {/* Overlay Gradient for contrast */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/10 to-transparent" />
                                </div>
                            ))}

                            {/* Left Arrow */}
                            <button
                                onClick={goToPrevious}
                                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full text-slate-900 hover:bg-slate-900 hover:text-white transition-all duration-300 group z-10"
                            >
                                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 group-active:scale-90" />
                            </button>

                            {/* Right Arrow */}
                            <button
                                onClick={goToNext}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full text-orange-600 hover:bg-orange-600 hover:text-white transition-all duration-300 group z-10"
                            >
                                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 group-active:scale-90" />
                            </button>
                        </div>

                        {/* Right: Content Side */}
                        <div className="lg:col-span-6 p-4 sm:p-6 md:p-10 lg:p-16 flex flex-col justify-center bg-white">
                            {achievements.map((item, idx) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={idx}
                                        className={`${idx === currentIndex ? 'flex' : 'hidden'} flex-col animate-in fade-in slide-in-from-right-8 duration-700`}
                                    >
                                        <div className={`w-10 sm:w-12 lg:w-14 h-10 sm:h-12 lg:h-14 rounded-lg sm:rounded-xl lg:rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white mb-4 sm:mb-6 lg:mb-8 shadow-lg`}>
                                            <Icon size={24} className="sm:w-6 sm:h-6 lg:w-7 lg:h-7" />
                                        </div>

                                        <div className="mb-4 lg:mb-6">
                                            <span className={`text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r ${item.color} bg-clip-text text-transparent`}>
                                                {item.stat}
                                            </span>
                                            <p className="text-xs sm:text-xs md:text-sm text-slate-500 font-medium mt-1 sm:mt-2 uppercase tracking-widest">
                                                {item.subStat}
                                            </p>
                                        </div>

                                        <h3 className="text-base sm:text-xl md:text-2xl lg:text-2xl font-bold text-slate-900 mb-2 sm:mb-3 lg:mb-4">
                                            {item.title}
                                        </h3>

                                        <p className="text-xs sm:text-xs md:text-sm text-slate-600 leading-relaxed mb-4 sm:mb-6 lg:mb-8">
                                            {item.description}
                                        </p>
                                    </div>
                                );
                            })}

                            {/* Indicators Inside Content */}
                            <div className="flex gap-2 mt-6 sm:mt-8 lg:mt-12">
                                {achievements.map((_, idx) => (
                                    <div
                                        key={idx}
                                        onClick={() => setCurrentIndex(idx)}
                                        className={`h-1 sm:h-1.5 rounded-full cursor-pointer transition-all duration-500 ${idx === currentIndex ? 'w-8 sm:w-12 bg-slate-900' : 'w-2 sm:w-4 bg-slate-200 hover:bg-slate-300'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default Achievements;