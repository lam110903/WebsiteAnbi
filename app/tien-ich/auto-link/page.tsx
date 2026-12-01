'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, ChevronDown, Link2, MessageCircle, Sparkles, Store, AlertCircle, Loader2 } from 'lucide-react';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import LoginModal from '@/app/components/ui/LoginModal';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import History from '@/app/tien-ich/components/autolink/history';


const PLATFORM_ITEMS = [
    { name: 'Facebook', gif: '/images/facebook_gif.gif', tone: 'from-blue-500 to-blue-600', hint: 'Nhóm, fanpage, profile' },
    { name: 'Instagram', gif: '/images/ig_gif.webp', tone: 'from-pink-500 to-rose-500', hint: 'Story, bio, DM' },
    { name: 'TikTok', gif: '/images/tiktok_gif.gif', tone: 'from-slate-800 to-slate-950', hint: 'Caption, bio, comment' },
    { name: 'Shopee', img: '/images/shopee.png', icon: Store, tone: 'from-orange-400 to-amber-500', hint: 'Shop, live, chat' },
    { name: 'YouTube', gif: '/images/youtube_gif.webp', tone: 'from-red-500 to-red-600', hint: 'Description, pinned comment' },
    { name: 'Zalo', img: '/images/zalo.png', icon: MessageCircle, tone: 'from-emerald-500 to-teal-600', hint: 'OA, nhóm, tin nhắn' },
];

