'use client';
import React from 'react';
import Link from 'next/link';
import { FaCheck, FaRocket, FaCrown, FaStar, FaExternalLinkAlt } from 'react-icons/fa';

interface PricingPlan {
    id: string;
    name: string;
    price: string;
    priceNote?: string;
    description: string;
    gradient: string;
    buttonGradient: string;
    accent: string;
    icon: React.ReactNode;
    popular?: boolean;
    features: {
        title: string;
        items: string[];
        link?: string;
    }[];
}

const pricingPlans: PricingPlan[] = [
    {
        id: 'basic',
        name: 'GÓI CƠ BẢN',
        price: '1 - 3 Triệu',
        description: 'Thiết kế theo mẫu có sẵn',
        gradient: 'from-cyan-400 via-blue-500 to-purple-500',
        buttonGradient: 'from-cyan-500 to-blue-600',
        accent: 'text-blue-600',
        icon: <FaStar className="w-5 h-5" />,
        features: [
            {
                title: 'Module website',
                items: ['Chức năng cơ bản Website'],
                link: '/services/design-web'
            },
            {
                title: 'Phần tích hợp',
                items: [
                    'Dành cho: Sinh viên/Nhà khởi nghiệp mới tập tành làm website',
                    'Thời gian hoàn thành: 1 - 3 ngày làm việc',
                    'Tên miền (Domain) cơ bản (Miễn phí 1 năm)',
                    'Hosting (Lưu trữ) cơ bản (Miễn phí 1 năm)',
                    'Live chat messenger/zalo (Tích hợp mã nhúng)',
                    'Google Analytics cơ bản',
                    'Tối ưu hóa hình ảnh cơ bản (5 ảnh đầu tiên)',
                    'Tối ưu hóa tốc độ tải trang (Cấp độ Basic)',
                    'Tư vấn nội dung (Content) chuẩn SEO (1 buổi)',
                    'Bàn giao mã nguồn và hướng dẫn sử dụng',
                    'Hỗ trợ kỹ thuật: Qua Email/Zalo trong giờ hành chính',
                    'Bảo hành: 1 tháng kể từ ngày bàn giao'
                ]
            }
        ]
    },
    {
        id: 'advanced',
        name: 'GÓI NÂNG CAO',
        price: 'Từ 7 - 10 Triệu',
        description: 'Tùy biến giao diện theo yêu cầu',
        gradient: 'from-purple-400 via-pink-500 to-red-500',
        buttonGradient: 'from-purple-500 to-pink-600',
        accent: 'text-purple-600',
        icon: <FaRocket className="w-5 h-5" />,
        popular: true,
        features: [
            {
                title: 'Module website',
                items: ['Chức năng cơ bản Website'],
                link: '/services/design-web'
            },
            {
                title: 'Phần tích hợp',
                items: [
                    'Dành cho: Doanh nghiệp vừa và nhỏ muốn có website chuyên nghiệp',
                    'Thời gian hoàn thành: 3 - 5 ngày làm việc',
                    'Tên miền (Domain) TLD quốc tế (Miễn phí 1 năm)',
                    'Hosting SSD tốc độ cao (Miễn phí 1 năm)',
                    'Live chat messenger/zalo (Tích hợp API)',
                    'Google Analytics và Google Search Console',
                    'Tối ưu hóa hình ảnh toàn bộ nội dung (Tối đa 50 ảnh)',
                    'Tối ưu hóa tốc độ tải trang (Cấp độ Standard)',
                    'Tư vấn chiến lược SEO tổng thể (3 buổi)',
                    'Tích hợp Google Maps & các mạng xã hội',
                    'Hỗ trợ kỹ thuật: 24/7 qua Zalo/Điện thoại',
                    'Bảo hành: 6 tháng và Hỗ trợ chỉnh sửa nhỏ miễn phí'
                ]
            }
        ]
    },
    {
        id: 'premium',
        name: 'GÓI CAO CẤP',
        price: 'Từ 15 - 20 Triệu',
        description: 'Thiết kế đặc biệt theo yêu cầu',
        gradient: 'from-orange-400 via-pink-500 to-purple-500',
        buttonGradient: 'from-orange-500 to-pink-600',
        accent: 'text-orange-600',
        icon: <FaCrown className="w-5 h-5" />,
        features: [
            {
                title: 'Module website',
                items: ['Chức năng theo yêu cầu / Thiết kế độc quyền'],
            },
            {
                title: 'Phần tích hợp',
                items: [
                    'Dành cho: Doanh nghiệp lớn/Hệ thống cần phát triển tính năng riêng biệt',
                    'Thời gian hoàn thành: 15 - 45 ngày làm việc (Theo tính năng)',
                    'Tên miền (Domain) cao cấp (Miễn phí 1 năm)',
                    'Sử dụng Hosting/VPS chuyên dụng tốc độ cao (Miễn phí 1 năm)',
                    'Băng thông không giới hạn',
                    'Chứng chỉ bảo mật SSL vĩnh viễn (HTTPS)',
                    'Tối ưu hóa hình ảnh, video (Không giới hạn)',
                    'Tối ưu hóa tốc độ tải trang (Cấp độ Performance)',
                    'Tư vấn chiến lược Marketing Online/SEO chuyên sâu',
                    'Thiết kế Logo & Bộ nhận diện thương hiệu (Gói cơ bản)',
                    'Tích hợp Hệ thống thanh toán/API bên thứ 3 theo yêu cầu',
                    'Bảo hành: 12 tháng, Hỗ trợ Ưu tiên và Cập nhật định kỳ'
                ]
            }
        ]
    }
];

