'use client'
import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Check, Copy, RefreshCw, Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import BoxHeader from './BoxHeader'
import BoxActivity from './BoxActivity'
import GiftPicker, { type BoxGift } from './GiftPicker'
import useFirebaseAuth from '../hooks/useFirebaseAuth'
import LoginModal from '../components/ui/LoginModal'

const BOX_COUNT = 5
const BOX_OPEN_FEE = 30_000

const COUNTDOWN_FROM = 3
const COUNTDOWN_STEP_MS = 900

const SHUFFLE_TOTAL_MS = 10000
const SHUFFLE_START_DELAY = 1300  // lúc bắt đầu: đổi vị trí rất chậm rãi
const SHUFFLE_END_DELAY = 550     // lúc gần hết 10s: nhanh hơn nhưng vẫn thong thả, không dồn dập

const GAME_STEPS = ['Chọn quà', 'Trộn hộp', 'Mở hộp']

const focusRing =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#53634d]'

type BoxAward = {
    _id?: string
    code?: string
    name: string
    description: string
    bonusBalance?: number
    imageUrl?: string
}

function CloseButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f5ef] text-[#53634d] transition-colors hover:bg-[#e6e9e0] ${focusRing}`}
        >
            <X className="h-4 w-4" />
        </button>
    )
}