function AutoLink() {
    const [affiliateLink, setAffiliateLink] = useState('');
    const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'max' | undefined>(undefined);
    const [showPlanModal, setShowPlanModal] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showBalanceModal, setShowBalanceModal] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [balanceError, setBalanceError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isCheckingBalance, setIsCheckingBalance] = useState(false);
    const [userBalance, setUserBalance] = useState<number | null>(null);
    const [expandedPlan, setExpandedPlan] = useState<'starter' | 'pro' | 'max' | null>(null);

    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    const [starterUsedToday, setStarterUsedToday] = useState<number>(0);

    // Start with no platforms selected; user chooses manually.
    const [selectedPlatforms, setSelectedPlatforms] = useState<Set<string>>(new Set());

    const PLAN_COSTS: Record<'starter' | 'pro' | 'max', number> = {
        starter: 0,
        pro: 80000,
        max: 150000,
    };

    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (error) {
            console.error('Google sign-in failed:', error);
        }
    };

    const checkAndDeductBalance = async (plan: 'starter' | 'pro' | 'max') => {
        const planCost = PLAN_COSTS[plan];

        // Starter plan is free, no need to check balance
        if (planCost === 0) {
            // enforce 2 uses per day limit
            if (user) {
                try {
                    const idToken = await user.getIdToken();
                    const res = await fetch('/api/auto-link/free-usage', { headers: { Authorization: `Bearer ${idToken}` } });
                    if (res.ok) {
                        const j = await res.json();
                        const used = j.count || 0;
                        if (used >= 2) {
                            setBalanceError('Bạn đã dùng hết lượt miễn phí hôm nay. Vui lòng quay lại ngày mai.');
                            setShowBalanceModal(true);
                            return;
                        }
                    }
                } catch (e) {
                    console.debug('free-usage check failed', e);
                }
            }
            try {
                await saveAutoLinkRecord(plan, 0);
                setStarterUsedToday((s) => s + 1);
                applyPlan(plan);
                setSuccessMessage(`Đã lưu link thành công - Tiến hành rải link ! Gói Starter miễn phí.`);
                setShowSuccessModal(true);
                setShowPlanModal(false);
                setAffiliateLink('');
            } catch (err) {
                setBalanceError('Không thể lưu link');
                setShowBalanceModal(true);
            }
            return;
        }

        setIsCheckingBalance(true);
        setBalanceError(null);

        try {
            // Get user's ID token
            if (!user) {
                throw new Error('User not authenticated');
            }

            const idToken = await user.getIdToken();

            // Fetch user balance
            const response = await fetch('/api/user/balance', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
            });

            if (!response.ok) {
                throw new Error('Không thể lấy thông tin số dư');
            }

            const data = await response.json();
            const currentBalance = data.balance || 0;
            setUserBalance(currentBalance);

            if (currentBalance < planCost) {
                setBalanceError(`Số dư không đủ. Bạn cần ${planCost.toLocaleString('vi-VN')}đ nhưng chỉ có ${currentBalance.toLocaleString('vi-VN')}đ. Vui lòng nạp thêm tiền.`);
                setShowBalanceModal(true);
                return;
            }

            // Deduct balance
            const deductResponse = await fetch('/api/user/deduct-balance', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    amount: planCost,
                    planType: plan,
                    service: 'auto-link',
                }),
            });

            if (!deductResponse.ok) {
                throw new Error('Không thể trừ số dư');
            }

            // Save auto-link record
            await saveAutoLinkRecord(plan, planCost);

            // Success - apply plan and show success modal
            applyPlan(plan);
            setSuccessMessage(`Đã lưu link thành công! Trừ ${planCost.toLocaleString('vi-VN')}đ từ tài khoản. Hệ thống sẽ bắt đầu rải link ngay.`);
            setShowSuccessModal(true);
            setShowPlanModal(false);
            setAffiliateLink('');
            console.log(`Successfully deducted ${planCost.toLocaleString('vi-VN')}đ for ${plan} plan`);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra';
            setBalanceError(errorMessage);
            setShowBalanceModal(true);
        } finally {
            setIsCheckingBalance(false);
        }
    };

    // fetch starter usage when user changes
    React.useEffect(() => {
        let mounted = true;
        const fetchUsage = async () => {
            if (!user) return setStarterUsedToday(0);
            try {
                const idToken = await user.getIdToken();
                const res = await fetch('/api/auto-link/free-usage', { headers: { Authorization: `Bearer ${idToken}` } });
                if (!res.ok) return;
                const j = await res.json();
                if (mounted) setStarterUsedToday(j.count || 0);
            } catch (e) {
                console.debug('fetchUsage error', e);
            }
        };
        fetchUsage();
        return () => { mounted = false; };
    }, [user]);

    const saveAutoLinkRecord = async (plan: 'starter' | 'pro' | 'max', amount: number) => {
        try {
            if (!user) {
                throw new Error('User not authenticated');
            }

            const idToken = await user.getIdToken();

            const response = await fetch('/api/auto-link/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    affiliateLink,
                    planType: plan,
                    platforms: Array.from(selectedPlatforms),
                    amount,
                    service: 'auto-link',
                }),
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || 'Không thể lưu link');
            }

            const data = await response.json();
            console.log('Auto-link record saved:', data);
            return data;
        } catch (error) {
            console.error('Error saving auto-link record:', error);
            throw error;
        }
    };

    const applyPlan = (plan: 'starter' | 'pro' | 'max') => {
        setSelectedPlan(plan);
        if (plan === 'starter') {
            setSelectedPlatforms(new Set(['Facebook', 'TikTok']));
            return;
        }
        if (plan === 'pro') {
            setSelectedPlatforms(new Set(['Facebook', 'TikTok', 'Instagram', 'Shopee']));
            return;
        }
        setSelectedPlatforms(new Set(PLATFORM_ITEMS.map((item) => item.name)));
    };

    const handlePlanCardClick = (plan: 'starter' | 'pro' | 'max') => {
        if (plan === 'starter' && starterUsedToday >= 2) return;
        applyPlan(plan);
        setExpandedPlan((currentPlan) => currentPlan === plan ? null : plan);
    };

    const linkStatus = useMemo(() => {
        if (!affiliateLink.trim()) {
            return 'Chưa có link nào được nhập';
        }

        try {
            const normalized = affiliateLink.startsWith('http://') || affiliateLink.startsWith('https://')
                ? affiliateLink
                : `https://${affiliateLink}`;
            const url = new URL(normalized);
            const host = url.hostname.toLowerCase();

            const isShopeeHost = host.includes('shopee') || host === 'shope.ee';

            if (!isShopeeHost) return 'Link không phải Shopee';

            // Check for s.shopee.vn short links (e.g., https://s.shopee.vn/3LOEeTzuRp)
            if (host === 's.shopee.vn') {
                const path = url.pathname.trim();
                if (path && path !== '/') {
                    return 'Link Shopee affiliate hợp lệ';
                }
            }

            if (host === 'shope.ee') return 'Link Shopee (rút gọn) — có thể là affiliate';

            // Heuristic for affiliate parameters often used by Shopee/short links.
            const qp = url.search.toLowerCase();
            const hasAffParam = qp.includes('aff') || qp.includes('aff_id') || qp.includes('afrid') || qp.includes('af_id') || qp.includes('smtt');

            if (hasAffParam) return 'Link Shopee affiliate hợp lệ';

            // fallback: some Shopee affiliate links are path-based or use short domains
            const path = url.pathname.toLowerCase();
            if (path.includes('promotion') || path.includes('affiliate') || path.includes('aff')) {
                return 'Link Shopee affiliate hợp lệ';
            }

            return 'Link Shopee nhưng chưa có tham số affiliate';
        } catch {
            return 'Link chưa hợp lệ';
        }
    }, [affiliateLink]);

    const isAffiliateValid = useMemo(() => {
        const ok = linkStatus === 'Link Shopee affiliate hợp lệ' || linkStatus === 'Link Shopee (rút gọn) — có thể là affiliate';
        return ok;
    }, [linkStatus]);

    const handleStartSpreading = async () => {
        if (!isAffiliateValid) {
            return;
        }
        if (!user) {
            setShowLoginModal(true);
            return;
        }
        if (!selectedPlan) {
            setShowPlanModal(true);
            return;
        }

        // Check balance and deduct before starting
        await checkAndDeductBalance(selectedPlan);
    };

    return (
        <>
            <NotifiMMO />
            <HeaderMMO />
            <main
                className="min-h-screen bg-cover bg-center bg-fixed"
                style={{ backgroundImage: 'url(/images/shoppebackgroub.webp)' }}
            >
                <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pb-24 lg:pt-14">
                    <div className="grid items-start gap-8 lg:grid-cols-[1.02fr_0.98fr]">
                        <div className="space-y-6">
                            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-2 text-sm font-medium text-orange-700 shadow-sm backdrop-blur">
                                <Sparkles className="h-4 w-4" />
                                Auto rải Link Affiliate đa nền tảng
                            </div>

                            <div className="relative overflow-hidden rounded-4xl border border-white/70 bg-white/90 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur sm:p-6">
                                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-orange-200/40 blur-3xl" />
                                <div className="absolute -bottom-8 left-10 h-24 w-24 rounded-full bg-sky-200/40 blur-3xl" />

                                <div className="relative mb-5 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">Link đầu vào</p>
                                        <h2 className="text-lg font-semibold text-slate-900">Dán affiliate, Shopee, Facebook...</h2>
                                    </div>
                                    <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                        {linkStatus}
                                    </div>
                                </div>

                                <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="affiliateLink">
                                    Ô nhập link affiliate
                                </label>
                                <div className="relative">
                                    <Link2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="affiliateLink"
                                        value={affiliateLink}
                                        onChange={(event) => setAffiliateLink(event.target.value)}
                                        placeholder="https://shope.ee/... hoặc link affiliate bất kỳ"
                                        className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
                                    />
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    <button
                                        type="button"
                                        onClick={handleStartSpreading}
                                        className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold transition ${isAffiliateValid
                                            ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                                            : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                            }`}
                                    >
                                        <ArrowRight className="h-4 w-4" />
                                        Bắt đầu rải link
                                    </button>
                                </div>

                                <div className={`mt-5 rounded-2xl border-dashed p-4 ${!isAffiliateValid && affiliateLink.trim()
                                    ? 'border border-red-300 bg-red-50'
                                    : 'border border-slate-200 bg-slate-50/90'
                                    }`}>
                                    <div className={`text-xs font-semibold uppercase tracking-[0.18em] ${!isAffiliateValid && affiliateLink.trim() ? 'text-red-600' : 'text-slate-400'
                                        }`}>
                                        {!isAffiliateValid && affiliateLink.trim() ? '❌ Cảnh báo' : 'Kết quả thực hiện'}
                                    </div>
                                    <div className={`mt-2 text-sm ${!isAffiliateValid && affiliateLink.trim() ? 'text-red-700 font-semibold' : 'text-slate-600'
                                        }`}>
                                        {!isAffiliateValid && affiliateLink.trim()
                                            ? `${linkStatus}. Vui lòng nhập link Shopee affiliate hợp lệ.`
                                            : affiliateLink.trim()
                                                ? affiliateLink
                                                : 'Chưa có link. Giao diện này sẽ hiển thị nội dung sau khi nhập.'}
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handlePlanCardClick('starter')}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            handlePlanCardClick('starter');
                                        }
                                    }}
                                    aria-expanded={expandedPlan === 'starter'}
                                    className={`rounded-3xl border bg-white p-4 shadow-[0_10px_30px_rgba(249,115,22,0.14)] transition hover:-translate-y-0.5 ${selectedPlan === 'starter' ? 'border-orange-400 ring-2 ring-orange-200' : 'border-orange-200'} ${starterUsedToday >= 2 ? 'opacity-40 pointer-events-none grayscale' : 'cursor-pointer'}`}
                                >
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${selectedPlan === 'starter'
                                            ? 'bg-orange-600 text-white border-orange-600'
                                            : 'bg-slate-200 text-slate-400 border-slate-300'
                                            }`}>
                                            {selectedPlan === 'starter' && <Check className="h-4 w-4" />}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">Miễn phí</span>
                                            <ChevronDown className={`h-4 w-4 text-orange-600 transition-transform sm:hidden ${expandedPlan === 'starter' ? 'rotate-180' : ''}`} />
                                        </div>
                                    </div>
                                    <div className="text-lg font-bold text-slate-900">Gói 1 - Starter</div>
                                    <div className="mt-1 text-sm font-semibold">
                                        {starterUsedToday >= 2 ? (
                                            <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700 shadow-sm">Hết lượt ngày</span>
                                        ) : (
                                            <span className="text-orange-700">0 đ</span>
                                        )}
                                    </div>
                                    <ul className={`mt-3 space-y-1.5 text-sm text-slate-600 ${expandedPlan === 'starter' ? 'block' : 'hidden'} sm:block`}>
                                        <li>- Tự động rải 2 lần link</li>
                                        <li>- Trên 2 nền tảng khác nhau </li>
                                        <li>- Tạo 1 bài viết quảng cáo</li>
                                        <li>- Đảm bảo 100% có lượt click vào link, Không đảm bảo có đơn hàng thành công</li>
                                        <li>- Một tài khoản chỉ sử dụng gói này 2 lần/ngày</li>
                                    </ul>


                                </div>

                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handlePlanCardClick('pro')}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            handlePlanCardClick('pro');
                                        }
                                    }}
                                    aria-expanded={expandedPlan === 'pro'}
                                    className={`cursor-pointer rounded-3xl border bg-white p-4 shadow-[0_10px_30px_rgba(16,185,129,0.14)] transition hover:-translate-y-0.5 ${selectedPlan === 'pro' ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-emerald-200'}`}
                                >
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${selectedPlan === 'pro'
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-slate-200 text-slate-400 border-slate-300'
                                            }`}>
                                            {selectedPlan === 'pro' && <Check className="h-4 w-4" />}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">AI-Phổ biến</span>
                                            <ChevronDown className={`h-4 w-4 text-emerald-600 transition-transform sm:hidden ${expandedPlan === 'pro' ? 'rotate-180' : ''}`} />
                                        </div>
                                    </div>
                                    <div className="text-lg font-bold text-slate-900">Gói 2 - Pro</div>
                                    <div className="mt-1 text-sm font-semibold text-emerald-700">80.000đ/ lần</div>
                                    <ul className={`mt-3 space-y-1.5 text-sm text-slate-600 ${expandedPlan === 'pro' ? 'block' : 'hidden'} sm:block`}>
                                        <li>- Tự động rải 4 lần link</li>
                                        <li>- Trên 4 nền tảng khác nhau</li>
                                        <li>- Tạo 3 bài viết quảng cáo khác nhau</li>
                                        <li>- Đảm bảo 100% có lượt click vào Link và ít nhất 3 đơn thành công</li>
                                        <li>- Thời gian: Khi có đơn hàng thành công</li>
                                    </ul>


                                </div>

                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handlePlanCardClick('max')}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            handlePlanCardClick('max');
                                        }
                                    }}
                                    aria-expanded={expandedPlan === 'max'}
                                    className={`cursor-pointer rounded-3xl border bg-white p-4 shadow-[0_10px_30px_rgba(59,130,246,0.14)] transition hover:-translate-y-0.5 ${selectedPlan === 'max' ? 'border-blue-400 ring-2 ring-blue-200' : 'border-blue-200'}`}
                                >
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${selectedPlan === 'max'
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-slate-200 text-slate-400 border-slate-300'
                                            }`}>
                                            {selectedPlan === 'max' && <Check className="h-5 w-5" />}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">AI-Nâng cao</span>
                                            <ChevronDown className={`h-4 w-4 text-blue-600 transition-transform sm:hidden ${expandedPlan === 'max' ? 'rotate-180' : ''}`} />
                                        </div>
                                    </div>
                                    <div className="text-lg font-bold text-slate-900">Gói 3 - Max</div>
                                    <div className="mt-1 text-sm font-semibold text-blue-700">150.000đ/ lần</div>
                                    <ul className={`mt-3 space-y-1.5 text-sm text-slate-600 ${expandedPlan === 'max' ? 'block' : 'hidden'} sm:block`}>
                                        <li>- Tự động rải 8 lần link</li>
                                        <li>- Trên 6 nền tảng khác nhau</li>
                                        <li>- Tạo 5 bài viết quảng cáo</li>
                                        <li>- Được KOL có tầm ảnh hưởng gắn link sản phẩm</li>
                                        <li>- Tạo thêm 2 video quảng cáo về sản phẩm</li>
                                        <li>- Đảm bảo 100% có click vào Link và ít nhất 5 đơn thành công</li>
                                        <li>- Thời gian: Khi có đơn hàng thành công</li>
                                    </ul>


                                </div>
                            </div>
                        </div>

                        <div className="relative lg:pt-10">
                            <div className="absolute -left-4 top-10 h-24 w-24 rounded-full bg-orange-200/50 blur-3xl" />
                            <div className="absolute right-4 top-2 h-28 w-28 rounded-full bg-sky-200/40 blur-3xl" />

                            <div className="relative rounded-4xl border border-white/70 bg-white/90 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur sm:p-6">
                                <div className="mb-5 flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-base font-semibold text-slate-900">Nền tảng sẽ được sử dụng</h2>
                                        <p className="mt-1 text-xs text-slate-500">Tự động được chọn theo gói bạn lựa chọn</p>
                                    </div>
                                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                        {selectedPlan ? `${selectedPlatforms.size} nền tảng` : 'Chưa chọn gói'}
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/90 p-4">
                                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Thông tin</div>
                                    <div className="mt-2 text-sm text-slate-600">
                                        Các nền tảng sẽ tự động được chọn khi bạn lựa chọn gói. Hệ thống sẽ tối ưu hóa rải link theo đặc tính từng nền tảng.
                                    </div>
                                </div>

                                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {PLATFORM_ITEMS.map((item) => {
                                        const Icon = item.icon as React.ElementType;
                                        const isSelected = selectedPlatforms.has(item.name);
                                        const src = item.gif ?? item.img;

                                        return (
                                            <div
                                                key={item.name}
                                                className={`rounded-3xl border p-2 shadow-sm transition ${isSelected ? 'border-orange-300 bg-orange-50/70 ring-2 ring-orange-200' : 'border-slate-200 bg-white opacity-50 grayscale'}`}
                                            >
                                                <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-2xl bg-linear-to-br ${item.tone} text-white shadow-sm shadow-black/10 ${isSelected ? 'ring-2 ring-white' : ''}`}>
                                                    {src ? (
                                                        <Image src={src} alt={`${item.name} logo`} width={20} height={20} unoptimized className="object-contain" />
                                                    ) : (
                                                        <Icon className="h-3 w-3" />
                                                    )}
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                                                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isSelected ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                                                        {isSelected ? '✓ Sử dụng' : 'Không dùng'}
                                                    </span>
                                                </div>
                                                <div className="mt-1 text-sm leading-6 text-slate-500">{item.hint}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
            <History />

            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={signInWithGoogleRedirect}
            />

            {showPlanModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-8">
                        <div className="mb-4 flex items-center justify-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100">
                                <AlertCircle className="h-6 w-6 text-orange-600" />
                            </div>
                        </div>

                        <h3 className="text-center text-lg font-bold text-slate-900">Vui lòng chọn gói dịch vụ</h3>
                        <p className="mt-2 text-center text-sm text-slate-600">
                            Trước khi bắt đầu rải link, bạn cần chọn một trong các gói dịch vụ bên dưới.
                        </p>

                        <div className="mt-6 grid gap-3 sm:grid-cols-3">
                            <button
                                onClick={() => checkAndDeductBalance('starter')}
                                disabled={isCheckingBalance || starterUsedToday >= 2}
                                className={`rounded-2xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed ${starterUsedToday >= 2 ? 'opacity-40' : ''}`}
                            >
                                {isCheckingBalance ? <Loader2 className="inline h-4 w-4 animate-spin" /> : starterUsedToday >= 2 ? 'Đã dùng hết hôm nay' : 'Starter'}
                            </button>
                            <button
                                onClick={() => checkAndDeductBalance('pro')}
                                disabled={isCheckingBalance}
                                className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isCheckingBalance ? <Loader2 className="inline h-4 w-4 animate-spin" /> : 'Pro'}
                            </button>
                            <button
                                onClick={() => checkAndDeductBalance('max')}
                                disabled={isCheckingBalance}
                                className="rounded-2xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isCheckingBalance ? <Loader2 className="inline h-4 w-4 animate-spin" /> : 'Max'}
                            </button>
                        </div>

                        <button
                            onClick={() => setShowPlanModal(false)}
                            disabled={isCheckingBalance}
                            className="mt-4 w-full rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}

            {showBalanceModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-8">
                        <div className="mb-4 flex items-center justify-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
                                <AlertCircle className="h-6 w-6 text-red-600" />
                            </div>
                        </div>

                        <h3 className="text-center text-lg font-bold text-slate-900">Số dư không đủ</h3>
                        <p className="mt-4 text-center text-sm text-slate-600">
                            {balanceError}
                        </p>

                        <button
                            onClick={() => setShowBalanceModal(false)}
                            className="mt-6 w-full rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}

            {showSuccessModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl border border-white/70 bg-white/95 p-6 shadow-2xl backdrop-blur sm:p-8">
                        <div className="mb-4 flex items-center justify-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                                <Check className="h-6 w-6 text-green-600" />
                            </div>
                        </div>

                        <h3 className="text-center text-lg font-bold text-slate-900">Thành công!</h3>
                        <p className="mt-4 text-center text-sm text-slate-600">
                            {successMessage}
                        </p>

                        <button
                            onClick={() => {
                                setShowSuccessModal(false);
                                setAffiliateLink('');
                                setSelectedPlan(undefined);
                            }}
                            className="mt-6 w-full rounded-2xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

export default AutoLink;