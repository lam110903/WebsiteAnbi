"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';

interface Winner {
    id: string;
    userName: string;
    avatar?: string;
    prizeName: string;
    prizeValue: number;
    prizeImage?: string;
    wonAt: Date;
}

interface UserSpinHistory {
    _id: string;
    prizeName: string;
    prizeCode?: string;
    bonusReceived: number;
    spinDate: string;
}

interface PrizeProduct {
    id: number;
    name: string;
    image: string;
    probability: number;
    rank: 'none' | 'first' | 'second' | 'third';
    price: number;
}

interface SpinHistoryItem {
    _id: string;
    userName: string;
    prizeName: string;
    bonusReceived: number;
    spinDate: string;
}

function Winner() {
    const { user } = useFirebaseAuth();
    const [activeTab, setActiveTab] = useState<'winners' | 'history' | 'rules'>('winners');
    const [selectedFilter, setSelectedFilter] = useState<'all' | string>('all');
    const [products, setProducts] = useState<PrizeProduct[]>([]);
    const [winners, setWinners] = useState<Winner[]>([]);
    const [userHistory, setUserHistory] = useState<UserSpinHistory[]>([]);
    const [loading, setLoading] = useState(true);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Pagination states
    const [currentPageWinners, setCurrentPageWinners] = useState(1);
    const [currentPageHistory, setCurrentPageHistory] = useState(1);
    const itemsPerPage = 10;

    // Load products và winners từ MongoDB
    useEffect(() => {
        const loadProducts = async () => {
            try {
                const response = await fetch('/api/admin/lucky-wheel');
                if (response.ok) {
                    const data = await response.json();
                    if (data.products && data.products.length > 0) {
                        setProducts(data.products.sort((a: PrizeProduct, b: PrizeProduct) => b.price - a.price));
                    }
                }
            } catch (error) {
                console.error('Lỗi khi load sản phẩm:', error);
            }
        };

        const loadWinners = async () => {
            try {
                const response = await fetch('/api/admin/spin-history?limit=50');
                if (response.ok) {
                    const data = await response.json();
                    const formattedWinners: Winner[] = (data.history || []).map((item: SpinHistoryItem) => ({
                        id: item._id,
                        userName: item.userName || 'User',
                        prizeName: item.prizeName,
                        prizeValue: item.bonusReceived || 0,
                        wonAt: new Date(item.spinDate)
                    }));
                    setWinners(formattedWinners);
                }
            } catch (error) {
                console.error('Lỗi khi load danh sách winners:', error);
            } finally {
                setLoading(false);
            }
        };

        loadProducts();
        loadWinners();

        // Auto refresh mỗi 30 giây để cập nhật winners mới
        const intervalId = setInterval(() => {
            loadWinners();
        }, 30000);

        // Lắng nghe custom event để refresh ngay khi quay xong
        const handleSpinComplete = () => {
            console.log('Spin completed, refreshing winners...');
            loadWinners();
        };

        window.addEventListener('spinCompleted', handleSpinComplete);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener('spinCompleted', handleSpinComplete);
        };
    }, []);

    // Load user's spin history
    useEffect(() => {
        const loadUserHistory = async () => {
            if (!user || activeTab !== 'history') return;

            setHistoryLoading(true);
            try {
                const token = await user.getIdToken();
                const response = await fetch('/api/admin/spin-history?userOnly=true', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setUserHistory(data.history || []);
                }
            } catch (error) {
                console.error('Lỗi khi load lịch sử quay:', error);
            } finally {
                setHistoryLoading(false);
            }
        };

        loadUserHistory();

        // Auto refresh user history mỗi 15 giây khi đang ở tab history
        let intervalId: NodeJS.Timeout | null = null;
        if (user && activeTab === 'history') {
            intervalId = setInterval(() => {
                loadUserHistory();
            }, 15000);
        }

        // Lắng nghe custom event để refresh ngay khi quay xong
        const handleSpinComplete = () => {
            if (user && activeTab === 'history') {
                console.log('Spin completed, refreshing user history...');
                loadUserHistory();
            }
        };

        window.addEventListener('spinCompleted', handleSpinComplete);

        return () => {
            if (intervalId) clearInterval(intervalId);
            window.removeEventListener('spinCompleted', handleSpinComplete);
        };
    }, [user, activeTab]);

    // Tạo filter options từ products (unique products)
    const uniqueProducts = products.filter((product, index, self) =>
        index === self.findIndex((p) => p.name === product.name)
    );

    // Filter winners
    const filteredWinners = selectedFilter === 'all'
        ? winners
        : winners.filter(w => w.prizeName === selectedFilter);

    // Pagination logic cho Winners
    const totalPagesWinners = Math.ceil(filteredWinners.length / itemsPerPage);
    const startIndexWinners = (currentPageWinners - 1) * itemsPerPage;
    const paginatedWinners = filteredWinners.slice(startIndexWinners, startIndexWinners + itemsPerPage);

    // Pagination logic cho History
    const totalPagesHistory = Math.ceil(userHistory.length / itemsPerPage);
    const startIndexHistory = (currentPageHistory - 1) * itemsPerPage;
    const paginatedHistory = userHistory.slice(startIndexHistory, startIndexHistory + itemsPerPage);

    // Reset page khi filter thay đổi
    const handleFilterChange = (filter: string) => {
        setSelectedFilter(filter);
        setCurrentPageWinners(1);
    };

    // Reset page khi chuyển tab
    const handleTabChange = (tab: 'winners' | 'history' | 'rules') => {
        setActiveTab(tab);
        setCurrentPageWinners(1);
        setCurrentPageHistory(1);
    };

    return (
        <div className="w-full py-12 md:py-16 lg:py-20 bg-gradient-to-b from-amber-50/50 to-white">
            <div className="container mx-auto px-4 max-w-7xl">
                {/* Header Tabs */}
                <div className="relative mb-8">
                    <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                        <button
                            onClick={() => handleTabChange('winners')}
                            className={`relative px-6 md:px-10 py-3 md:py-4 rounded-t-2xl font-black text-sm md:text-base uppercase tracking-wider transition-all ${activeTab === 'winners'
                                ? 'bg-gradient-to-b from-yellow-600 via-amber-600 to-yellow-700 text-white shadow-xl scale-105'
                                : 'bg-gradient-to-b from-amber-100 to-amber-200 text-amber-800 hover:scale-105'
                                }`}
                            style={{
                                clipPath: 'polygon(10% 0%, 90% 0%, 100% 20%, 100% 100%, 0% 100%, 0% 20%)'
                            }}
                        >
                            <span className="relative z-10">DANH SÁCH TRÚNG THƯỞNG</span>
                            {activeTab === 'winners' && (
                                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[15px] border-t-yellow-700"></div>
                            )}
                        </button>

                        <button
                            onClick={() => handleTabChange('history')}
                            className={`relative px-6 md:px-10 py-3 md:py-4 rounded-t-2xl font-black text-sm md:text-base uppercase tracking-wider transition-all ${activeTab === 'history'
                                ? 'bg-gradient-to-b from-yellow-600 via-amber-600 to-yellow-700 text-white shadow-xl scale-105'
                                : 'bg-gradient-to-b from-amber-100 to-amber-200 text-amber-800 hover:scale-105'
                                }`}
                            style={{
                                clipPath: 'polygon(10% 0%, 90% 0%, 100% 20%, 100% 100%, 0% 100%, 0% 20%)'
                            }}
                        >
                            <span className="relative z-10">LỊCH SỬ THƯỞNG CỦA TÔI</span>
                            {activeTab === 'history' && (
                                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[15px] border-t-yellow-700"></div>
                            )}
                        </button>

                        <button
                            onClick={() => handleTabChange('rules')}
                            className={`relative px-6 md:px-10 py-3 md:py-4 rounded-t-2xl font-black text-sm md:text-base uppercase tracking-wider transition-all ${activeTab === 'rules'
                                ? 'bg-gradient-to-b from-yellow-600 via-amber-600 to-yellow-700 text-white shadow-xl scale-105'
                                : 'bg-gradient-to-b from-amber-100 to-amber-200 text-amber-800 hover:scale-105'
                                }`}
                            style={{
                                clipPath: 'polygon(10% 0%, 90% 0%, 100% 20%, 100% 100%, 0% 100%, 0% 20%)'
                            }}
                        >
                            <span className="relative z-10">THỂ LỆ THAM GIA</span>
                            {activeTab === 'rules' && (
                                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[15px] border-t-yellow-700"></div>
                            )}
                        </button>
                    </div>
                </div>

                {/* Main Content Box */}
                <div className="relative bg-gradient-to-br from-amber-900 via-yellow-800 to-amber-900 p-1 rounded-3xl shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/20 via-transparent to-yellow-400/20 rounded-3xl"></div>

                    <div className="relative bg-gradient-to-br from-red-900 via-red-800 to-red-900 rounded-3xl p-6 md:p-8">
                        {activeTab === 'winners' && (
                            <>
                                {/* Filter Buttons */}
                                <div className="flex flex-wrap gap-2 md:gap-3 mb-6 justify-center">
                                    <button
                                        onClick={() => handleFilterChange('all')}
                                        className={`px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-xs md:text-sm uppercase transition-all ${selectedFilter === 'all'
                                            ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg scale-105'
                                            : 'bg-amber-100 text-amber-900 hover:scale-105'
                                            }`}
                                    >
                                        Tất cả
                                    </button>
                                    {uniqueProducts.map((product) => (
                                        <button
                                            key={product.id}
                                            onClick={() => handleFilterChange(product.name)}
                                            className={`px-4 md:px-6 py-2 md:py-3 rounded-xl font-black text-xs md:text-sm transition-all ${selectedFilter === product.name
                                                ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg scale-105'
                                                : 'bg-amber-100 text-amber-900 hover:scale-105'
                                                }`}
                                        >
                                            {product.name}
                                        </button>
                                    ))}
                                </div>

                                {/* Winners List */}
                                <div className="space-y-0">
                                    {loading ? (
                                        <div className="text-center py-12">
                                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-yellow-400 border-t-transparent"></div>
                                        </div>
                                    ) : filteredWinners.length === 0 ? (
                                        <div className="text-center py-12">
                                            <p className="text-yellow-100 text-lg">Chưa có người trúng thưởng</p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            {/* Table */}
                                            <div className="min-w-full">
                                                {/* Table Header */}
                                                <div className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-red-950 to-red-900 border-b-2 border-yellow-500">
                                                    <div className="text-left">
                                                        <span className="text-blue-300 font-black text-sm md:text-base">Tài khoản</span>
                                                    </div>
                                                    <div className="text-center">
                                                        <span className="text-blue-300 font-black text-sm md:text-base">Giải thưởng</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-blue-300 font-black text-sm md:text-base">Thời gian trúng</span>
                                                    </div>
                                                </div>

                                                {/* Table Body */}
                                                {paginatedWinners.map((winner) => (
                                                    <div
                                                        key={winner.id}
                                                        className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-red-950/80 to-red-900/80 border-b border-red-800/50 hover:bg-red-900/60 transition-colors"
                                                    >
                                                        {/* Tài khoản */}
                                                        <div className="text-left">
                                                            <span className="text-white font-semibold text-sm md:text-base truncate block">
                                                                {winner.userName}
                                                            </span>
                                                        </div>

                                                        {/* Giải thưởng */}
                                                        <div className="text-center">
                                                            <span className="text-yellow-400 font-bold text-sm md:text-base truncate block">
                                                                {winner.prizeName}
                                                            </span>
                                                            {winner.prizeValue > 0 && (
                                                                <span className="text-yellow-300/80 text-xs block mt-1">
                                                                    {new Intl.NumberFormat('vi-VN').format(winner.prizeValue)} VNĐ
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Thời gian trúng */}
                                                        <div className="text-right">
                                                            <span className="text-white font-semibold text-sm md:text-base">
                                                                **:**:{winner.wonAt.toLocaleTimeString('vi-VN', { second: '2-digit' })} {winner.wonAt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Pagination Controls for Winners */}
                                    {!loading && filteredWinners.length > itemsPerPage && (
                                        <div className="flex justify-center items-center gap-2 mt-6">
                                            <button
                                                onClick={() => setCurrentPageWinners(prev => Math.max(1, prev - 1))}
                                                disabled={currentPageWinners === 1}
                                                className="px-4 py-2 bg-amber-100 text-amber-900 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-amber-200 transition-colors"
                                            >
                                                ← Trước
                                            </button>

                                            <div className="flex gap-1">
                                                {Array.from({ length: totalPagesWinners }, (_, i) => i + 1).map(page => (
                                                    <button
                                                        key={page}
                                                        onClick={() => setCurrentPageWinners(page)}
                                                        className={`px-3 py-2 rounded-lg font-bold transition-all ${currentPageWinners === page
                                                            ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white scale-110'
                                                            : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                                            }`}
                                                    >
                                                        {page}
                                                    </button>
                                                ))}
                                            </div>

                                            <button
                                                onClick={() => setCurrentPageWinners(prev => Math.min(totalPagesWinners, prev + 1))}
                                                disabled={currentPageWinners === totalPagesWinners}
                                                className="px-4 py-2 bg-amber-100 text-amber-900 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-amber-200 transition-colors"
                                            >
                                                Sau →
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {activeTab === 'history' && (
                            <>
                                {!user ? (
                                    <div className="text-center py-12">
                                        <div className="text-yellow-100 text-lg">
                                            <p className="mb-4">Vui lòng đăng nhập để xem lịch sử</p>
                                        </div>
                                    </div>
                                ) : historyLoading ? (
                                    <div className="text-center py-12">
                                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-yellow-400 border-t-transparent"></div>
                                    </div>
                                ) : userHistory.length === 0 ? (
                                    <div className="text-center py-12">
                                        <div className="text-yellow-100 text-lg">
                                            <p className="mb-4">Bạn chưa có lịch sử trúng thưởng</p>
                                            <p className="text-sm text-yellow-200/70">Hãy thử vận may của bạn ngay!</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <div className="min-w-full">
                                            {/* Table Header */}
                                            <div className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-red-950 to-red-900 border-b-2 border-yellow-500">
                                                <div className="text-left">
                                                    <span className="text-blue-300 font-black text-sm md:text-base">Giải thưởng</span>
                                                </div>
                                                <div className="text-center">
                                                    <span className="text-blue-300 font-black text-sm md:text-base">Giá trị</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="text-blue-300 font-black text-sm md:text-base">Thời gian trúng</span>
                                                </div>
                                            </div>

                                            {/* Table Body */}
                                            {paginatedHistory.map((item) => (
                                                <div
                                                    key={item._id}
                                                    className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-red-950/80 to-red-900/80 border-b border-red-800/50 hover:bg-red-900/60 transition-colors"
                                                >
                                                    {/* Giải thưởng */}
                                                    <div className="text-left">
                                                        <span className="text-white font-semibold text-sm md:text-base truncate block">
                                                            {item.prizeName}
                                                        </span>
                                                        {item.prizeCode && (
                                                            <span className="text-yellow-400 text-xs md:text-sm mt-1 block">
                                                                Mã: {item.prizeCode}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Giá trị */}
                                                    <div className="text-center">
                                                        <span className="text-yellow-400 font-bold text-sm md:text-base">
                                                            {item.bonusReceived > 0
                                                                ? `+${new Intl.NumberFormat('vi-VN').format(item.bonusReceived)} VNĐ`
                                                                : 'Giải thưởng'
                                                            }
                                                        </span>
                                                    </div>

                                                    {/* Thời gian trúng */}
                                                    <div className="text-right">
                                                        <span className="text-white font-semibold text-sm md:text-base">
                                                            {new Date(item.spinDate).toLocaleTimeString('vi-VN', {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                                second: '2-digit'
                                                            })} {new Date(item.spinDate).toLocaleDateString('vi-VN', {
                                                                day: '2-digit',
                                                                month: '2-digit',
                                                                year: 'numeric'
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Pagination Controls for History */}
                                        {userHistory.length > itemsPerPage && (
                                            <div className="flex justify-center items-center gap-2 mt-6">
                                                <button
                                                    onClick={() => setCurrentPageHistory(prev => Math.max(1, prev - 1))}
                                                    disabled={currentPageHistory === 1}
                                                    className="px-4 py-2 bg-amber-100 text-amber-900 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-amber-200 transition-colors"
                                                >
                                                    ← Trước
                                                </button>

                                                <div className="flex gap-1">
                                                    {Array.from({ length: totalPagesHistory }, (_, i) => i + 1).map(page => (
                                                        <button
                                                            key={page}
                                                            onClick={() => setCurrentPageHistory(page)}
                                                            className={`px-3 py-2 rounded-lg font-bold transition-all ${currentPageHistory === page
                                                                ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white scale-110'
                                                                : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                                                }`}
                                                        >
                                                            {page}
                                                        </button>
                                                    ))}
                                                </div>

                                                <button
                                                    onClick={() => setCurrentPageHistory(prev => Math.min(totalPagesHistory, prev + 1))}
                                                    disabled={currentPageHistory === totalPagesHistory}
                                                    className="px-4 py-2 bg-amber-100 text-amber-900 rounded-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-amber-200 transition-colors"
                                                >
                                                    Sau →
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}

                        {activeTab === 'rules' && (
                            <div className="bg-amber-50 rounded-xl p-6 md:p-8 space-y-6">
                                <h3 className="text-xl md:text-2xl font-black text-slate-900 mb-4">Thể Lệ Tham Gia</h3>

                                <div className="space-y-4 text-slate-700">
                                    <div>
                                        <h4 className="font-black text-orange-600 mb-2">1. Điều kiện tham gia:</h4>
                                        <ul className="list-disc list-inside space-y-1 text-sm md:text-base">
                                            <li>Phải đăng nhập tài khoản</li>
                                            <li>Mỗi lượt quay tốn 50,000 đ</li>
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 className="font-black text-orange-600 mb-2">2. Cách thức quay:</h4>
                                        <ul className="list-disc list-inside space-y-1 text-sm md:text-base">
                                            <li>Nhấn nút QUAY để bắt đầu</li>
                                            <li>Vòng quay sẽ dừng tại phần thưởng của bạn</li>
                                            <li>Kết quả hoàn toàn ngẫu nhiên và minh bạch</li>
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 className="font-black text-orange-600 mb-2">3. Nhận thưởng:</h4>
                                        <ul className="list-disc list-inside space-y-1 text-sm md:text-base">
                                            <li>Tiền mặt: Nhận ngay sau khi trúng từ 5-7 phút</li>
                                            <li>Xu thưởng: Nhận ngay sau khi trúng </li>
                                            <li>Voucher: Mã voucher sẽ được cấp khi quay vào , bạn vui lòng sao chép mã để sử dụng cho 1 sản phẩm nhất định</li>
                                            <li>Giải vật phẩm: Khi quay vào giải vật phẩm vui lòng liên hệ <Link href="/contact" className="text-blue-600 hover:text-blue-800 font-bold underline">bộ phận CSKH</Link> để nhận thưởng</li>
                                            <li>Mọi thắc mắc vui lòng liên hệ <Link href="/contact" className="text-blue-600 hover:text-blue-800 font-bold underline">Hotline</Link> để được hỗ trợ</li>
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 className="font-black text-orange-600 mb-2">4. Lưu ý:</h4>
                                        <ul className="list-disc list-inside space-y-1 text-sm md:text-base">
                                            <li>Giải thưởng không được quy đổi thành tiền mặt</li>
                                            <li>1 Voucher dùng 1 lần cho 1 tài khoản</li>
                                            <li>1 Voucher quay vào 1 lần trở lên sẽ đc quy đổi thành 20 xu</li>
                                            <li>Mỗi tài khoản chỉ được tham gia theo quy định</li>
                                            <li>Quyết định của BTC là quyết định cuối cùng</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Winner;