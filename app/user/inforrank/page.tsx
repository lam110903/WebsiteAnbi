'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import { Award, TrendingUp, Users, Zap, Crown, CheckCircle, ArrowLeft, ShoppingCart, Wallet, Gift, Star, Clock, Flame } from 'lucide-react';

function InforRankPage() {
    const router = useRouter();
    const ranks = [
        {
            name: 'Member',
            range: '0 - 500 điểm',
            color: 'from-blue-500 via-blue-400 to-cyan-500',
            bgColor: 'bg-blue-50',
            icon: <Users className="w-12 h-12" />,
            benefits: ['Ưu đãi cơ bản', 'Tham gia khuyến mãi', 'Hỗ trợ 24/7', 'Tặng 1 voucher 50k khi lên hạng Member Plus'],
            vouchers: '0 voucher/tháng',
            description: 'Bắt đầu hành trình của bạn'
        },
        {
            name: 'Member Plus',
            range: '501 - 999 điểm',
            color: 'from-amber-500 via-orange-400 to-red-500',
            bgColor: 'bg-amber-50',
            icon: <Flame className="w-12 h-12" />,
            benefits: ['Tất cả ưu đãi của Member', 'Ưu đãi đặc biệt', 'Giảm giá 5-10%', 'Giao hàng miễn phí 100k+', 'Ưu đãi sinh nhật: Tặng 1 voucher 150k hoặc 150k tiền mặt', 'Tặng 1 voucher 150k khi lên hạng VIP Member', 'Giảm thêm 10% cho các dịch vụ như thiết kế website,lập trình phần mềm, marketing...( Mỗi tháng được sử dụng 1 lần )'],
            vouchers: '2 voucher/tháng',
            description: 'Nâng cấp nhanh hơn'
        },
        {
            name: 'VIP Member',
            range: '1000+ điểm',
            color: 'from-purple-500 via-pink-500 to-rose-500',
            bgColor: 'bg-purple-50',
            icon: <Crown className="w-12 h-12" />,
            benefits: ['Bao gồm tất cả ưu đãi của Member Plus + Member', 'Dịch vụ cao cấp', 'Giảm giá 10-15%', 'Giao hàng miễn phí', 'Ưu đãi sinh nhật: Tặng 1 voucher 300k hoặc 300k tiền mặt', 'Tặng 1 voucher hoặc tiền mặt vào dịp lễ lớn ( trị giá 500k )', 'Giảm thêm 10% cho các dịch vụ như thiết kế website,lập trình phần mềm, marketing...( Mỗi tháng được sử dụng 2 lần )', 'Ưu đãi độc quyền: Tham gia các sự kiện bốc thăm đặc biệt vào cuối năm chỉ dành cho Member Plus (giải thưởng các sản phẩm công nghệ giá trị từ 10.000.000đ trở lên)'],
            vouchers: '3 voucher/tháng',
            description: 'Đặc quyền VIP'
        },
    ];

    const upgradeMethods = [
        {
            title: 'Mua sắm',
            description: 'Mỗi đơn hàng được giao thành công = 50 điểm',
            icon: <ShoppingCart className="w-6 h-6" />,
            color: 'text-blue-600'
        },
        {
            title: 'Nạp tiền',
            description: 'Nạp 10đ = 10 điểm',
            icon: <Wallet className="w-6 h-6" />,
            color: 'text-green-600'
        },
        {
            title: 'Sử dụng dịch vụ của Anbi',
            description: 'Cộng điểm cho các dịch vụ thành công (Tùy dịch vụ sẽ có số điểm khác nhau: 50-200 điểm)',
            icon: <Gift className="w-6 h-6" />,
            color: 'text-pink-600'
        },
        {
            title: 'Tham gia sự kiện',
            description: 'Cộng điểm khi tham gia các sự kiện',
            icon: <Star className="w-6 h-6" />,
            color: 'text-yellow-600'
        },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <Header />

            <div className="max-w-6xl mx-auto px-4 py-8">
                {/* Breadcrumb */}
                <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-8 bg-white p-3 rounded-lg shadow-sm border border-gray-100">
                    <Link href="/user/account" className="hover:text-purple-600 transition-colors flex items-center gap-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                        </svg>
                        Tài khoản
                    </Link>
                    <span>/</span>
                    <span className="text-gray-800 font-medium">Nhóm Cấp Bậc</span>
                </nav>

                {/* Back Button */}
                <button
                    onClick={() => router.back()}
                    className="mb-6 flex items-center gap-2 text-gray-600 hover:text-purple-600 font-medium transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    Quay lại
                </button>

                {/* Title Section */}
                <div className="text-center mb-12">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="p-3 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full shadow-lg">
                            <Award className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900">Nhóm Cấp Bậc</h1>
                    </div>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Tích lũy điểm từ mua sắm và các hoạt động khác để nâng cấp thành viên và nhận được ưu đãi độc quyền
                    </p>
                </div>

                {/* Rank Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    {ranks.map((rank, idx) => (
                        <div
                            key={idx}
                            className={`group relative ${rank.bgColor} rounded-2xl p-8 border-2 border-transparent hover:border-purple-300 transition-all duration-300 hover:shadow-2xl`}
                        >
                            <div className="absolute inset-0 bg-gradient-to-br ${rank.color} opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity duration-300"></div>

                            <div className="relative">
                                <div className={`inline-block p-4 rounded-full bg-gradient-to-br ${rank.color} text-white mb-4 shadow-lg`}>
                                    {rank.icon}
                                </div>

                                <h3 className="text-2xl font-bold text-gray-900 mb-1">{rank.name}</h3>
                                <p className="text-sm font-medium text-gray-500 mb-4">{rank.description}</p>

                                <div className="bg-white bg-opacity-50 rounded-lg px-3 py-2 mb-4 inline-block">
                                    <p className="text-sm font-semibold text-gray-700">{rank.range}</p>
                                </div>

                                <div className="space-y-2 mb-6">
                                    {rank.benefits.map((benefit, i) => (
                                        <div key={i} className="flex items-start gap-2">
                                            <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                            <span className="text-sm text-gray-700">{benefit}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-4 border-t border-gray-200">
                                    <p className="text-sm font-bold text-purple-600">{rank.vouchers}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* How to Upgrade */}
                <div className="bg-white rounded-2xl shadow-lg p-8 mb-12 border border-gray-100">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-3 bg-blue-100 rounded-full">
                            <TrendingUp className="w-6 h-6 text-blue-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900">Cách Nâng Cấp</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {upgradeMethods.map((method, idx) => (
                            <div
                                key={idx}
                                className="group bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200 hover:border-purple-300 hover:shadow-lg transition-all duration-300"
                            >
                                <div className={`inline-block p-3 rounded-lg bg-white mb-4 ${method.color} group-hover:shadow-md transition-shadow`}>
                                    {method.icon}
                                </div>
                                <h4 className="font-bold text-gray-900 mb-2">{method.title}</h4>
                                <p className="text-sm text-gray-600 leading-relaxed">{method.description}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Notes */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl p-8 shadow-sm">
                    <div className="flex items-start gap-3 mb-6">
                        <div className="p-2 bg-blue-100 rounded-full flex-shrink-0">
                            <Clock className="w-5 h-5 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Lưu ý quan trọng</h3>
                    </div>
                    <ul className="space-y-3 text-sm text-gray-700">
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Cập nhật hàng ngày:</strong> Điểm được cập nhật tự động vào cuối mỗi ngày</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Hạn sử dụng:</strong> Điểm có hiệu lực trong 12 tháng kể từ ngày nhận</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Xếp hạng:</strong> Dựa trên tổng điểm 12 tháng gần nhất</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Duy trì:</strong> Xếp hạng sẽ được giữ nguyên trong 6 tháng nếu không có giao dịch mới</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Thăng hạng:</strong> Hệ thống chúng tôi sẽ tự động thăng hạng khi đạt đủ điểm yêu cầu (nếu chưa được thăng hạng khi đủ điểm hãy liên hệ chúng tôi để được hỗ trợ)</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-blue-600 font-bold">•</span>
                            <span><strong>Voucher:</strong> Voucher được cấp sẽ là voucher dùng cho các sản phẩm số và linh kiện phần cứng của Anbi</span>
                        </li>
                    </ul>
                </div>
            </div>

            <Footer />
        </div>
    );
}

export default InforRankPage;
