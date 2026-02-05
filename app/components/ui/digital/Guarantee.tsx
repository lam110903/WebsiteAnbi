'use client';
import React from 'react';
import { CheckCircle, ArrowRightLeft, Truck, Headphones, Award } from 'lucide-react';

interface GuaranteeItem {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
}

function Guarantee() {
    const guaranteeItems: GuaranteeItem[] = [
        {
            icon: <CheckCircle className="w-5 h-5 md:w-6 md:h-6" />,
            title: 'Thương hiệu đảm bảo',
            subtitle: 'Nhập khẩu, bảo hành chính hãng',
        },
        {
            icon: <ArrowRightLeft className="w-5 h-5 md:w-6 md:h-6" />,
            title: 'Đổi trả dễ dàng',
            subtitle: 'Chính sách linh hoạt, đổi trả nhanh chóng',
        },
        {
            icon: <Truck className="w-5 h-5 md:w-6 md:h-6" />,
            title: 'Giao hàng tận nơi',
            subtitle: 'Vận chuyển toàn quốc',
        },
        {
            icon: <Award className="w-5 h-5 md:w-6 md:h-6" />,
            title: 'Sản phẩm tốt',
            subtitle: 'Đảm bảo tương thích độ bền cao',
        },
        {
            icon: <Headphones className="w-5 h-5 md:w-6 md:h-6" />,
            title: 'Hỗ trợ 24/7',
            subtitle: 'Tận tâm chu đáo',
        },
    ];

    return (
        <section className="w-full bg-[#f8fafc] py-10 md:py-14">
            <div className="max-w-[1600px] mx-auto px-4">
                {/* Container bên ngoài được bo tròn và đổ bóng */}
                <div className="bg-white rounded-[2rem] md:rounded-[3rem] p-4 md:p-8 shadow-sm border border-slate-100">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-2">
                        {guaranteeItems.map((item, index) => (
                            <div
                                key={index}
                                className={`
                                    group flex flex-row lg:flex-col items-center gap-3 lg:gap-4 p-3 md:p-4
                                    rounded-2xl transition-all duration-300 hover:bg-orange-50/50
                                    ${index === 4 ? "col-span-2 md:col-span-1" : ""}
                                    relative
                                `}
                            >
                                {/* Icon Box */}
                                <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500 transition-all duration-300 group-hover:bg-orange-500 group-hover:text-white">
                                    {item.icon}
                                </div>

                                {/* Text Content */}
                                <div className="text-left lg:text-center">
                                    <h3 className="font-bold text-slate-800 text-[13px] md:text-sm lg:text-[15px] leading-tight mb-0.5">
                                        {item.title}
                                    </h3>
                                    <p className="text-slate-500 text-[11px] md:text-xs leading-tight line-clamp-1 opacity-80">
                                        {item.subtitle}
                                    </p>
                                </div>

                                {/* Đường kẻ phân cách dọc - Chỉ hiện trên màn hình lớn (LG) */}
                                {index !== guaranteeItems.length - 1 && (
                                    <div className="hidden lg:block absolute right-0 top-1/2 -translate-y-1/2 w-px h-8 bg-slate-100"></div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

export default Guarantee;