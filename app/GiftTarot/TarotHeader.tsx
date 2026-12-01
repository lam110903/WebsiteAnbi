'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, Gift, Home, UserRound, Volume2, VolumeX, Wallet, X } from 'lucide-react'
import useFirebaseAuth from '../hooks/useFirebaseAuth'
import LoginModal from '../components/ui/LoginModal'
import TarotCards from './TarotCards'
import Process from './Process'
import Prize from './Prize'
import TarotHistory, { type TarotHistoryEntry } from './TarotHistory'

interface TarotHeaderProps {
    openedCards: TarotHistoryEntry[]
    onCardOpened: (cardNumber: number, prize?: { name: string; price?: number } | null, openedAt?: string, hasPrizeResult?: boolean) => void
    onRoundReset: () => void
}

interface UserListResponse {
    users?: Array<{
        id: string
        balance?: number
    }>
}

export default function TarotHeader({ openedCards, onCardOpened, onRoundReset }: TarotHeaderProps) {
    const { user, loading, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth()
    const getAuthToken = useCallback(async () => {
        if (!user) throw new Error('Vui lòng đăng nhập để mở lá bài')
        return user.getIdToken()
    }, [user])
    const [balance, setBalance] = useState<number | null>(null)
    const [balanceLoadFailed, setBalanceLoadFailed] = useState(false)
    const [showLoginModal, setShowLoginModal] = useState(false)
    const [showRules, setShowRules] = useState(false)
    const [showListenPrompt, setShowListenPrompt] = useState(true)
    const [isNoticePlaying, setIsNoticePlaying] = useState(false)
    const noticeAudioRef = useRef<HTMLAudioElement | null>(null)

    useEffect(() => {
        const timer = window.setTimeout(() => setShowListenPrompt(false), 5000)
        return () => window.clearTimeout(timer)
    }, [])

    useEffect(() => () => {
        if (noticeAudioRef.current) {
            noticeAudioRef.current.pause()
            noticeAudioRef.current.currentTime = 0
        }
    }, [])

    useEffect(() => {
        if (user) {
            setShowLoginModal(false)
        }
    }, [user])

    useEffect(() => {
        let cancelled = false

        if (!user) {
            setBalance(null)
            setBalanceLoadFailed(false)
            return
        }

        setBalance(null)
        setBalanceLoadFailed(false)

        const loadBalance = async () => {
            try {
                const response = await fetch('/api/admin/users/list')
                if (!response.ok) {
                    throw new Error(`Không thể tải số dư tài khoản (${response.status})`)
                }

                const data: UserListResponse = await response.json()
                const account = data.users?.find((item) => item.id === user.uid)

                if (!cancelled) {
                    setBalance(typeof account?.balance === 'number' ? account.balance : 0)
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Không thể tải số dư tài khoản Tarot:', error)
                    setBalanceLoadFailed(true)
                }
            }
        }

        void loadBalance()

        return () => {
            cancelled = true
        }
    }, [user])

    const handleGoogleSignIn = async () => {
        await signInWithGoogle()
    }

    const handleGoogleSignInRedirect = async () => {
        await signInWithGoogleRedirect()
    }

    const toggleNoticeAudio = async () => {
        if (!noticeAudioRef.current) {
            noticeAudioRef.current = new Audio('/sounds/luuy.mp3')
            noticeAudioRef.current.addEventListener('ended', () => setIsNoticePlaying(false))
        }

        const audio = noticeAudioRef.current
        if (!audio.paused) {
            audio.pause()
            audio.currentTime = 0
            setIsNoticePlaying(false)
            return
        }

        audio.currentTime = 0
        try {
            await audio.play()
            setIsNoticePlaying(true)
        } catch (error) {
            console.error('Không thể phát âm thanh lưu ý:', error)
            setIsNoticePlaying(false)
        }
    }

    return (
        <>
            <div className="relative min-h-screen overflow-hidden text-white">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-[120px]" />
                    <div className="absolute -right-32 top-48 h-96 w-96 rounded-full bg-amber-400/10 blur-[120px]" />
                </div>

                <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
                    <header className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-6">
                        <nav aria-label="Điều hướng" className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
                            <Link href="/" aria-label="Anbi - về trang chủ" className="shrink-0">
                                <Image
                                    src="/logo2.webp"
                                    alt="Anbi"
                                    width={64}
                                    height={64}
                                    className="h-11 w-11 rounded-2xl border border-amber-200/70 bg-amber-50 p-1 object-contain shadow-[0_0_18px_rgba(251,191,36,0.2)] transition hover:border-amber-300 sm:h-14 sm:w-14 sm:p-1.5"
                                />
                            </Link>

                            <button
                                type="button"
                                onClick={() => setShowRules(true)}
                                aria-expanded={showRules}
                                aria-controls="tarot-rules-dialog"
                                className="flex items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:gap-2 sm:px-3 sm:text-sm"
                            >
                                <BookOpen size={17} aria-hidden="true" />
                                <span>Thể lệ</span>
                            </button>

                            <button
                                type="button"
                                onClick={toggleNoticeAudio}
                                aria-pressed={isNoticePlaying}
                                aria-label={isNoticePlaying ? 'Tắt âm thanh lưu ý' : 'Nghe lưu ý'}
                                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:gap-2 sm:px-3 sm:text-sm ${isNoticePlaying
                                    ? 'border-amber-300/40 bg-amber-300/10 text-amber-100'
                                    : 'border-white/10 text-slate-300 hover:bg-white/[0.07] hover:text-white'
                                    }`}
                            >
                                {isNoticePlaying
                                    ? <VolumeX size={17} aria-hidden="true" />
                                    : <Volume2 size={17} aria-hidden="true" />}
                                <span>{isNoticePlaying ? 'Tắt lưu ý' : 'Nghe lưu ý'}</span>
                            </button>

                            <Link
                                href="/"
                                className="flex items-center gap-1.5 rounded-xl border border-white/10 px-2.5 py-2.5 text-xs font-medium text-slate-300 transition hover:border-amber-300/30 hover:bg-white/[0.07] hover:text-white sm:gap-2 sm:px-3 sm:text-sm"
                            >
                                <Home size={17} aria-hidden="true" />
                                <span className="hidden sm:inline">Về trang chủ</span>
                                <span className="sm:hidden">Trang chủ</span>
                            </Link>
                        </nav>

                        {loading ? (
                            <div className="h-12 w-full animate-pulse rounded-xl bg-white/[0.06] sm:h-14 sm:w-36" aria-label="Đang tải tài khoản" />
                        ) : user ? (
                            <div className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-amber-300/15 bg-amber-300/[0.07] px-3 py-2.5 sm:w-auto">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-300/10 text-amber-300">
                                    <Wallet size={19} aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                    <p className="max-w-40 truncate text-xs font-medium text-slate-300">
                                        {user.displayName || user.email?.split('@')[0] || 'Người dùng'}
                                    </p>
                                    <p className="text-sm font-bold tracking-wide text-amber-200">
                                        {balanceLoadFailed
                                            ? 'Không tải được số dư'
                                            : balance === null
                                                ? 'Đang tải số dư...'
                                                : `${balance.toLocaleString('vi-VN')} ₫`}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowLoginModal(true)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-300/30 bg-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-orange-500/10 transition hover:bg-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto"
                            >
                                <UserRound size={17} aria-hidden="true" />
                                Đăng nhập
                            </button>
                        )}
                    </header>

                    <Prize />

                    <div className="mt-5 flex justify-center">
                        <Process openedCount={openedCards.length} />
                    </div>

                    <section className="flex flex-1 flex-col items-center py-12 text-center sm:py-16">
                        <div className="mb-8">
                            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                                Lật Bài <span className="bg-gradient-to-r from-amber-200 to-fuchsia-300 bg-clip-text text-transparent">Chọn Quà</span>
                            </h1>
                            <p className="mt-3 text-sm leading-6 text-slate-400 sm:text-base">
                                Chọn một lá bài bên dưới để khám phá phần quà bí mật của bạn.
                            </p>
                        </div>

                        <TarotCards
                            onCardOpened={onCardOpened}
                            onRoundReset={onRoundReset}
                            accountUid={user?.uid || null}
                            isAuthenticated={Boolean(user)}
                            authLoading={loading}
                            onRequireLogin={() => setShowLoginModal(true)}
                            getAuthToken={getAuthToken}
                            onBalanceChanged={setBalance}
                        />
                        <div className="mt-10 flex w-full justify-center">
                            <TarotHistory entries={openedCards} />
                        </div>
                    </section>
                </div>
            </div>
            {showListenPrompt && (
                <div
                    role="status"
                    className="fixed left-1/2 top-4 z-[90] flex w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-200/30 bg-slate-950/95 px-4 py-3 text-sm text-white shadow-2xl shadow-black/40 backdrop-blur-md"
                >
                    <Volume2 size={18} className="shrink-0 text-amber-300" aria-hidden="true" />
                    <span className="min-w-0 flex-1 font-medium">Bạn có muốn nghe lưu ý không?</span>
                    <button
                        type="button"
                        onClick={() => {
                            setShowListenPrompt(false)
                            void toggleNoticeAudio()
                        }}
                        className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        Có
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowListenPrompt(false)}
                        className="rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                    >
                        Không
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowListenPrompt(false)}
                        aria-label="Đóng lời nhắc nghe lưu ý"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                </div>
            )}
            {showRules && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setShowRules(false)
                    }}
                >
                    <section
                        id="tarot-rules-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tarot-rules-title"
                        className="relative w-full max-w-lg rounded-3xl border border-amber-200/20 bg-[#151326] p-6 text-left shadow-2xl shadow-black/60 sm:p-8"
                    >
                        <button
                            type="button"
                            onClick={() => setShowRules(false)}
                            aria-label="Đóng thể lệ"
                            className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                        >
                            <X size={20} aria-hidden="true" />
                        </button>
                        <h2 id="tarot-rules-title" className="mb-5 flex items-center gap-3 pr-10 text-xl font-bold text-amber-200 sm:text-2xl">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300/10">
                                <Gift size={22} aria-hidden="true" />
                            </span>
                            Thể lệ lật bài
                        </h2>
                        <ul className="list-disc space-y-3 pl-5 text-sm leading-6 text-slate-200 marker:text-amber-300 sm:text-base">
                            <li>Mỗi tài khoản được xào bài một lần trong tuần.</li>
                            <li>Lá bài đã mở và phần thưởng được lưu đến khi sang tuần mới.</li>
                            <li>Phí mở mỗi lá bài là 50.000₫; phần thưởng được cộng vào số dư sau khi mở.</li>
                            <li>Lượt chơi và lịch sử được làm mới lúc 00:00 thứ Hai (giờ Việt Nam).</li>
                            <li>**Lưu ý quan trọng:** Các sản phẩm đặt biệt mỗi tuần chỉ có khoảng 4-5 sản phẩm, vì vậy Anbi sẽ dựa trên các tài khoản mở ra đầu tiên và hoàn trả tiền lại cho các tài khoản mở ra sau.</li>
                        </ul>
                    </section>
                </div>
            )}
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={handleGoogleSignInRedirect}
            />
        </>
    )
}
