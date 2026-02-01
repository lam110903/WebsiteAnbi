'use client';
import React from 'react';
import Header from '../../../../components/layout/Header';
import Footer from '../../../../components/layout/Footer';
import { Award, TrendingUp, Users, Zap, Crown, CheckCircle } from 'lucide-react';

function InforRankPage() {
    const ranks = [
        {
            name: 'Member',
            range: '0 - 500 điểm',
            color: 'from-blue-500 to-cyan-500',
            icon: <Users className="w-10 h-10" />,
            benefits: ['Ưu đãi cơ bản', 'Tham gia khuyến mãi', 'Hỗ trợ cơ bản'],
            vouchers: '0 voucher/tháng'
        },
        {
            name: 'Member Plus',
            range: '501 - 999 điểm',
            color: 'from-amber-500 to-orange-500',
            icon: <Zap className="w-10 h-10" />,
            benefits: ['Ưu đãi đặc biệt', 'Giảm giá 5-10%', 'Giao hàng miễn phí 100k+'],
            vouchers: '2 voucher/tháng'
        },
        {
            name: 'VIP Member',
            range: '1000+ điểm',
            color: 'from-purple-500 to-pink-500',
            icon: <Crown className="w-10 h-10" />,
            benefits: ['Dịch vụ cao cấp', 'Giảm giá 10-15%', 'Giao hàng miễn phí'],
            vouchers: '3 voucher/tháng'
        },
    ];

    const upgradeMethods = [
        { title: 'Mua sắm', description: 'Mỗi 1đ = 1 điểm' },
        { title: 'Nạp tiền', description: 'Mỗi 10kđ = 1 điểm' },
        { title: 'Đánh giá SP', description: '10 điểm/bình luận' },
        { title: 'Giới thiệu', description: '50 điểm/lần' },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <div className="max-w-5xl mx-auto px-4 py-8">
                {/* Title */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center justify-center gap-2 mb-2">
                        <Award className="w-8 h-8 text-purple-600" />
                        Nhóm Cấp Bậc
                    </h1>
                    <p className="text-gray-600">Tích lũy điểm và nâng cấp để nhận ưu đãi tốt hơn</p>
                </div>

                {/* Rank Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    {ranks.map((rank, idx) => (
                        <div key={idx} className={`bg-gradient-to-r ${rank.color} rounded-lg p-5 text-white shadow-lg`}>
                            <div className="flex items-center gap-3 mb-3">
                                {rank.icon}
                                <div>
                                    <h3 className="font-bold text-lg">{rank.name}</h3>
                                    <p className="text-sm opacity-90">{rank.range}</p>
                                </div>
                            </div>
                            <ul className="space-y-1 text-sm mb-3">
                                {rank.benefits.map((benefit, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <CheckCircle className="w-3 h-3 mt-1 flex-shrink-0" />
                                        <span>{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="text-sm font-semibold">{rank.vouchers}</div>
                        </div>
                    ))}
                </div>

                {/* How to Upgrade */}
                <div className="bg-white rounded-lg shadow p-6 mb-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-blue-600" />
                        Cách Nâng Cấp
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {upgradeMethods.map((method, idx) => (
                            <div key={idx} className="bg-gray-50 rounded p-3 text-center">
                                <h4 className="font-semibold text-sm text-gray-900 mb-1">{method.title}</h4>
                                <p className="text-xs text-gray-600">{method.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Notes */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="font-bold text-gray-900 mb-3">📌 Lưu ý quan trọng:</h3>
                    <ul className="space-y-2 text-sm text-gray-700">
                        <li>• Điểm được cập nhật hàng ngày</li>
                        <li>• Hạn sử dụng điểm: 12 tháng</li>
                        <li>• Xếp hạng dựa trên điểm 12 tháng gần nhất</li>
                        <li>• Duy trì rank 6 tháng nếu không giao dịch</li>
                    </ul>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default InforRankPage;