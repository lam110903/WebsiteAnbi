"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

// --- Interfaces ---
interface PrizeProduct {
    id: number;
    name: string;
    image: string;
    probability: number;
    rank: 'none' | 'first' | 'second' | 'third';
    price: number;
}

interface PrizeItem {
    rank: string;
    title: string;
    product: string;
    value: string;
    image: string;
    level: 'first' | 'special' | 'second';
    color: string;
}

function Prize() {
    const [prizes, setPrizes] = useState<PrizeItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPrizes = async () => {
            try {
                const response = await fetch('/api/admin/lucky-wheel');
                if (response.ok) {
                    const data = await response.json();
                    const products: PrizeProduct[] = data.products || [];
                    const prizeMap: PrizeItem[] = [];

                    const config = {
                        first: { title: "", level: 'special' as const, color: 'from-orange-500 via-orange-300 to-orange-600' },
                        second: { title: "", level: 'first' as const, color: 'from-yellow-400 via-yellow-200 to-yellow-500' },
                        third: { title: "", level: 'second' as const, color: 'from-gray-300 via-gray-200 to-gray-400' }
                    };

                    products.forEach(p => {
                        if (p.rank === 'first' || p.rank === 'second' || p.rank === 'third') {
                            const cfg = config[p.rank];
                            prizeMap.push({
                                rank: p.rank,
                                title: cfg.title,
                                product: p.name,
                                value: p.price > 0 ? `Trị giá ${new Intl.NumberFormat('vi-VN').format(p.price)} VNĐ` : "Quà tặng giá trị",
                                image: p.image || "/images/default-prize.png",
                                level: cfg.level,
                                color: cfg.color
                            });
                        }
                    });

                    const order = ['first', 'special', 'second'];
                    const sorted = order.map(lvl => prizeMap.find(p => p.level === lvl)).filter(Boolean) as PrizeItem[];
                    setPrizes(sorted);
                }
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchPrizes();
    }, []);

    if (loading) return <PrizeSkeleton />;

    return (
        <div
            className="w-full py-20 relative overflow-hidden bg-cover bg-center bg-fixed"
            style={{
                backgroundImage: 'url(images/lucky1.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
                filter: 'brightness(1.1) contrast(1.05)'
            }}
        >
            {/* Background Decorative Rays */}
            <div className="absolute inset-0 flex justify-center opacity-30 pointer-events-none">
                <div className="w-full h-full bg-[radial-gradient(circle_at_50%_-20%,_#fef3c7_0%,_transparent_50%)]"></div>
            </div>

            <div className="container mx-auto px-4 max-w-6xl relative z-10">
                {/* Header */}
                <div className="text-center mb-16 bg-white/50 backdrop-blur-md rounded-3xl py-8 px-6">
                    <span className="px-4 py-1 rounded-full bg-orange-500 text-white text-xs font-bold uppercase mb-4 inline-block shadow-lg">
                        Lucky Rewards
                    </span>
                    <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-2 tracking-tight drop-shadow-lg">
                        Cơ Cấu <span className="text-orange-600">Giải Thưởng</span>
                    </h2>
                    <div className="h-1.5 w-32 bg-orange-600 mx-auto rounded-full mb-6 shadow-lg"></div>
                    <p className="text-slate-700 max-w-lg mx-auto font-medium drop-shadow-md">
                        Tham gia ngay để có cơ hội sở hữu những phần quà cực phẩm.
                    </p>
                </div>

                {/* Podium Area */}
                <div className="flex items-end justify-center gap-4 md:gap-12 pt-20">
                    {prizes.map((prize, idx) => {
                        const isSpecial = prize.level === 'special';

                        return (
                            <div
                                key={idx}
                                className={`relative flex flex-col items-center group transition-all duration-700 ${isSpecial ? 'w-1/3 z-30' : 'w-1/4 z-10 opacity-90'
                                    }`}
                            >
                                {/* Product Image Area */}
                                <div className={`relative mb-8 transition-transform duration-500 group-hover:scale-110 ${isSpecial ? 'animate-bounce-slow' : ''}`}>
                                    {/* Rotating Light Ray for Special Prize */}
                                    {isSpecial && (
                                        <div className="absolute inset-0 -m-20 animate-spin-slow opacity-60">
                                            <div className="w-full h-full bg-[conic-gradient(from_0deg,_transparent_0deg,_#fbbf24_20deg,_transparent_40deg)] blur-xl"></div>
                                        </div>
                                    )}

                                    {/* Background Glow */}
                                    <div className={`absolute inset-0 blur-3xl opacity-40 rounded-full bg-gradient-to-t ${prize.color}`}></div>

                                    {/* Main Image */}
                                    <div className={`relative aspect-square overflow-hidden rounded-2xl bg-white shadow-xl border-4 border-white ${isSpecial ? 'w-32 h-32 md:w-56 md:h-56' : 'w-24 h-24 md:w-40 md:h-40'
                                        }`}>
                                        <Image
                                            src={prize.image}
                                            alt={prize.product}
                                            fill
                                            className="object-contain p-2"
                                        />
                                    </div>
                                </div>

                                {/* Cylinder Podium */}
                                <div className="w-full relative group perspective-1000">
                                    {/* Mặt trên của bục (Top Surface) */}
                                    <div className={`
    w-full h-12 md:h-16 
    rounded-[100%] 
    absolute -top-6 md:-top-8 
    z-20 
    bg-gradient-to-b ${prize.color}
    border-b-[2px] border-white/50
    shadow-[inset_0_-3px_15px_rgba(0,0,0,0.15),0_5px_20px_rgba(0,0,0,0.2)]
  `}>
                                        {/* Hiệu ứng bóng đổ nhẹ trên mặt bục để tạo độ lõm/phẳng */}
                                        <div className="absolute inset-0 rounded-[100%] bg-gradient-radial from-white/30 via-transparent to-black/20"></div>
                                        {/* Highlight ring */}
                                        <div className="absolute inset-0 rounded-[100%] ring-1 ring-inset ring-white/40"></div>
                                    </div>

                                    {/* Thân bục (Cylinder Body) */}
                                    <div className={`
    w-full relative 
    rounded-b-[30px] 
    flex flex-col items-center justify-center 
    pt-8 overflow-hidden
    transition-all duration-500
    ${isSpecial ? 'h-44 md:h-60' : prize.level === 'first' ? 'h-32 md:h-44' : 'h-24 md:h-36'}
    bg-gradient-to-br ${prize.color}
    shadow-[0_20px_50px_rgba(0,0,0,0.4),inset_0_3px_20px_rgba(255,255,255,0.3),inset_0_-5px_15px_rgba(0,0,0,0.2)]
    group-hover:shadow-[0_25px_60px_rgba(0,0,0,0.5),inset_0_3px_25px_rgba(255,255,255,0.4)]
  `}>

                                        {/* Hiệu ứng ánh sáng đánh từ hai bên để tạo khối trụ (Cylindrical Lighting) */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-white/30 to-black/30"></div>

                                        {/* Đường highlight dọc ở giữa tạo cảm giác bóng loáng */}
                                        <div className="absolute inset-y-0 left-1/2 w-[25%] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent blur-md"></div>

                                        {/* Shine effect từ góc trên */}
                                        <div className="absolute top-0 right-0 w-full h-1/3 bg-gradient-to-br from-white/20 via-transparent to-transparent"></div>

                                        {/* Vertical stripes for metallic effect */}
                                        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.05)_50%,transparent_100%)] bg-[length:8px_100%]"></div>

                                        {/* Nội dung Text */}
                                        <div className="relative z-10 flex flex-col items-center">
                                            <span className="text-white/50 font-black text-3xl md:text-5xl absolute -top-2 select-none drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                                                {prize.level === 'special' ? '★' : ''}
                                            </span>
                                            <div className="text-white font-black text-lg md:text-2xl drop-shadow-[0_3px_8px_rgba(0,0,0,0.8)] tracking-wider uppercase">
                                                {prize.level === 'special' ? 'ĐẶC BIỆT' : prize.level === 'first' ? 'NHẤT' : 'NHÌ'}
                                            </div>
                                        </div>

                                        {/* Hiệu ứng phản chiếu dưới chân bục */}
                                        <div className="absolute bottom-0 w-full h-6 bg-gradient-to-t from-black/30 to-transparent blur-sm"></div>

                                        {/* Bottom edge glow */}
                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/40 to-transparent"></div>
                                    </div>

                                    {/* Bóng đổ dưới sàn (Floor Shadow) */}
                                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-[95%] h-8 bg-gradient-radial from-black/40 to-transparent rounded-[100%] blur-2xl -z-10"></div>
                                </div>

                                {/* Info Card Under Podium */}
                                <div className="mt-8 bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-xl border border-white w-full text-center group-hover:shadow-2xl transition-shadow duration-300">
                                    <h3 className="font-extrabold text-slate-800 text-sm md:text-base line-clamp-1 mb-1 uppercase tracking-tight drop-shadow-sm">
                                        {prize.title}
                                    </h3>
                                    <p className="text-slate-600 text-xs font-semibold mb-1 line-clamp-1">{prize.product}</p>
                                    <p className="text-orange-600 font-bold text-[10px] md:text-xs">
                                        {prize.value}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <style jsx global>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-20px); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 4s ease-in-out infinite;
        }
        .animate-spin-slow {
          animation: spin-slow 12s linear infinite;
        }
      `}</style>
        </div>
    );
}

// Skeleton... (Giữ nguyên phần cũ)
function PrizeSkeleton() {
    return (
        <div className="w-full py-20 bg-slate-50 animate-pulse">
            <div className="container mx-auto px-4 max-w-6xl text-center">
                <div className="h-10 w-64 bg-slate-200 mx-auto rounded-lg mb-20"></div>
                <div className="flex items-end justify-center gap-8 h-96">
                    <div className="w-1/4 h-64 bg-slate-200 rounded-2xl"></div>
                    <div className="w-1/3 h-80 bg-slate-200 rounded-2xl"></div>
                    <div className="w-1/4 h-56 bg-slate-200 rounded-2xl"></div>
                </div>
            </div>
        </div>
    );
}

export default Prize;