function CopyCodeButton({ code, copied, onCopy }: { code: string; copied: boolean; onCopy: (code: string) => void }) {
    return (
        <button
            type="button"
            onClick={() => onCopy(code)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-[#53634d] shadow-sm ring-1 ring-[#e3e6dd] transition-colors hover:bg-[#eef1ea] ${focusRing}`}
        >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Đã sao chép' : 'Sao chép'}
        </button>
    )
}

function Stepper({ current }: { current: number }) {
    return (
        <ol className="mx-auto mb-6 flex w-full max-w-md items-center" aria-label="Các bước chơi">
            {GAME_STEPS.map((label, index) => {
                const done = index < current
                const active = index === current
                return (
                    <li
                        key={label}
                        aria-current={active ? 'step' : undefined}
                        className={`flex items-center ${index < GAME_STEPS.length - 1 ? 'flex-1' : ''}`}
                    >
                        <div className="flex flex-col items-center gap-1.5">
                            <span
                                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors ${done
                                    ? 'bg-[#53634d] text-white'
                                    : active
                                        ? 'bg-white text-[#53634d] shadow-md ring-2 ring-[#53634d]'
                                        : 'bg-white/80 text-[#899281] ring-1 ring-[#d5d9ce]'
                                    }`}
                            >
                                {done ? <Check className="h-4 w-4" /> : index + 1}
                            </span>
                            <span className={`text-xs font-semibold ${active || done ? 'text-[#20251f]' : 'text-[#899281]'}`}>{label}</span>
                        </div>
                        {index < GAME_STEPS.length - 1 && (
                            <span
                                className={`mx-2 mb-5 h-0.5 flex-1 rounded-full transition-colors ${done ? 'bg-[#53634d]' : 'bg-[#d5d9ce]'}`}
                            />
                        )}
                    </li>
                )
            })}
        </ol>
    )
}

const BoxPage = () => {
    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth()
    const [isOpen, setIsOpen] = useState(false)
    const [showLoginModal, setShowLoginModal] = useState(false)
    const [activePanel, setActivePanel] = useState<'rules' | 'prizes' | null>('rules')
    const [hasSelectedGift, setHasSelectedGift] = useState(false)
    const [hasShuffleFinished, setHasShuffleFinished] = useState(false)
    const [openedBox, setOpenedBox] = useState<number | null>(null)
    const [hasTriedOpening, setHasTriedOpening] = useState(false)
    const [selectedGift, setSelectedGift] = useState<BoxGift | null>(null)
    const [missAward, setMissAward] = useState<BoxGift | null>(null)
    const [awardedBonus, setAwardedBonus] = useState(0)
    const [copiedAwardCode, setCopiedAwardCode] = useState<string | null>(null)
    const [openResult, setOpenResult] = useState<'win' | 'miss' | null>(null)
    const [openError, setOpenError] = useState<string | null>(null)
    const [insufficientBalance, setInsufficientBalance] = useState<{ balance: number; requiredAmount: number } | null>(null)
    const [isResultModalOpen, setIsResultModalOpen] = useState(false)
    const [isOpeningBox, setIsOpeningBox] = useState(false)
    const [activityRefreshKey, setActivityRefreshKey] = useState(0)
    const [balanceRefreshKey, setBalanceRefreshKey] = useState(0)
    const [countdown, setCountdown] = useState<number | null>(null)
    const [isShuffling, setIsShuffling] = useState(false)
    const [boxOrder, setBoxOrder] = useState(() => Array.from({ length: BOX_COUNT }, (_, i) => i))
    const [receivingBox, setReceivingBox] = useState<number | null>(null)
    const [flyingGift, setFlyingGift] = useState<{ giftId: string; image: string; targetBox: number } | null>(null)
    const [awards, setAwards] = useState<BoxAward[]>([])
    const [awardsLoading, setAwardsLoading] = useState(false)

    // Ref theo boxIndex (định danh cố định của từng hộp, không phải theo vị trí trong grid)
    const articleRefs = useRef<Record<number, HTMLDivElement | null>>({})
    const boxRefs = useRef<Record<number, HTMLDivElement | null>>({})
    const flyingGiftRef = useRef<HTMLDivElement | null>(null)

    const prevRectsRef = useRef<Record<number, DOMRect>>({})
    const currentDurationRef = useRef(SHUFFLE_START_DELAY)
    const shuffleTimer = useRef<number | null>(null)
    const countdownTimer = useRef<number | null>(null)
    const countdownAudioRef = useRef<HTMLAudioElement | null>(null)
    const shuffleAudioRef = useRef<HTMLAudioElement | null>(null)
    const resultAudioRef = useRef<HTMLAudioElement | null>(null)

    useEffect(() => {
        if (user) setShowLoginModal(false)
    }, [user])

    useEffect(() => {
        if (activePanel !== 'prizes') return

        const loadAwards = async () => {
            setAwardsLoading(true)
            try {
                const response = await fetch('/api/admin/box-awards', { cache: 'no-store' })
                const data = await response.json()
                if (response.ok) setAwards(data.data || [])
            } catch {
                setAwards([])
            } finally {
                setAwardsLoading(false)
            }
        }

        loadAwards()
    }, [activePanel])

    useEffect(() => {
        const shuffleAudio = shuffleAudioRef.current
        return () => {
            if (shuffleTimer.current) window.clearTimeout(shuffleTimer.current)
            if (countdownTimer.current) window.clearTimeout(countdownTimer.current)
            shuffleAudio?.pause()
        }
    }, [])

    useEffect(() => {
        if (!flyingGift) return

        const startedAt = performance.now()
        let frameId = 0

        const animateGift = (now: number) => {
            const giftElement = flyingGiftRef.current
            const targetElement = boxRefs.current[flyingGift.targetBox]

            if (giftElement && targetElement) {
                const progress = Math.min((now - startedAt) / 2400, 1)
                const easedProgress = 1 - (1 - progress) ** 3
                const targetRect = targetElement.getBoundingClientRect()
                const targetX = targetRect.left + targetRect.width / 2
                const targetY = targetRect.top + targetRect.height / 2
                const startX = window.innerWidth / 2
                const startY = window.innerHeight / 2
                const x = startX + (targetX - startX) * easedProgress
                const y = startY + (targetY - startY) * easedProgress
                const scale = 1.15 + (0.08 - 1.15) * easedProgress
                const opacity = progress < 0.12
                    ? progress / 0.12
                    : progress > 0.72
                        ? (1 - progress) / 0.28
                        : 1

                giftElement.style.transform = `translate3d(${x - giftElement.offsetWidth / 2}px, ${y - giftElement.offsetHeight / 2}px, 0) scale(${scale}) rotate(${progress * 13 - 5}deg)`
                giftElement.style.opacity = String(opacity)
            }

            if (now - startedAt >= 2400) {
                setFlyingGift(null)
                setReceivingBox(null)
                return
            }

            frameId = window.requestAnimationFrame(animateGift)
        }

        frameId = window.requestAnimationFrame(animateGift)
        return () => window.cancelAnimationFrame(frameId)
    }, [flyingGift])

    const captureRects = () => {
        const rects: Record<number, DOMRect> = {}
        for (let boxIndex = 0; boxIndex < BOX_COUNT; boxIndex += 1) {
            const el = articleRefs.current[boxIndex]
            if (el) rects[boxIndex] = el.getBoundingClientRect()
        }
        return rects
    }

    // Sau mỗi lần đổi vị trí, "nối" từ vị trí cũ sang vị trí mới bằng transform (FLIP)
    useLayoutEffect(() => {
        const prevRects = prevRectsRef.current
        if (!Object.keys(prevRects).length) return

        // Thời lượng trượt luôn thấp hơn khoảng cách giữa 2 lần đổi một chút, để không bị chồng animation
        const duration = Math.max(currentDurationRef.current * 0.85, 260)

        for (let boxIndex = 0; boxIndex < BOX_COUNT; boxIndex += 1) {
            const el = articleRefs.current[boxIndex]
            const prevRect = prevRects[boxIndex]
            if (!el || !prevRect) continue

            const newRect = el.getBoundingClientRect()
            const dx = prevRect.left - newRect.left
            const dy = prevRect.top - newRect.top

            if (!dx && !dy) continue

            el.style.transition = 'none'
            el.style.transform = `translate(${dx}px, ${dy}px)`
            // ép reflow để trình duyệt ghi nhận transform "before" trước khi animate
            void el.offsetWidth

            requestAnimationFrame(() => {
                el.style.transition = `transform ${duration}ms cubic-bezier(0.35, 0.1, 0.2, 1)`
                el.style.transform = 'translate(0, 0)'
            })
        }
    }, [boxOrder])

    const runShuffle = () => {
        const startedAt = performance.now()
        setIsShuffling(true)
        currentDurationRef.current = SHUFFLE_START_DELAY
        if (shuffleAudioRef.current) {
            shuffleAudioRef.current.currentTime = 0
            void shuffleAudioRef.current.play().catch(() => undefined)
        }

        const shuffle = () => {
            const elapsed = performance.now() - startedAt
            const progress = Math.min(elapsed / SHUFFLE_TOTAL_MS, 1)

            // đo vị trí hiện tại TRƯỚC khi đổi thứ tự
            prevRectsRef.current = captureRects()

            setBoxOrder((currentOrder) => {
                const nextOrder = [...currentOrder]
                for (let index = nextOrder.length - 1; index > 0; index -= 1) {
                    const swapIndex = Math.floor(Math.random() * (index + 1))
                        ;[nextOrder[index], nextOrder[swapIndex]] = [nextOrder[swapIndex], nextOrder[index]]
                }
                return nextOrder
            })

            if (progress >= 1) {
                setIsShuffling(false)
                setHasShuffleFinished(true)
                shuffleTimer.current = null
                shuffleAudioRef.current?.pause()
                if (shuffleAudioRef.current) shuffleAudioRef.current.currentTime = 0
                return
            }

            // chậm -> nhanh dần nhưng dừng lại ở mức thong thả, không dồn dập
            const nextDelay = SHUFFLE_START_DELAY - progress * (SHUFFLE_START_DELAY - SHUFFLE_END_DELAY)
            currentDurationRef.current = nextDelay
            shuffleTimer.current = window.setTimeout(shuffle, nextDelay)
        }

        shuffle()
    }

    const startShuffle = () => {
        if (!user) {
            setShowLoginModal(true)
            return
        }
        if (!hasSelectedGift || hasShuffleFinished || isShuffling || countdown !== null) return

        const countdownAudio = countdownAudioRef.current
        if (countdownAudio) {
            countdownAudio.currentTime = 0
            void countdownAudio.play().catch(() => undefined)
        }

        setCountdown(COUNTDOWN_FROM)

        const tick = (value: number) => {
            countdownTimer.current = window.setTimeout(() => {
                if (value <= 1) {
                    setCountdown(null)
                    countdownTimer.current = null
                    runShuffle()
                    return
                }
                setCountdown(value - 1)
                tick(value - 1)
            }, COUNTDOWN_STEP_MS)
        }

        tick(COUNTDOWN_FROM)
    }

    const handleBoxClick = async (boxIndex: number) => {
        if (hasShuffleFinished) {
            if (hasTriedOpening || isOpeningBox || !selectedGift) return

            setIsOpeningBox(true)
            setOpenError(null)
            try {
                const token = await user?.getIdToken()
                if (!token) {
                    setShowLoginModal(true)
                    return
                }

                const response = await fetch('/api/box/spins', {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ selectedAwardId: selectedGift.id }),
                })
                const data = await response.json()
                if (response.status === 402) {
                    setInsufficientBalance({
                        balance: typeof data.balance === 'number' ? data.balance : 0,
                        requiredAmount: typeof data.requiredAmount === 'number' ? data.requiredAmount : BOX_OPEN_FEE,
                    })
                    return
                }
                if (!response.ok) throw new Error(data.error || 'Không thể mở hộp')

                if (resultAudioRef.current) {
                    resultAudioRef.current.currentTime = 0
                    void resultAudioRef.current.play().catch(() => undefined)
                }
                setHasTriedOpening(true)
                setOpenedBox(boxIndex)
                setOpenResult(data.result)
                setMissAward(data.missAward || null)
                setAwardedBonus(typeof data.bonusAmount === 'number' ? data.bonusAmount : 0)
                setIsResultModalOpen(true)
                setActivityRefreshKey((current) => current + 1)
                setBalanceRefreshKey((current) => current + 1)
            } catch (error) {
                setOpenError(error instanceof Error ? error.message : 'Không thể mở hộp')
            } finally {
                setIsOpeningBox(false)
            }
            return
        }

        startShuffle()
    }

    const resetGame = (openGiftPicker: boolean) => {
        if (shuffleTimer.current) window.clearTimeout(shuffleTimer.current)
        if (countdownTimer.current) window.clearTimeout(countdownTimer.current)
        shuffleAudioRef.current?.pause()
        if (shuffleAudioRef.current) shuffleAudioRef.current.currentTime = 0
        shuffleTimer.current = null
        countdownTimer.current = null
        setIsOpen(openGiftPicker)
        setHasSelectedGift(false)
        setHasShuffleFinished(false)
        setHasTriedOpening(false)
        setOpenedBox(null)
        setOpenResult(null)
        setIsResultModalOpen(false)
        setSelectedGift(null)
        setMissAward(null)
        setAwardedBonus(0)
        setCopiedAwardCode(null)
        setOpenError(null)
        setInsufficientBalance(null)
        setIsOpeningBox(false)
        setIsShuffling(false)
        setCountdown(null)
        setReceivingBox(null)
        setFlyingGift(null)
        setBoxOrder(Array.from({ length: BOX_COUNT }, (_, index) => index))
    }

    const handleReplay = () => resetGame(true)

    const handleGiftSelected = (gift: BoxGift) => {
        const targetBox = Math.floor(Math.random() * BOX_COUNT)
        const targetElement = boxRefs.current[targetBox]

        setIsOpen(false)
        setHasSelectedGift(true)
        setSelectedGift(gift)
        setReceivingBox(targetBox)
        if (targetElement) {
            setFlyingGift({
                giftId: gift.id,
                image: gift.image,
                targetBox,
            })
        }
    }

    const copyAwardCode = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code)
            setCopiedAwardCode(code)
        } catch {
            setCopiedAwardCode(null)
        }
    }

    const isBusy = isShuffling || countdown !== null || isOpeningBox
    const boxesClickable = hasSelectedGift && !isBusy && (!hasShuffleFinished || !hasTriedOpening)

    // Bước hiện tại của trò chơi (0: chọn quà, 1: trộn hộp, 2: mở hộp, 3: hoàn tất)
    const currentStep = !hasSelectedGift ? 0 : !hasShuffleFinished ? 1 : hasTriedOpening ? 3 : 2

    const hintText = !hasSelectedGift
        ? 'Chọn một phần quà để bắt đầu.'
        : countdown !== null || isShuffling
            ? 'Theo dõi thật kỹ các hộp đang di chuyển nhé.'
            : !hasShuffleFinished
                ? 'Nhấn Bắt đầu để trộn hộp.'
                : !hasTriedOpening
                    ? 'Chọn 1 hộp bạn muốn mở.'
                    : openResult === 'miss'
                        ? 'Chưa trúng lần này. Bạn có thể mở lại.'
                        : 'Chúc mừng bạn!'

    return (
        <main className="relative min-h-screen overflow-x-clip bg-[#f7f4ee] px-5 py-10 text-[#20251f] sm:px-8 sm:py-14 lg:px-12">
            {/* Ảnh nền: đặt file box-bg.svg trong thư mục /public */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-225 bg-cover bg-top"
                style={{
                    backgroundImage:
                        "linear-gradient(to bottom, rgba(247,244,238,0) 55%, #f7f4ee 100%), url('/123.svg')",
                }}
            />

            <section className="relative mx-auto max-w-5xl">
                <BoxHeader activePanel={activePanel} onPanelChange={setActivePanel} balanceRefreshKey={balanceRefreshKey} />

                {activePanel && (
                    <div
                        className="fixed inset-0 z-60 flex items-start justify-center overflow-y-auto bg-[#20251f]/55 p-4 backdrop-blur-sm sm:items-center sm:p-8"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Thông tin chương trình"
                        onClick={() => setActivePanel(null)}
                    >
                        <section
                            className="relative my-auto w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-[#e3e6dd] sm:p-8"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <CloseButton label="Đóng thông tin chương trình" onClick={() => setActivePanel(null)} />
                            {activePanel === 'rules' ? (
                                <div>
                                    <h2 className="mb-6 pr-10 text-2xl font-bold tracking-tight text-[#20251f]">Thể lệ tham gia</h2>
                                    <div className="space-y-4">
                                        <section className="rounded-2xl bg-[#f3f5ef] p-5">
                                            <h3 className="mb-4 font-semibold text-[#20251f]">Quy trình mở hộp</h3>
                                            <ol className="space-y-3 text-sm leading-6 text-[#687260]">
                                                {[
                                                    'Chọn 1 trong 3 phần quà để tiến hành mở hộp.',
                                                    'Quan sát thật kỹ các hộp đang di chuyển và chọn đúng hộp muốn mở.',
                                                    `Mỗi lượt chỉ mở được 1 hộp. Phí mở hộp là ${BOX_OPEN_FEE.toLocaleString('vi-VN')}đ và sẽ được trừ vào số dư tài khoản.`,
                                                ].map((text, index) => (
                                                    <li key={text} className="flex gap-3">
                                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#53634d] text-xs font-bold text-white">{index + 1}</span>
                                                        <span>{text}</span>
                                                    </li>
                                                ))}
                                            </ol>
                                        </section>
                                        <section className="rounded-2xl bg-[#f3f5ef] p-5">
                                            <h3 className="mb-4 font-semibold text-[#20251f]">Xác nhận và trao thưởng</h3>
                                            <ul className="space-y-3 text-sm leading-6 text-[#687260]">
                                                <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#53634d]" /><span>Để đảm bảo minh bạch, vui lòng chụp ảnh màn hình kết quả trúng thưởng và gửi cho <Link href="https://m.me/108522968993821" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#53634d] underline underline-offset-2 hover:text-[#3f4e3a]">fanpage</Link> để xác nhận.</span></li>
                                                <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#53634d]" /><span>Phần thưởng hiện vật không có giá trị quy đổi thành tiền mặt hoặc tiền số. Thời gian trao giải hiện vật dự kiến từ 2–5 ngày.</span></li>
                                            </ul>
                                        </section>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <h2 className="mb-6 pr-10 text-2xl font-bold tracking-tight text-[#20251f]">Tất cả giải thưởng</h2>
                                    {awardsLoading ? (
                                        <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
                                            {Array.from({ length: 4 }).map((_, i) => (
                                                <div key={i} className="flex animate-pulse items-center gap-3 rounded-2xl bg-[#f3f5ef] p-3">
                                                    <div className="h-16 w-16 shrink-0 rounded-xl bg-[#e6e9e0]" />
                                                    <div className="flex-1 space-y-2">
                                                        <div className="h-4 w-2/3 rounded bg-[#e6e9e0]" />
                                                        <div className="h-3 w-full rounded bg-[#eceee8]" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : awards.length === 0 ? (
                                        <p className="rounded-2xl border border-dashed border-[#cfd4c6] px-5 py-10 text-center text-sm text-[#687260]">Chưa có giải thưởng nào.</p>
                                    ) : (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            {awards.map((award, index) => (
                                                <div key={award._id || `${award.name}-${index}`} className="flex items-center gap-3 rounded-2xl bg-[#f3f5ef] p-3">
                                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white shadow-sm">
                                                        <Image
                                                            src={award.imageUrl || '/box.png'}
                                                            alt={award.name}
                                                            fill
                                                            sizes="64px"
                                                            unoptimized
                                                            className="object-contain p-1"
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="break-words font-semibold text-[#20251f]">{award.name}</p>
                                                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#687260]">{award.description}</p>
                                                        <p className="mt-1 text-sm font-semibold text-emerald-700">
                                                            Tiền thưởng: {(award.bonusBalance ?? 0).toLocaleString('vi-VN')}đ
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>
                )}

                {/* Sân chơi */}
                <div className="rounded-[2rem] bg-white/60 p-4 shadow-xl shadow-[#53634d]/10 ring-1 ring-white/80 backdrop-blur-md sm:p-8">
                    <Stepper current={currentStep} />

                    {selectedGift && (
                        <div className="mx-auto mb-5 flex w-fit max-w-full items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-5 shadow-sm ring-1 ring-[#e3e6dd]">
                            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#f7f4ee]">
                                <Image src={selectedGift.image} alt="" fill sizes="36px" unoptimized className="object-contain p-1" />
                            </span>
                            <p className="min-w-0 truncate text-sm text-[#687260]">
                                Phần quà đã chọn: <span className="font-semibold text-[#20251f]">{selectedGift.title}</span>
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                        {boxOrder.map((boxIndex, index) => (
                            <div
                                key={`box-${boxIndex}`}
                                ref={(element) => {
                                    articleRefs.current[boxIndex] = element
                                }}
                                className={`group relative animate-box-motion ${boxesClickable ? 'cursor-pointer' : ''} ${focusRing}`}
                                style={{ animationDelay: `${index * 180}ms` }}
                                role={hasSelectedGift ? 'button' : undefined}
                                tabIndex={hasSelectedGift && (!hasShuffleFinished || !hasTriedOpening) ? 0 : undefined}
                                onClick={() => handleBoxClick(boxIndex)}
                                onKeyDown={(event) => {
                                    if (hasSelectedGift && (!hasShuffleFinished || !hasTriedOpening) && (event.key === 'Enter' || event.key === ' ')) {
                                        event.preventDefault()
                                        handleBoxClick(boxIndex)
                                    }
                                }}
                            >
                                {/* bóng đổ dưới hộp */}
                                <span aria-hidden="true" className="absolute inset-x-[22%] bottom-4 h-3 rounded-full bg-[#20251f]/10 blur-md" />
                                <div
                                    ref={(element) => {
                                        boxRefs.current[boxIndex] = element
                                    }}
                                    className={`box-wobble relative mx-auto aspect-square w-[88%] overflow-hidden ${isBusy ? 'is-shuffling' : ''}`}
                                    style={{
                                        animationDelay: `${index * 220}ms`,
                                        animationDuration: `${3.2 + (index % 3) * 0.4}s`,
                                    }}
                                >
                                    <Image
                                        src={openedBox === boxIndex ? '/box2.png' : '/box.png'}
                                        alt={openedBox === boxIndex ? 'Hộp quà đã mở' : 'Hộp quà'}
                                        fill
                                        sizes="(min-width: 1024px) 20vw, 50vw"
                                        className={`relative object-contain p-7 transition-transform duration-500 ease-out ${openedBox === boxIndex ? 'box-open-reveal' : 'group-hover:scale-105'}`}
                                    />
                                    {receivingBox === boxIndex && (
                                        <div className="gift-light absolute left-1/2 top-[8%] z-10 h-8 w-8 -translate-x-1/2 rounded-full">
                                            <span className="absolute inset-0 rounded-full bg-white blur-[3px]" />
                                            <span className="absolute -inset-3 rounded-full bg-amber-100/80 blur-xl" />
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-8 flex flex-col items-center gap-3">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => {
                                    if (hasShuffleFinished && openResult === 'miss') {
                                        handleReplay()
                                    } else if (hasSelectedGift) {
                                        startShuffle()
                                    } else {
                                        setIsOpen(true)
                                    }
                                }}
                                disabled={isBusy || (hasShuffleFinished && openResult !== 'miss')}
                                className={`flex items-center gap-2 rounded-full bg-[#53634d] px-10 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#53634d]/30 transition-all hover:-translate-y-0.5 hover:bg-[#3f4e3a] disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0 ${focusRing}`}
                            >
                                {!hasSelectedGift && <Sparkles className="h-4 w-4" />}
                                {hasSelectedGift
                                    ? hasShuffleFinished
                                        ? openResult === 'win'
                                            ? 'Bạn đã trúng quà!'
                                            : openResult === 'miss'
                                                ? 'Mở lại'
                                                : 'Bạn có thể mở quà'
                                        : countdown !== null
                                            ? `Bắt đầu sau ${countdown}...`
                                            : isShuffling
                                                ? 'Đang trộn...'
                                                : 'Bắt đầu'
                                    : 'Mở'}
                            </button>
                            {hasSelectedGift && hasShuffleFinished && openResult === null && (
                                <button
                                    type="button"
                                    aria-label="Làm mới và chọn lại phần quà"
                                    title="Làm mới và chọn lại phần quà"
                                    onClick={() => resetGame(false)}
                                    className={`absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#53634d] shadow-md ring-1 ring-[#e3e6dd] transition-colors hover:bg-[#eef1ea] ${focusRing}`}
                                >
                                    <RefreshCw className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <p className="text-center text-sm text-[#687260]" aria-live="polite">
                            {hintText}
                            {/* <span className="text-[#899281]"> Phí mỗi lượt {BOX_OPEN_FEE.toLocaleString('vi-VN')}đ.</span> */}
                        </p>
                    </div>
                </div>

                {openError && <p role="alert" className="mx-auto mt-5 w-fit rounded-2xl bg-red-50 px-4 py-3 text-center text-sm text-red-700 ring-1 ring-red-100">{openError}</p>}

                {openResult === 'win' && (
                    <p
                        role="status"
                        className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full bg-emerald-100 px-5 py-3 text-center text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200"
                    >
                        <Sparkles className="h-4 w-4" />
                        Chúc mừng! Bạn đã mở trúng quà.
                    </p>
                )}

                <BoxActivity user={user} refreshKey={activityRefreshKey} />

                {isResultModalOpen && openResult && (
                    <div
                        className="fixed inset-0 z-60 flex items-center justify-center overflow-y-auto bg-[#20251f]/60 p-4 backdrop-blur-sm sm:p-8"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="box-result-title"
                        onClick={() => setIsResultModalOpen(false)}
                    >
                        <section
                            className="relative my-auto w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl ring-1 ring-[#e3e6dd] sm:p-8"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <CloseButton label="Đóng thông báo kết quả" onClick={() => setIsResultModalOpen(false)} />
                            {openResult === 'win' && selectedGift ? (
                                <>
                                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                        <Sparkles className="h-5 w-5" />
                                    </div>
                                    <h2 id="box-result-title" className="mb-5 text-2xl font-bold tracking-tight text-emerald-800">Chúc mừng, bạn đã trúng quà!</h2>
                                    <div className="relative mx-auto mb-5 h-48 w-48 overflow-hidden rounded-3xl bg-linear-to-br from-[#fbf1de] to-[#eef1ea] shadow-inner">
                                        <Image
                                            src={selectedGift.image}
                                            alt={selectedGift.title}
                                            fill
                                            sizes="192px"
                                            unoptimized
                                            className="object-contain p-4"
                                        />
                                    </div>
                                    <h3 className="text-xl font-semibold text-[#20251f]">{selectedGift.title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-[#687260]">{selectedGift.description}</p>
                                    {awardedBonus > 0 && (
                                        <p className="mt-3 text-sm font-semibold text-emerald-700">
                                            Đã cộng {awardedBonus.toLocaleString('vi-VN')}đ vào số dư của bạn.
                                        </p>
                                    )}
                                    <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[#f3f5ef] px-4 py-3 text-sm">
                                        <p className="min-w-0 text-left text-[#687260]">
                                            Mã giải: <span className="font-bold text-[#20251f]">{selectedGift.code}</span>
                                        </p>
                                        <CopyCodeButton code={selectedGift.code} copied={copiedAwardCode === selectedGift.code} onCopy={(code) => void copyAwardCode(code)} />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <h2 id="box-result-title" className="mb-5 pr-6 text-2xl font-bold tracking-tight text-[#20251f]">Chúc mừng bạn đã nhận thưởng!</h2>
                                    {!missAward ? (
                                        <p className="rounded-2xl border border-dashed border-[#cfd4c6] px-4 py-8 text-sm text-[#687260]">Hiện chưa có giải thưởng nào được cấu hình tỷ lệ trúng 50% hoặc 100%.</p>
                                    ) : (
                                        <div className="flex items-center gap-3 rounded-2xl bg-[#f3f5ef] p-3 text-left">
                                            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white shadow-sm">
                                                <Image
                                                    src={missAward.image}
                                                    alt={missAward.title}
                                                    fill
                                                    sizes="80px"
                                                    unoptimized
                                                    className="object-contain p-1"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h3 className="font-semibold text-[#20251f]">{missAward.title}</h3>
                                                <p className="mt-1 text-sm leading-5 text-[#687260]">{missAward.description}</p>
                                                {awardedBonus > 0 && (
                                                    <p className="mt-2 text-sm font-semibold text-emerald-700">
                                                        Đã cộng {awardedBonus.toLocaleString('vi-VN')}đ vào số dư của bạn.
                                                    </p>
                                                )}
                                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm">
                                                    <p className="text-[#687260]">
                                                        Mã giải: <span className="font-bold text-[#20251f]">{missAward.code}</span>
                                                    </p>
                                                    <CopyCodeButton code={missAward.code} copied={copiedAwardCode === missAward.code} onCopy={(code) => void copyAwardCode(code)} />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </div>
                )}

                {flyingGift && (
                    <div
                        ref={flyingGiftRef}
                        className="flying-gift pointer-events-none fixed left-0 top-0 z-70 h-24 w-24 rounded-2xl bg-white/90 p-3 shadow-[0_0_35px_rgba(253,230,138,0.8)]"
                    >
                        <Image
                            src={flyingGift.image}
                            alt={`Phần quà ${flyingGift.giftId}`}
                            fill
                            sizes="96px"
                            className="object-contain p-2"
                        />
                    </div>
                )}

                {countdown !== null && (
                    <div className="countdown-overlay pointer-events-none fixed inset-0 z-60 flex items-center justify-center">
                        <div className="flex h-56 w-56 items-center justify-center rounded-full bg-white/80 shadow-2xl ring-1 ring-white backdrop-blur-md">
                            <span key={countdown} className="countdown-number text-[#53634d]">
                                {countdown}
                            </span>
                        </div>
                    </div>
                )}

                <audio ref={countdownAudioRef} src="/sounds/321.mp3" preload="auto" aria-hidden="true" />
                <audio ref={shuffleAudioRef} src="/sounds/box2.mp3" preload="auto" loop aria-hidden="true" />
                <audio ref={resultAudioRef} src="/sounds/box3.mp3" preload="auto" aria-hidden="true" />

                {isOpen && (
                    <div
                        className="fixed inset-0 z-50 overflow-y-auto bg-[#20251f]/55 px-4 py-8 backdrop-blur-sm sm:px-6 sm:py-12"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="gift-picker-title"
                        onClick={() => setIsOpen(false)}
                    >
                        <div
                            className="relative mx-auto max-w-3xl rounded-3xl bg-[#f7f4ee] p-4 shadow-2xl ring-1 ring-white/60 sm:p-6"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <CloseButton label="Đóng form chọn quà" onClick={() => setIsOpen(false)} />
                            <div id="gift-picker-title">
                                <GiftPicker onGiftSelected={handleGiftSelected} />
                            </div>
                        </div>
                    </div>
                )}

                {insufficientBalance && (
                    <div
                        className="fixed inset-0 z-60 flex items-center justify-center bg-[#20251f]/60 p-4 backdrop-blur-sm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="box-topup-title"
                        onClick={() => setInsufficientBalance(null)}
                    >
                        <section
                            className="relative w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl ring-1 ring-[#e3e6dd] sm:p-8"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <CloseButton label="Đóng thông báo số dư" onClick={() => setInsufficientBalance(null)} />
                            <h2 id="box-topup-title" className="text-2xl font-bold tracking-tight text-[#20251f]">Số dư không đủ</h2>
                            <p className="mt-3 text-sm leading-6 text-[#687260]">
                                Mỗi lượt mở hộp cần {insufficientBalance.requiredAmount.toLocaleString('vi-VN')}đ. Số dư hiện tại của bạn là {insufficientBalance.balance.toLocaleString('vi-VN')}đ.
                            </p>
                            <div className="mt-6 flex flex-col-reverse justify-center gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => setInsufficientBalance(null)}
                                    className={`rounded-full bg-[#f3f5ef] px-6 py-3 text-sm font-semibold text-[#53634d] transition-colors hover:bg-[#e6e9e0] ${focusRing}`}
                                >
                                    Để sau
                                </button>
                                <Link
                                    href="/topup"
                                    onClick={() => setInsufficientBalance(null)}
                                    className={`rounded-full bg-[#53634d] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#53634d]/25 transition-colors hover:bg-[#3f4e3a] ${focusRing}`}
                                >
                                    Nạp thêm
                                </Link>
                            </div>
                        </section>
                    </div>
                )}

                <LoginModal
                    open={showLoginModal}
                    onClose={() => setShowLoginModal(false)}
                    onGoogleSignIn={async () => {
                        await signInWithGoogle()
                    }}
                    onGoogleSignInRedirect={async () => {
                        await signInWithGoogleRedirect()
                    }}
                />
            </section>
            <style jsx>{`
                .box-wobble {
                    transform-origin: 50% 85%;
                    animation-name: box-wobble;
                    animation-timing-function: ease-in-out;
                    animation-iteration-count: infinite;
                }

                @keyframes box-wobble {
                    0%, 100% {
                        transform: rotate(-3deg);
                    }
                    50% {
                        transform: rotate(3deg);
                    }
                }

                .box-open-reveal {
                    transform-origin: 50% 85%;
                    animation: box-open-reveal 850ms cubic-bezier(0.2, 0.8, 0.25, 1) both;
                }

                @keyframes box-open-reveal {
                    0% {
                        opacity: 0.65;
                        transform: scale(0.78) rotate(-7deg);
                    }
                    55% {
                        opacity: 1;
                        transform: scale(1.12) rotate(4deg);
                    }
                    78% {
                        transform: scale(0.96) rotate(-2deg);
                    }
                    100% {
                        transform: scale(1) rotate(0);
                    }
                }

                .group:hover .box-wobble,
                .box-wobble.is-shuffling {
                    animation-play-state: paused;
                }

                .countdown-number {
                    font-size: 7rem;
                    font-weight: 700;
                    line-height: 1;
                    animation: countdown-pop 0.9s ease-out;
                    text-shadow: 0 4px 24px rgba(83, 99, 77, 0.25);
                }

                @keyframes countdown-pop {
                    0% {
                        opacity: 0;
                        transform: scale(0.4);
                    }
                    25% {
                        opacity: 1;
                        transform: scale(1.15);
                    }
                    40% {
                        transform: scale(1);
                    }
                    80% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    100% {
                        opacity: 0;
                        transform: scale(0.9);
                    }
                }

                .gift-light {
                    background: radial-gradient(circle, #fff 0%, #fde68a 35%, rgba(251, 191, 36, 0.12) 70%, transparent 100%);
                    box-shadow: 0 0 12px 5px rgba(253, 230, 138, 0.65), 0 0 30px 12px rgba(251, 191, 36, 0.2);
                    animation: gift-light 2.4s cubic-bezier(0.22, 0.75, 0.3, 1) forwards;
                }

                .flying-gift {
                    transform: translate3d(calc(50vw - 50%), calc(50vh - 50%), 0) scale(1.15);
                    opacity: 0;
                    will-change: transform, opacity;
                }

                @keyframes gift-light {
                    0% {
                        opacity: 0;
                        transform: translate(-50%, -30px) scale(0.55);
                    }
                    25% {
                        opacity: 0.9;
                        transform: translate(-50%, 10px) scale(1);
                    }
                    70% {
                        opacity: 0.75;
                        transform: translate(-50%, 58px) scale(0.8);
                    }
                    100% {
                        opacity: 0;
                        transform: translate(-50%, 100px) scale(0.12);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .box-wobble {
                        animation: none;
                    }
                }
            `}</style>
        </main>
    )
}

export default BoxPage