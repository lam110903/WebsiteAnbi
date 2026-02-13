'use client';
import React, { useRef, useEffect, useState, RefObject } from 'react';
import { Zap, Target, Users, Shield, TrendingUp, Lightbulb } from 'lucide-react';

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

function Distinctive() {
    const sectionRef = useRef<HTMLElement>(null);
    const isVisible = useInView(sectionRef);

    const distinctive = [
        {
            icon: Zap,
            title: "Chiến Lược Nhanh Chóng",
            description: "Triển khai chiến dịch trong thời gian ngắn nhất với kết quả tối ưu. Không chậm trễ, chỉ hành động.",
            color: "from-orange-500 to-amber-500"
        },
        {
            icon: Target,
            title: "Tập Trung Vào Kết Quả",
            description: "Mỗi quyết định được dựa trên dữ liệu thực. KPI rõ ràng, đo lường cụ thể, báo cáo minh bạch.",
            color: "from-blue-500 to-cyan-500"
        },
        {
            icon: Users,
            title: "Đội Ngũ Chuyên Gia",
            description: "Nhóm SEO, Digital Marketing, Copywriter, Designer hơn 8 năm kinh nghiệm. Mỗi người là chuyên gia.",
            color: "from-purple-500 to-pink-500"
        },
        {
            icon: Shield,
            title: "An Toàn & Uy Tín",
            description: "Tuân thủ đầy đủ quy định Google, không hack cách, không spam. Xây dựng nền tảng bền vững lâu dài. Nếu SEO không vào top thì chúng tôi sẽ hoàn lại 100% số tiền đã nhận.",
            color: "from-green-500 to-emerald-500"
        },
        {
            icon: TrendingUp,
            title: "Tăng Trưởng Bền Vững",
            description: "Không chỉ tăng traffic tạm thời mà xây dựng sự phát triển lâu dài cho doanh nghiệp của bạn.",
            color: "from-rose-500 to-red-500"
        },
        {
            icon: Lightbulb,
            title: "Giải Pháp Sáng Tạo",
            description: "Không theo lối mòn. Chúng tôi tư duy ngoài hộp để tìm ra cơ hội mà đối thủ bỏ qua.",
            color: "from-yellow-500 to-orange-400"
        }
    ];

    return (
        <section
            ref={sectionRef}
            className={`py-24 px-4 transition-all duration-1000 ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
                }`}
        >
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="flex flex-col items-center justify-center mb-16 gap-4">
                    <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight text-center">
                        Điểm <span className="text-orange-600">Khác Biệt</span> Của Chúng Tôi
                    </h2>
                    <div className="w-20 h-1.5 bg-gradient-to-r from-orange-600 to-amber-500 rounded-full"></div>
                    <p className="text-lg text-slate-600 text-center max-w-2xl mt-4">
                        Những gì làm cho chúng tôi trở thành đối tác tối ưu của doanh nghiệp bạn
                    </p>
                </div>

                {/* Distinctive Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {distinctive.map((item, idx) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={idx}
                                className="group relative bg-white border border-slate-100 rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
                            >
                                {/* Icon Background */}
                                <div className={`absolute -top-6 left-8 w-14 h-14 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-lg`}>
                                    <Icon size={28} />
                                </div>

                                {/* Content */}
                                <div className="pt-8">
                                    <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-orange-600 transition-colors">
                                        {item.title}
                                    </h3>
                                    <p className="text-slate-600 leading-relaxed text-sm">
                                        {item.description}
                                    </p>
                                </div>

                                {/* Decorative Line */}
                                <div className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r ${item.color} rounded-full w-0 group-hover:w-full transition-all duration-300`}></div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export default Distinctive;