function PriceQuote() {
    return (
        <section className="py-14 px-4 bg-gradient-to-b from-gray-50 to-white">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-10">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-4 py-1.5 text-xs font-semibold tracking-wide text-orange-600 mb-4">
                        Bảng giá dịch vụ
                    </span>
                    <h2 className="text-2xl md:text-4xl font-bold text-gray-900 mb-3 tracking-tight leading-snug">
                        Bảng báo giá thiết kế Website / Phần mềm{' '}
                        <span className="bg-gradient-to-r from-orange-600 to-pink-500 bg-clip-text text-transparent">
                            trọn gói
                        </span>
                    </h2>
                    <p className="text-gray-600 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
                        Chọn gói dịch vụ phù hợp với nhu cầu của bạn. Tất cả các gói đều bao gồm hỗ trợ kỹ thuật 24/7.
                    </p>
                </div>

                {/* Pricing Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    {pricingPlans.map((plan) => {
                        const detailSection = plan.features[plan.features.length - 1];
                        const moduleSection = plan.features.length > 1 ? plan.features[0] : null;

                        return (
                            <div
                                key={plan.id}
                                className={`relative bg-white rounded-2xl shadow-md overflow-hidden transition-shadow duration-300 flex flex-col hover:shadow-xl ${plan.popular ? 'ring-2 ring-purple-500 md:-translate-y-2' : ''
                                    }`}
                            >
                                {/* Popular Badge */}
                                {plan.popular && (
                                    <div className="absolute top-3 right-3 z-10">
                                        <span className="px-2.5 py-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[11px] font-bold rounded-full shadow-md">
                                            PHỔ BIẾN
                                        </span>
                                    </div>
                                )}

                                {/* Header with Gradient */}
                                <div className={`bg-gradient-to-r ${plan.gradient} px-6 py-6 text-center text-white relative overflow-hidden`}>
                                    <div className="absolute -top-6 -left-6 w-24 h-24 bg-white/10 rounded-full" />
                                    <div className="absolute -bottom-8 -right-4 w-20 h-20 bg-white/10 rounded-full" />

                                    <div className="relative z-10">
                                        <div className="w-11 h-11 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center mx-auto mb-3">
                                            {plan.icon}
                                        </div>
                                        <h3 className="text-sm font-bold tracking-wide mb-2 opacity-90">{plan.name}</h3>
                                        <div className="text-3xl font-extrabold mb-3">{plan.price}</div>
                                        <p className="text-xs font-medium text-white/85 leading-snug px-2">
                                            {plan.description}
                                        </p>
                                    </div>
                                </div>

                                {/* Features */}
                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="flex-1">
                                        {moduleSection && (
                                            <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-gray-100">
                                                <span className="text-xs font-semibold text-gray-500">
                                                    {moduleSection.items[0]}
                                                </span>
                                                {moduleSection.link && (
                                                    <Link
                                                        href={moduleSection.link}
                                                        className={`inline-flex items-center gap-1 shrink-0 text-xs font-semibold ${plan.accent} hover:underline`}
                                                    >
                                                        Xem mẫu
                                                        <FaExternalLinkAlt className="w-2.5 h-2.5" />
                                                    </Link>
                                                )}
                                            </div>
                                        )}

                                        <ul className="space-y-2">
                                            {detailSection.items.map((item, itemIdx) => (
                                                <li key={itemIdx} className="flex items-start gap-2.5">
                                                    <span className="shrink-0 w-4 h-4 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                                                        <FaCheck className="w-2 h-2 text-green-600" />
                                                    </span>
                                                    <span className="text-gray-600 text-[13px] leading-5">{item}</span>
                                                </li>
                                            ))}
                                        </ul>

                                    </div>

                                    {/* CTA Button */}
                                    <a
                                        href="#contact-form"
                                        className={`w-full mt-5 py-3 bg-gradient-to-r ${plan.buttonGradient} text-white text-sm font-bold rounded-xl shadow-md transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center`}
                                    >
                                        Đăng Ký
                                    </a>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export default PriceQuote;