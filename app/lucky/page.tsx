"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Footer from '../components/layout/Footer';
import useFirebaseAuth from '../hooks/useFirebaseAuth';

interface PrizeProduct {
    id: number;
    name: string;
    image: string;
    probability: number;
    rank: 'none' | 'first' | 'second' | 'third';
    price: number;
    bonusBalance?: number;
    code?: string;
    description?: string;
}

import Prize from '../components/ui/lucky/prize';
import Winner from '../components/ui/lucky/list of winners';
import LoginModal from '../components/ui/LoginModal';
import NotificationModal from '../components/ui/lucky/notification';
import ResultModal from '../components/ui/lucky/result-modal';
import { X, Trophy, Settings, Star, User, Menu, LogOut } from 'lucide-react';

function LuckyWheel() {
    const { user, signInWithGoogle, signOut } = useFirebaseAuth();
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [showRulesModal, setShowRulesModal] = useState(false);
    const [showPrizesModal, setShowPrizesModal] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showNotificationModal, setShowNotificationModal] = useState(false);
    const [showResultModal, setShowResultModal] = useState(false);
    const [selectedPrize, setSelectedPrize] = useState<PrizeProduct | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [products, setProducts] = useState<PrizeProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [userBalance, setUserBalance] = useState(0);
    const spinAudioRef = useRef<HTMLAudioElement | null>(null);
    const [isMobileView, setIsMobileView] = useState(false);
    const [expandedDescriptions, setExpandedDescriptions] = useState<Record<number, boolean>>({});

    const toggleExpand = (id: number) => {
        setExpandedDescriptions(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Trạng thái đăng nhập từ Firebase
    const isLoggedIn = !!user;
    const userName = user?.displayName || 'User';

    // Load user balance
    useEffect(() => {
        const loadUserBalance = async () => {
            if (!user) {
                setUserBalance(0);
                return;
            }

            try {
                const token = await user.getIdToken();
                const response = await fetch('/api/user/coins', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setUserBalance(data.balance || 0);
                } else {
                    console.error('Failed to load user balance');
                    setUserBalance(0);
                }
            } catch (error) {
                console.error('Error loading user balance:', error);
                setUserBalance(0);
            }
        };

        loadUserBalance();
    }, [user]);

    // Load sản phẩm từ API
    useEffect(() => {
        const loadProducts = async () => {
            try {
                const response = await fetch('/api/admin/lucky-wheel');
                if (response.ok) {
                    const data = await response.json();
                    console.log('Products loaded in Lucky page:', data.products);
                    if (data.products && data.products.length > 0) {
                        // Log để kiểm tra giá
                        data.products.forEach((p: PrizeProduct) => {
                            console.log(`Product: ${p.name}, Price: ${p.price}`);
                        });
                        setProducts(data.products);
                    }
                }
            } catch (error) {
                console.error('Lỗi khi load sản phẩm:', error);
            } finally {
                setLoading(false);
            }
        };
        loadProducts();
    }, []);

    // Detect small/mobile viewport to enlarge the wheel on phones
    useEffect(() => {
        const checkMobile = () => {
            if (typeof window === 'undefined') return;
            setIsMobileView(window.innerWidth <= 640);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Show a full-page loading screen while products are being fetched
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#fbfcff] text-slate-800">
                <div className="text-center">
                    <div className="mx-auto mb-4 animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent" />
                    <p className="text-lg font-semibold">Đang vào trang, vui lòng chờ...</p>
                </div>
            </div>
        );
    }

    // Logic chọn sản phẩm theo tỷ lệ với quy tắc đặc biệt
    const selectPrizeByProbability = () => {
        // Lọc và tính trọng số cho từng sản phẩm
        const weightedProducts = products.map(product => {
            let weight = 0;

            if (product.probability >= 0 && product.probability <= 3) {
                // 0-3%: Không bao giờ quay vào
                weight = 0;
            } else if (product.probability >= 4 && product.probability <= 5) {
                // 4-5%: Tỷ lệ thấp nhất
                weight = product.probability * 0.5; // Giảm 50%
            } else if (product.probability >= 6 && product.probability <= 8) {
                // 6-8%: Tỷ lệ random thấp
                weight = product.probability * 0.8; // Giảm 20%
            } else if (product.probability >= 9 && product.probability <= 10) {
                // 9-10%: Tỷ lệ cao (giữ nguyên hoặc tăng)
                weight = product.probability * 1.5; // Tăng 50%
            } else {
                // Các tỷ lệ khác (nếu có)
                weight = product.probability;
            }

            return { ...product, weight };
        }).filter(p => p.weight > 0); // Loại bỏ sản phẩm có trọng số 0

        if (weightedProducts.length === 0) {
            // Nếu không có sản phẩm nào có trọng số, lấy bất kỳ
            return products[0];
        }

        // Tính tổng trọng số
        const totalWeight = weightedProducts.reduce((sum, p) => sum + p.weight, 0);

        // Random theo trọng số
        const random = Math.random() * totalWeight;
        let cumulative = 0;

        for (const product of weightedProducts) {
            cumulative += product.weight;
            if (random <= cumulative) {
                return product;
            }
        }

        // Fallback
        return weightedProducts[weightedProducts.length - 1];
    };

    const handleSpin = async () => {
        if (isSpinning || products.length === 0) return;

        // Kiểm tra đăng nhập
        if (!user) {
            setShowLoginModal(true);
            return;
        }

        // Kiểm tra số dư tài khoản (giá 1 lượt quay là 50,000đ)
        const spinCost = 50000;
        if (userBalance < spinCost) {
            setShowNotificationModal(true);
            return;
        }

        // Trừ số dư trước khi quay
        try {
            const token = await user.getIdToken();
            const response = await fetch('/api/user/coins', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ coins: spinCost, action: 'subtract', useBalance: true })
            });

            if (!response.ok) {
                alert('Lỗi khi trừ số dư. Vui lòng thử lại.');
                return;
            }

            const data = await response.json();
            setUserBalance(data.balance || 0);
        } catch (error) {
            console.error('Error deducting balance:', error);
            alert('Lỗi khi trừ số dư. Vui lòng thử lại.');
            return;
        }

        // Phát âm thanh khi bắt đầu quay
        if (spinAudioRef.current) {
            spinAudioRef.current.currentTime = 0;
            spinAudioRef.current.play().catch(err => {
                console.error('Lỗi khi phát âm thanh:', err);
            });
        }

        setIsSpinning(true);

        // Chọn sản phẩm dựa trên tỷ lệ
        const selectedProduct = selectPrizeByProbability();
        const selectedIndex = products.findIndex(p => p.id === selectedProduct.id);

        // Tính góc để dừng tại sản phẩm được chọn
        const degreesPerSlice = 360 / products.length;
        const targetAngle = selectedIndex * degreesPerSlice + degreesPerSlice / 2;

        // Quay tối thiểu 5 vòng + góc đích
        const newRotation = 1800 + (360 - targetAngle);

        setRotation(newRotation);

        setTimeout(async () => {
            setIsSpinning(false);

            // Cộng tiền thưởng nếu sản phẩm có bonusBalance
            let finalBalance = userBalance;
            if (selectedProduct.bonusBalance && selectedProduct.bonusBalance > 0) {
                try {
                    const token = await user!.getIdToken();
                    const response = await fetch('/api/user/coins', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            coins: selectedProduct.bonusBalance,
                            action: 'add',
                            useBalance: true
                        })
                    });

                    if (response.ok) {
                        const data = await response.json();
                        finalBalance = data.balance || 0;
                        setUserBalance(finalBalance);
                    }
                } catch (error) {
                    console.error('Error adding bonus:', error);
                }
            }

            // Lưu lịch sử quay vào MongoDB
            try {
                const token = await user!.getIdToken();
                await fetch('/api/admin/spin-history', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        uid: user!.uid,
                        userEmail: user!.email || '',
                        userName: user!.displayName || user!.email || 'Unknown',
                        prizeId: selectedProduct.id,
                        prizeName: selectedProduct.name,
                        prizeCode: selectedProduct.code || '',
                        bonusReceived: selectedProduct.bonusBalance || 0,
                        userBalanceAfterSpin: finalBalance,
                        userTotalRecharged: 0
                    })
                });

                // Gửi thông báo về Telegram
                try {
                    await fetch('/api/spin-lucky-wheel', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            name: user!.displayName || user!.email || 'Unknown',
                            gmail: user!.email || '',
                            prize: selectedProduct.name,
                            prizeIndex: selectedProduct.id,
                            description: selectedProduct.description || '',
                            code: selectedProduct.code ? selectedProduct.code.slice(0, 8) : '',
                            price: selectedProduct.price || 0
                        })
                    });
                } catch (err) {
                    console.error('Gửi Telegram thất bại:', err);
                }

                // Dispatch custom event để trigger refresh danh sách winners
                window.dispatchEvent(new Event('spinCompleted'));
            } catch (error) {
                console.error('Error saving spin history:', error);
            }

            // Hiển thị modal kết quả
            setSelectedPrize({
                ...selectedProduct,
                description: selectedProduct.description || '',
                code: selectedProduct.code ? selectedProduct.code.slice(0, 8) : '',
                price: selectedProduct.price || 0
            });
            setShowResultModal(true);

            // Reset về góc cuối
            setRotation(newRotation % 360);
        }, 4000);
    };

    return (
        <div className="min-h-screen bg-[#fbfcff] text-slate-800 font-sans selection:bg-orange-500/20">
            {/* Header với menu đầy đủ */}
            <header className="fixed top-0 w-full z-50 backdrop-blur-md bg-white/70 border-b border-slate-100">
                <div className="container mx-auto px-4 md:px-6 py-3 md:py-4">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <Link href="/" className="flex items-center space-x-2 md:space-x-3 group">
                            <Image
                                src="/logo.png"
                                alt="AnBi"
                                width={52}
                                height={52}
                                className="rounded-full object-cover"
                            />
                            <span className="text-base md:text-xl font-black tracking-tight text-slate-900">
                                Anbi <span className="text-orange-500">Lucky</span>
                            </span>
                        </Link>

                        {/* Menu Navigation - Desktop */}
                        <nav className="hidden lg:flex items-center space-x-8 text-sm font-medium">
                            <Link href="/" className="text-slate-600 hover:text-orange-500 transition-colors">
                                Trang chủ
                            </Link>
                            <Link href="/contact" className="text-slate-600 hover:text-orange-500 transition-colors">
                                Liên hệ
                            </Link>
                            <button onClick={() => setShowPrizesModal(true)} className="text-slate-600 hover:text-orange-500 transition-colors flex items-center gap-1">
                                <Trophy size={16} />
                                Các giải thưởng
                            </button>
                            <button onClick={() => setShowRulesModal(true)} className="text-slate-600 hover:text-orange-500 transition-colors">
                                Thể lệ quay
                            </button>
                        </nav>

                        {/* User Section */}
                        <div className="flex items-center space-x-2 md:space-x-4">
                            {isLoggedIn ? (
                                <div className="flex items-center space-x-2 md:space-x-3 flex-nowrap">
                                    {/* Số lượt quay */}
                                    <div className="flex items-center space-x-1 md:space-x-2 bg-orange-50 px-2 md:px-3 py-1.5 md:py-2 rounded-full flex-shrink-0 whitespace-nowrap">
                                        <Trophy className="w-3 h-3 md:w-4 md:h-4 text-orange-600" />
                                        <span className="text-xs md:text-sm font-bold text-orange-600">{Math.floor(userBalance / 50000)} lượt</span>
                                    </div>
                                    {/* Số dư tài khoản */}
                                    <div className="flex items-center space-x-1 md:space-x-2 bg-green-50 px-2 md:px-3 py-1.5 md:py-2 rounded-full flex-shrink-0 whitespace-nowrap">
                                        <span className="text-sm md:text-base font-bold text-green-600">{userBalance.toLocaleString()} đ</span>
                                    </div>
                                    {/* Tên user - Ẩn trên mobile nhỏ */}
                                    <div className="hidden sm:flex items-center space-x-2 bg-slate-100 px-3 py-2 rounded-full">
                                        <User className="w-4 h-4 text-slate-600" />
                                        <span className="text-sm md:text-base font-semibold text-slate-700">{userName}</span>
                                    </div>
                                    {/* Logout Button */}
                                    <button
                                        onClick={signOut}
                                        className="p-2 hover:bg-red-50 rounded-full text-red-500 transition-colors"
                                        title="Đăng xuất"
                                    >
                                        <LogOut size={18} />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setShowLoginModal(true)}
                                    className="bg-gradient-to-r from-orange-500 to-red-600 text-white px-3 md:px-6 py-1.5 md:py-2 text-sm md:text-base rounded-full font-semibold hover:shadow-lg hover:shadow-orange-300 transition-all"
                                >
                                    Đăng nhập
                                </button>
                            )}

                            {/* Mobile Menu Button */}
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden p-2 hover:bg-slate-100 rounded-full text-slate-600"
                            >
                                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>

                            {/* Settings - Hidden on small mobile */}
                            {/* <button className="hidden md:block p-2 hover:bg-slate-100 rounded-full text-slate-500">
                                <Settings size={20} />
                            </button> */}
                        </div>
                    </div>

                    {/* Mobile Menu */}
                    {mobileMenuOpen && (
                        <nav className="lg:hidden mt-4 pb-4 border-t border-slate-100 pt-4 space-y-3">
                            <Link
                                href="/"
                                className="block text-slate-600 hover:text-orange-500 transition-colors py-2"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                Trang chủ
                            </Link>
                            <Link
                                href="/contact"
                                className="block text-slate-600 hover:text-orange-500 transition-colors py-2"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                Liên hệ
                            </Link>
                            <button
                                onClick={() => {
                                    setShowRulesModal(true);
                                    setMobileMenuOpen(false);
                                }}
                                className="block text-slate-600 hover:text-orange-500 transition-colors py-2 text-left w-full"
                            >
                                Thể lệ quay
                            </button>
                            <button
                                onClick={() => {
                                    setShowPrizesModal(true);
                                    setMobileMenuOpen(false);
                                }}
                                className="block text-slate-600 hover:text-orange-500 transition-colors py-2 text-left w-full"
                            >
                                Các giải thưởng
                            </button>
                            {isLoggedIn && (
                                <div className="sm:hidden flex items-center space-x-2 bg-slate-100 px-3 py-2 rounded-lg mt-2">
                                    <User className="w-4 h-4 text-slate-600" />
                                    <span className="text-sm font-semibold text-slate-700">{userName}</span>
                                </div>
                            )}
                        </nav>
                    )}
                </div>
            </header>

            <main className="relative pt-16 md:pt-20 pb-6 md:pb-8 overflow-hidden bg-gradient-to-b from-orange-50/30 via-white to-orange-50/20">
                <div className="container mx-auto px-4 max-w-6xl">
                    {/* Tiêu đề và mô tả */}
                    <div className="text-center mb-3 md:mb-4">
                        <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-600 px-2 py-1.5 rounded-full text-[10px] md:text-xs font-bold tracking-wider uppercase mb-2 md:mb-3 mt-2 md:mt-4">
                            <Trophy size={14} className="animate-bounce" /> Vòng Quay Công Nghệ
                        </div>

                    </div>

                    {/* Vòng quay ở giữa */}
                    <div className="relative flex justify-center items-center mb-3 md:mb-4 py-3 md:py-4">
                        {/* Container nổi bật cho vòng quay */}
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-100/40 via-yellow-50/40 to-orange-100/40 rounded-3xl blur-3xl opacity-60"></div>

                        {/* Viền ngoài chứa đèn LED */}
                        <div className="relative p-2 md:p-3 lg:p-4 bg-white rounded-full shadow-[0_0_60px_rgba(251,146,60,0.3)] border-2 border-orange-100">

                            {/* Các bóng đèn LED chạy quanh */}
                            {[...Array(16)].map((_, i) => {
                                const angle = (i * 360) / 16;
                                const distance = 'calc(50% + min(130px, 18vw))';
                                return (
                                    <div
                                        key={i}
                                        className={`absolute w-2 h-2 md:w-2.5 md:h-2.5 lg:w-3 lg:h-3 rounded-full z-30 transition-all duration-300 ${isSpinning ? 'animate-pulse scale-125' : 'scale-100'}`}
                                        style={{
                                            top: '50%',
                                            left: '50%',
                                            transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${distance})`,
                                            backgroundColor: i % 2 === 0 ? '#fb923c' : '#fde047',
                                            boxShadow: `0 0 ${isSpinning ? '15px' : '10px'} ${i % 2 === 0 ? '#fb923c' : '#fde047'}`
                                        }}
                                    />
                                );
                            })}

                            {/* Vòng quay chính */}
                            {loading ? (
                                <div className={`${isMobileView ? 'w-[380px] h-[380px] xs:w-[400px] xs:h-[400px] sm:w-[420px] sm:h-[420px]' : 'w-[260px] h-[260px] xs:w-[290px] xs:h-[290px] sm:w-[340px] sm:h-[340px]'} md:w-[380px] md:h-[380px] lg:w-[450px] lg:h-[450px] flex items-center justify-center`}>
                                    <p className="text-gray-500">Đang tải...</p>
                                </div>
                            ) : products.length === 0 ? (
                                <div className={`${isMobileView ? 'w-[380px] h-[380px] xs:w-[400px] xs:h-[400px] sm:w-[420px] sm:h-[420px]' : 'w-[260px] h-[260px] xs:w-[290px] xs:h-[290px] sm:w-[340px] sm:h-[340px]'} md:w-[380px] md:h-[380px] lg:w-[450px] lg:h-[450px] flex items-center justify-center`}>
                                    <p className="text-gray-500 text-center">Chưa có sản phẩm</p>
                                </div>
                            ) : (
                                <div
                                    className={`${isMobileView ? 'relative w-[380px] h-[380px] xs:w-[400px] xs:h-[400px] sm:w-[420px] sm:h-[420px]' : 'relative w-[260px] h-[260px] xs:w-[290px] xs:h-[290px] sm:w-[340px] sm:h-[340px]'} md:w-[380px] md:h-[380px] lg:w-[450px] lg:h-[450px] rounded-full border-[8px] md:border-[10px] lg:border-[12px] border-yellow-600 overflow-hidden shadow-[0_0_35px_rgba(251,146,60,0.4)]`}
                                    style={{
                                        transform: `rotate(${rotation}deg)`,
                                        transition: isSpinning ? 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
                                        backgroundImage: `conic-gradient(from 0deg, ${products.map((_, i) => {
                                            const deg1 = (i * 360 / products.length);
                                            const deg2 = ((i + 1) * 360 / products.length);
                                            const color = i % 2 === 0 ? '#f97316' : '#fff';
                                            return `${color} ${deg1}deg ${deg2}deg`;
                                        }).join(', ')})`
                                    }}
                                >
                                    {products.map((product, i) => {
                                        const angle = (i * 360 / products.length) + (180 / products.length);
                                        return (
                                            <div
                                                key={product.id}
                                                className="absolute top-0 left-1/2 -translate-x-1/2 h-1/2 origin-bottom flex flex-col items-center justify-start pt-3 md:pt-4 lg:pt-6 gap-1"
                                                style={{ transform: `rotate(${angle}deg)` }}
                                            >
                                                {/* Hình ảnh sản phẩm */}
                                                {product.image && (
                                                    <div className={`${isMobileView ? 'relative w-14 h-14 md:w-16 md:h-16 lg:w-14 lg:h-14' : 'relative w-10 h-10 md:w-12 md:h-12 lg:w-14 lg:h-14'}`}>
                                                        <Image
                                                            src={product.image}
                                                            alt={product.name}
                                                            fill
                                                            className="object-contain drop-shadow-lg"
                                                        />
                                                    </div>
                                                )}
                                                {/* Tên sản phẩm */}
                                                <div className="flex flex-col items-center gap-0.5">
                                                    {product.name.split(' ').map((word, idx) => (
                                                        <span
                                                            key={idx}
                                                            className={`${isMobileView ? 'text-[9px] xs:text-[10px] sm:text-[11px] md:text-[12px] lg:text-sm' : 'text-[7px] xs:text-[8px] sm:text-[9px] md:text-[10px] lg:text-xs'} font-black uppercase tracking-tight leading-none ${i % 2 === 0 ? 'text-white drop-shadow-lg' : 'text-slate-900'}`}
                                                            style={{
                                                                textShadow: i % 2 === 0 ? '0 2px 4px rgba(0,0,0,0.3)' : '0 1px 2px rgba(255,255,255,0.8)'
                                                            }}
                                                        >
                                                            {word}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Tâm vòng quay */}
                            <div className="absolute inset-0 flex items-center justify-center z-40">
                                <button
                                    onClick={handleSpin}
                                    disabled={isSpinning}
                                    className="w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 bg-white rounded-full shadow-2xl border-[3px] md:border-[4px] lg:border-[5px] border-slate-900 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    <div className="w-12 h-12 md:w-16 md:h-16 lg:w-18 lg:h-18 bg-orange-500 rounded-full animate-ping opacity-20 absolute" />
                                    <div className="w-12 h-12 md:w-16 md:h-16 lg:w-18 lg:h-18 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-inner">
                                        <span className="text-white font-black text-xs md:text-sm lg:text-base tracking-wider drop-shadow-lg">QUAY</span>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Kim chỉ phía trên */}
                        <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-50 drop-shadow-2xl">
                            <div className="w-6 h-10 md:w-8 md:h-12 lg:w-10 lg:h-14 bg-gradient-to-b from-red-600 to-red-700 rounded-t-lg" style={{ clipPath: 'polygon(0% 0%, 100% 0%, 50% 100%)' }}>
                                <div className="w-full h-5 bg-black/10" />
                            </div>
                        </div>
                    </div>


                </div>
            </main>
            <Prize />
            <Winner />
            <Footer />


            {/* Prizes Modal */}
            {showPrizesModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setShowPrizesModal(false)} />

                    <div className="relative bg-white rounded-2xl md:rounded-[24px] shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100">
                        <div className="p-6 md:p-8">
                            {/* Header */}
                            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                                <div>
                                    <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">Danh Sách Giải Thưởng</h2>
                                    <div className="h-1 w-12 bg-gradient-to-r from-orange-500 to-yellow-500 mt-2 rounded-full" />
                                </div>
                                <button onClick={() => setShowPrizesModal(false)} className="text-slate-400 hover:text-slate-900 transition-colors">
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="space-y-3 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
                                {loading ? (
                                    <div className="text-center py-8">
                                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-orange-500 border-t-transparent"></div>
                                    </div>
                                ) : products.length === 0 ? (
                                    <div className="text-center py-8">
                                        <p className="text-slate-500">Chưa có giải thưởng nào</p>
                                    </div>
                                ) : (
                                    [...products]
                                        .sort((a, b) => b.price - a.price)
                                        .map((product, index) => {
                                            const getRankBadge = (rank: string) => {
                                                switch (rank) {
                                                    case 'first': return { label: '🏆 Giải Đặc Biệt', color: 'from-yellow-500 to-orange-500' };
                                                    case 'second': return { label: '🥇 Giải Nhất', color: 'from-orange-500 to-red-500' };
                                                    case 'third': return { label: '🥈 Giải Nhì', color: 'from-gray-400 to-gray-500' };
                                                    // case 'none': return { label: 'Giải thưởng', color: '' };
                                                    default: return {};
                                                }
                                            };

                                            const badge = getRankBadge(product.rank);

                                            return (
                                                <div
                                                    key={product.id}
                                                    className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 hover:shadow-lg transition-all hover:scale-[1.02]"
                                                >
                                                    {/* Rank Number */}
                                                    <div className="flex-none flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 text-white font-black text-lg shadow-lg">
                                                        {index + 1}
                                                    </div>

                                                    {/* Product Image */}
                                                    <div className={`${isMobileView ? 'flex-none relative w-20 h-20 md:w-24 md:h-24 rounded-lg overflow-hidden bg-white border-2 border-slate-100 shadow-sm' : 'flex-none relative w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden bg-white border-2 border-slate-100 shadow-sm'}`}>
                                                        {product.image ? (
                                                            <Image
                                                                src={product.image}
                                                                alt={product.name}
                                                                fill
                                                                className="object-contain p-1"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                                <Trophy size={32} />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Product Info */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${badge.color} mb-2 shadow-sm`}>
                                                            {badge.label}
                                                        </div>
                                                        <h3 className={`${isMobileView ? 'text-lg md:text-xl' : 'text-base md:text-lg'} font-bold text-slate-900 mb-1 truncate`}>
                                                            {product.name}
                                                        </h3>
                                                        {product.description && (
                                                            <div>
                                                                <p className={`text-xs md:text-sm text-slate-600 mb-2 ${expandedDescriptions[product.id] ? '' : 'line-clamp-2'}`}>
                                                                    {product.description}
                                                                </p>
                                                                {product.description && product.description.length > 150 && (
                                                                    <button
                                                                        onClick={() => toggleExpand(product.id)}
                                                                        className="text-sm text-orange-500 font-semibold"
                                                                    >
                                                                        {expandedDescriptions[product.id] ? 'Thu gọn' : 'Xem thêm'}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                        <p className="text-sm md:text-base font-bold text-orange-600">
                                                            {product.price > 0
                                                                ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)
                                                                : 'Giá trị đặc biệt'
                                                            }
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })
                                )}
                            </div>

                            {/* Footer */}
                            <div className="mt-6 pt-4 border-t border-slate-100">
                                <button
                                    onClick={() => setShowPrizesModal(false)}
                                    className="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white py-3 rounded-xl font-bold text-sm tracking-wide hover:shadow-lg hover:shadow-orange-300 transition-all active:scale-95"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showRulesModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setShowRulesModal(false)} />

                    <div className="relative bg-white rounded-2xl md:rounded-[24px] shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
                        <div className="p-6 md:p-8 lg:p-10">
                            {/* Header */}
                            <div className="flex justify-between items-center mb-6 md:mb-10 pb-3 md:pb-4 border-b border-slate-50">
                                <div>
                                    <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight uppercase">Thể lệ quay thưởng</h2>
                                    <div className="h-1 w-8 bg-orange-500 mt-1 rounded-full" />
                                </div>
                                <button onClick={() => setShowRulesModal(false)} className="text-slate-300 hover:text-slate-900 transition-colors">
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="space-y-6 md:space-y-10 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">

                                {/* Mục 01 */}
                                <div className="space-y-3 md:space-y-4">
                                    <div className="flex items-center gap-2 md:gap-3">
                                        <span className="flex-none flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">01</span>
                                        <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Điều kiện tham gia</h3>
                                    </div>
                                    <ul className="ml-7 md:ml-9 space-y-2 md:space-y-3 text-sm md:text-[15px] text-slate-600">
                                        <li className="flex gap-2 underline-offset-4 decoration-orange-100">
                                            <span className="text-orange-500 font-bold">—</span>
                                            <span>Phải đăng nhập tài khoản chính thức.</span>
                                        </li>
                                        <li className="flex gap-2">
                                            <span className="text-orange-500 font-bold">—</span>
                                            <span>Phí mỗi lượt quay: <strong className="text-slate-900">50,000 đ</strong>.</span>
                                        </li>
                                    </ul>
                                </div>

                                {/* Mục 02 */}
                                <div className="space-y-3 md:space-y-4">
                                    <div className="flex items-center gap-2 md:gap-3">
                                        <span className="flex-none flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">02</span>
                                        <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Cam kết minh bạch</h3>
                                    </div>
                                    <ul className="ml-7 md:ml-9 space-y-2 md:space-y-3 text-sm md:text-[15px] text-slate-600">
                                        <li className="flex gap-2">
                                            <span className="text-orange-500 font-bold">—</span>
                                            <span>Tỷ lệ phần trăm giải thưởng chia đều <strong className="text-slate-900">10% cho mỗi ô</strong>.</span>
                                        </li>
                                    </ul>
                                </div>

                                {/* Mục 03 */}
                                <div className="space-y-3 md:space-y-4">
                                    <div className="flex items-center gap-2 md:gap-3">
                                        <span className="flex-none flex items-center justify-center w-5 h-5 md:w-6 md:h-6 rounded-md bg-orange-500 text-[10px] md:text-[11px] font-black text-white">03</span>
                                        <h3 className="text-xs md:text-[13px] font-black text-slate-800 uppercase tracking-widest">Thời gian trao thưởng</h3>
                                    </div>
                                    <ul className="ml-7 md:ml-9 space-y-3 md:space-y-4 text-sm md:text-[15px] text-slate-600 font-medium">
                                        <li className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                            <span className="text-slate-900 text-sm font-bold">Voucher, Xu, Tiền thưởng:</span>
                                            <span className="text-slate-500 text-sm font-normal">- Tiền mặt: Nhận ngay sau khi trúng từ 5-7 phút</span>
                                            <span className="text-slate-500 text-sm font-normal">- Xu: Nhận ngay sau khi trúng</span>
                                            <span className="text-slate-500 text-sm font-normal">- Khi quay vào 1 Voucher trên 1 lần sẽ đc + 20 xu quay</span>
                                            <span className="text-slate-500 text-sm font-normal">- Voucher dùng 1 lần vào 1 sản phẩm nhất định</span>
                                            <span className="text-slate-500 text-sm font-normal">- Mã Voucher sẽ được cấp khi quay vào (vui lòng sao chép mã Voucher để sử dụng)</span>
                                        </li>
                                        <li className="flex flex-col gap-1 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                            <span className="text-slate-900 text-sm font-bold">Giải thưởng hiện vật:</span>
                                            <span className="text-slate-500 text-sm font-normal">- Gửi trong vòng 3 ngày làm việc, kể từ khi trúng giải.</span>
                                            <span className="text-slate-500 text-sm font-normal">- Vui lòng chủ động liên hệ với bộ phận CSKH để được kiểm tra và nhận giải.</span>
                                        </li>
                                        <li className="flex gap-2 text-sm italic text-slate-400 pl-1">
                                            <span>* Voucher có hạn dùng 30 ngày kể từ lúc trúng.</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            {/* Footer Button */}
                            <div className="mt-6 md:mt-10 pt-4 md:pt-6">
                                <button
                                    onClick={() => setShowRulesModal(false)}
                                    className="w-full bg-slate-900 text-white py-3 md:py-4 rounded-lg md:rounded-xl font-black text-xs md:text-sm tracking-widest hover:bg-orange-600 transition-all shadow-xl active:scale-95 uppercase"
                                >
                                    Tôi đã hiểu
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Audio element for spin sound */}
            <audio ref={spinAudioRef} src="/sounds/spin.mp3" preload="auto" />

            {/* Login Modal */}
            {showLoginModal && (
                <LoginModal
                    open={showLoginModal}
                    onClose={() => setShowLoginModal(false)}
                    onGoogleSignIn={async () => {
                        await signInWithGoogle();
                        setShowLoginModal(false);
                    }}
                />
            )}

            {/* Notification Modal - Không đủ số dư */}
            <NotificationModal
                isOpen={showNotificationModal}
                onClose={() => setShowNotificationModal(false)}
                onAction={() => {
                    setShowNotificationModal(false);
                    // Điều hướng đến trang nạp tiền hoặc hành động khác
                    window.location.href = '/topup';
                }}
            />

            {/* Result Modal - Hiển thị giải thưởng */}
            <ResultModal
                isOpen={showResultModal}
                onClose={() => {
                    setShowResultModal(false);
                    setSelectedPrize(null);
                }}
                prize={selectedPrize}
            />

            <style jsx global>{`
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .animate-shimmer {
                    animation: shimmer 2s infinite;
                }
            `}</style>
        </div>
    );
}

export default LuckyWheel;