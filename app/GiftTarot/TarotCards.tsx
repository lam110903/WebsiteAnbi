'use client'

import Image from 'next/image'
import Link from 'next/link'
import { CircleAlert, Shuffle, Sparkles, Wallet, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface TarotPrize {
    id: string
    name: string
    imageUrl: string
    type: 'special' | 'secondary' | 'default'
    openRate: 0 | 10 | 50 | 100
    price?: number
}

interface TarotPrizeResponse {
    success: boolean
    data?: TarotPrize[]
    error?: string
}

interface TarotRoundStateResponse {
    success: boolean
    weekStart?: string
    round?: {
        roundId: string
        createdAt?: string
        openedCardIndices: number[]
        openedCardResults?: Array<{
            cardIndex: number
            prizeId: string | null
            prizeName: string | null
            prizeImageUrl: string | null
            prizeType: 'special' | 'secondary' | 'default' | null
            prizeOpenRate: 0 | 10 | 50 | 100 | null
            prizePrice: number | null
            openedAt?: string
        }>
    } | null
    error?: string
}

interface TarotCardsProps {
    onCardOpened: (cardNumber: number, prize?: TarotPrize | null, openedAt?: string, hasPrizeResult?: boolean) => void
    onRoundReset: () => void
    accountUid: string | null
    isAuthenticated: boolean
    authLoading: boolean
    onRequireLogin: () => void
    getAuthToken: () => Promise<string>
    onBalanceChanged: (balance: number) => void
}

const shuffleItems = <T,>(items: T[]) => {
    const shuffled = [...items]

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
            ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
    }

    return shuffled
}

type ShufflePhase = 'ready' | 'preparing' | 'gathering' | 'mixing' | 'dealing' | 'shuffled'

export default function TarotCards({
    onCardOpened,
    onRoundReset,
    accountUid,
    isAuthenticated,
    authLoading,
    onRequireLogin,
    getAuthToken,
    onBalanceChanged,
}: TarotCardsProps) {
    const [openedCards, setOpenedCards] = useState<number[]>([])
    const [revealedPrizes, setRevealedPrizes] = useState<Record<number, TarotPrize>>({})
    const [shufflePhase, setShufflePhase] = useState<ShufflePhase>('ready')
    const [roundStateLoading, setRoundStateLoading] = useState(true)
    const [roundStateError, setRoundStateError] = useState(false)
    const [prizesLoading, setPrizesLoading] = useState(true)
    const [prizesError, setPrizesError] = useState<string | null>(null)
    const [openingCard, setOpeningCard] = useState<number | null>(null)
    const [openError, setOpenError] = useState<string | null>(null)
    const [openNotice, setOpenNotice] = useState<string | null>(null)
    const [showShuffleNotice, setShowShuffleNotice] = useState(false)
    const [showTopUpForm, setShowTopUpForm] = useState(false)
    const [prizes, setPrizes] = useState<TarotPrize[]>([])
    const flipSound = useRef<HTMLAudioElement | null>(null)
    const shuffleSound = useRef<HTMLAudioElement | null>(null)
    const openedCardsRef = useRef(new Set<number>())
    const openingCardRef = useRef(false)
    const roundIdRef = useRef<string | null>(null)
    const shuffleStartedRef = useRef(false)
    const shuffleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const shuffleNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const openNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const roundResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const stateLoadedRef = useRef(false)
    const loadedAccountUidRef = useRef<string | null>(null)
    const cardRefs = useRef<Array<HTMLButtonElement | null>>([])
    const gridRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => () => {
        if (shuffleTimerRef.current) clearTimeout(shuffleTimerRef.current)
        if (shuffleNoticeTimerRef.current) clearTimeout(shuffleNoticeTimerRef.current)
        if (openNoticeTimerRef.current) clearTimeout(openNoticeTimerRef.current)
        if (roundResetTimerRef.current) clearTimeout(roundResetTimerRef.current)
        if (shuffleSound.current) {
            shuffleSound.current.pause()
            shuffleSound.current.currentTime = 0
        }
    }, [])

    useEffect(() => {
        let cancelled = false

        const loadPrizes = async () => {
            try {
                const response = await fetch('/api/tarot-prizes', { cache: 'no-store' })
                const result: TarotPrizeResponse = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.error || 'Không thể tải danh sách giải thưởng')
                }
                if (!cancelled) {
                    setPrizes(result.data || [])
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Không thể tải giải thưởng để lật Tarot:', error)
                    setPrizesError(error instanceof Error ? error.message : 'Không thể tải danh sách giải thưởng')
                }
            } finally {
                if (!cancelled) setPrizesLoading(false)
            }
        }

        void loadPrizes()
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        if (loadedAccountUidRef.current === accountUid) return

        loadedAccountUidRef.current = accountUid
        stateLoadedRef.current = false
        setRoundStateLoading(Boolean(accountUid))
        setRoundStateError(false)
        roundIdRef.current = null
        shuffleStartedRef.current = false
        openedCardsRef.current = new Set()
        setOpenedCards([])
        setRevealedPrizes({})
        setShufflePhase('ready')
        setOpenError(null)
        setOpenNotice(null)
        onRoundReset()

        if (roundResetTimerRef.current) {
            clearTimeout(roundResetTimerRef.current)
            roundResetTimerRef.current = null
        }
    }, [accountUid, onRoundReset])

    useEffect(() => {
        if (authLoading) return
        if (!isAuthenticated || !accountUid) {
            stateLoadedRef.current = false
            setRoundStateLoading(false)
            return
        }
        if (stateLoadedRef.current) return

        let cancelled = false
        const loadRoundState = async () => {
            try {
                setRoundStateLoading(true)
                setRoundStateError(false)
                const token = await getAuthToken()
                const response = await fetch('/api/tarot/session', {
                    headers: { Authorization: `Bearer ${token}` },
                    cache: 'no-store',
                })
                const result: TarotRoundStateResponse = await response.json()
                if (cancelled) return
                if (!response.ok || !result.success) {
                    throw new Error(result.error || 'Không thể tải trạng thái Tarot')
                }
                stateLoadedRef.current = true
                if (!result.round) return

                roundIdRef.current = result.round.roundId
                shuffleStartedRef.current = true
                setShufflePhase('shuffled')

                if (roundResetTimerRef.current) clearTimeout(roundResetTimerRef.current)
                const weekStart = result.weekStart ? new Date(result.weekStart).getTime() : Date.now()
                const resetIn = Math.max(0, weekStart + (7 * 24 * 60 * 60 * 1000) - Date.now())
                roundResetTimerRef.current = setTimeout(() => {
                    roundResetTimerRef.current = null
                    roundIdRef.current = null
                    shuffleStartedRef.current = false
                    openedCardsRef.current = new Set()
                    setOpenedCards([])
                    setRevealedPrizes({})
                    setShufflePhase('ready')
                    onRoundReset()
                }, resetIn)

                const cardIndices = Array.isArray(result.round.openedCardIndices)
                    ? result.round.openedCardIndices
                    : []
                openedCardsRef.current = new Set(cardIndices)
                setOpenedCards(cardIndices)

                const revealed: Record<number, TarotPrize> = {}
                const openedCardResults = Array.isArray(result.round.openedCardResults)
                    ? result.round.openedCardResults
                    : []
                const resultsByCardIndex = new Map(openedCardResults.map((entry) => [entry.cardIndex, entry]))
                for (const cardIndex of cardIndices) {
                    const entry = resultsByCardIndex.get(cardIndex)
                    const prize = entry?.prizeId && entry.prizeName
                        ? {
                            id: entry.prizeId,
                            name: entry.prizeName,
                            imageUrl: entry.prizeImageUrl || '',
                            type: entry.prizeType || 'default',
                            openRate: entry.prizeOpenRate || 0,
                            price: entry.prizePrice || 0,
                        } as TarotPrize
                        : undefined
                    if (prize) {
                        revealed[cardIndex] = prize
                    }
                    const openedAtValue = entry?.openedAt || result.round.createdAt
                    const openedAt = openedAtValue
                        ? new Intl.DateTimeFormat('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                        }).format(new Date(openedAtValue))
                        : '—'
                    onCardOpened(cardIndex + 1, entry ? prize || null : undefined, openedAt, Boolean(entry))
                }
                setRevealedPrizes(revealed)
            } catch (error) {
                stateLoadedRef.current = false
                console.error('Không thể tải trạng thái lượt chơi Tarot:', error)
                setRoundStateError(true)
                setOpenError('Không thể tải lượt chơi hiện tại. Vui lòng tải lại trang.')
            } finally {
                if (!cancelled) setRoundStateLoading(false)
            }
        }

        void loadRoundState()
        return () => {
            cancelled = true
        }
    }, [authLoading, isAuthenticated, accountUid, getAuthToken, onCardOpened, onRoundReset])

    const stopShuffleSound = () => {
        if (!shuffleSound.current) return
        shuffleSound.current.pause()
        shuffleSound.current.currentTime = 0
    }

    const showOpenNotice = (message: string) => {
        setOpenNotice(message)
        if (openNoticeTimerRef.current) clearTimeout(openNoticeTimerRef.current)
        openNoticeTimerRef.current = setTimeout(() => {
            setOpenNotice(null)
            openNoticeTimerRef.current = null
        }, 3000)
    }

    const beginShuffle = async () => {
        if (shuffleStartedRef.current || shufflePhase !== 'ready' || prizesLoading || prizesError) return
        if (authLoading) return
        if (!isAuthenticated) {
            onRequireLogin()
            return
        }

        const gridBounds = gridRef.current?.getBoundingClientRect()
        if (!gridBounds) return

        shuffleStartedRef.current = true
        setShufflePhase('preparing')
        setRoundStateError(false)
        setOpenError(null)
        setShowShuffleNotice(false)
        if (shuffleNoticeTimerRef.current) {
            clearTimeout(shuffleNoticeTimerRef.current)
            shuffleNoticeTimerRef.current = null
        }
        if (!shuffleSound.current) {
            shuffleSound.current = new Audio('/sounds/tronbai.mp3')
            shuffleSound.current.loop = true
        }
        shuffleSound.current.currentTime = 0
        void shuffleSound.current.play().catch((error: unknown) => {
            console.error('Không thể phát âm thanh xào bài:', error)
        })
        try {
            const token = await getAuthToken()
            const response = await fetch('/api/tarot/session', {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            })
            const result: {
                success: boolean
                roundId?: string
                weekStart?: string
                alreadyShuffled?: boolean
                round?: TarotRoundStateResponse['round']
                error?: string
            } = await response.json()
            if (!response.ok || !result.success || !result.roundId) {
                throw new Error(result.error || 'Không thể bắt đầu lượt chơi Tarot')
            }
            roundIdRef.current = result.roundId
            if (roundResetTimerRef.current) clearTimeout(roundResetTimerRef.current)
            const weekStart = result.weekStart ? new Date(result.weekStart).getTime() : Date.now()
            const resetIn = Math.max(0, weekStart + (7 * 24 * 60 * 60 * 1000) - Date.now())
            roundResetTimerRef.current = setTimeout(() => {
                roundResetTimerRef.current = null
                roundIdRef.current = null
                shuffleStartedRef.current = false
                openedCardsRef.current = new Set()
                setOpenedCards([])
                setRevealedPrizes({})
                setShufflePhase('ready')
                onRoundReset()
            }, resetIn)
            if (result.alreadyShuffled && result.round) {
                const cardIndices = Array.isArray(result.round.openedCardIndices)
                    ? result.round.openedCardIndices
                    : []
                openedCardsRef.current = new Set(cardIndices)
                setOpenedCards(cardIndices)

                const revealed: Record<number, TarotPrize> = {}
                const openedCardResults = Array.isArray(result.round.openedCardResults)
                    ? result.round.openedCardResults
                    : []
                const resultsByCardIndex = new Map(openedCardResults.map((entry) => [entry.cardIndex, entry]))
                for (const cardIndex of cardIndices) {
                    const entry = resultsByCardIndex.get(cardIndex)
                    const prize = entry?.prizeId && entry.prizeName
                        ? {
                            id: entry.prizeId,
                            name: entry.prizeName,
                            imageUrl: entry.prizeImageUrl || '',
                            type: entry.prizeType || 'default',
                            openRate: entry.prizeOpenRate || 0,
                            price: entry.prizePrice || 0,
                        } as TarotPrize
                        : undefined
                    if (prize) revealed[cardIndex] = prize
                    const openedAtValue = entry?.openedAt || result.round.createdAt
                    const openedAt = openedAtValue
                        ? new Intl.DateTimeFormat('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                        }).format(new Date(openedAtValue))
                        : '—'
                    onCardOpened(cardIndex + 1, entry ? prize || null : undefined, openedAt, Boolean(entry))
                }
                setRevealedPrizes(revealed)
                setShufflePhase('shuffled')
                stopShuffleSound()
                showOpenNotice('Bạn đã xào bài trong tuần này. Lá bài sẽ reset vào thứ Hai 00:00.')
                return
            }
        } catch (error) {
            stopShuffleSound()
            shuffleStartedRef.current = false
            setShufflePhase('ready')
            setOpenError(error instanceof Error ? error.message : 'Không thể bắt đầu lượt chơi Tarot')
            return
        }

        const centerX = gridBounds.left + gridBounds.width / 2
        const centerY = gridBounds.top + gridBounds.height / 2
        cardRefs.current.forEach((card, index) => {
            if (!card) return
            const bounds = card.getBoundingClientRect()
            card.style.setProperty('--stack-x', `${centerX - (bounds.left + bounds.width / 2)}px`)
            card.style.setProperty('--stack-y', `${centerY - (bounds.top + bounds.height / 2)}px`)
            card.style.setProperty('--stack-rotation', `${((index * 17) % 70) - 35}deg`)
            card.style.animationDelay = `${(index % 7) * 18}ms`
            card.style.zIndex = String(index + 1)
        })

        setShufflePhase('gathering')
        shuffleTimerRef.current = setTimeout(() => {
            setShufflePhase('mixing')
            shuffleTimerRef.current = setTimeout(() => {
                setShufflePhase('dealing')
                shuffleTimerRef.current = setTimeout(() => {
                    setShufflePhase('shuffled')
                    stopShuffleSound()
                    shuffleTimerRef.current = null
                    setShowShuffleNotice(true)
                    shuffleNoticeTimerRef.current = setTimeout(() => {
                        setShowShuffleNotice(false)
                        shuffleNoticeTimerRef.current = null
                    }, 2500)
                }, 750)
            }, 5000)
        }, 750)
    }

    const openCard = async (index: number) => {
        if (shufflePhase === 'ready') {
            beginShuffle()
            return
        }
        if (
            shufflePhase !== 'shuffled'
            || openedCardsRef.current.has(index)
            || openingCardRef.current
        ) return
        if (authLoading) return
        if (!isAuthenticated) {
            onRequireLogin()
            return
        }

        openingCardRef.current = true
        setOpeningCard(index)
        setOpenError(null)
        setOpenNotice(null)
        setShowShuffleNotice(false)
        if (shuffleNoticeTimerRef.current) {
            clearTimeout(shuffleNoticeTimerRef.current)
            shuffleNoticeTimerRef.current = null
        }
        try {
            const token = await getAuthToken()
            const roundId = roundIdRef.current
            if (!roundId) throw new Error('Không tìm thấy lượt chơi Tarot hiện tại')
            const response = await fetch('/api/tarot/open', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ roundId, cardIndex: index }),
            })
            const result: {
                success: boolean
                balance?: number
                insufficientBalance?: boolean
                prize?: TarotPrize | null
                openedAt?: string
                error?: string
            } = await response.json()

            if (response.status === 402 && result.insufficientBalance) {
                if (typeof result.balance === 'number') onBalanceChanged(result.balance)
                setShowTopUpForm(true)
                return
            }
            if (!response.ok || !result.success || typeof result.balance !== 'number') {
                throw new Error(result.error || 'Không thể mở lá bài. Vui lòng thử lại.')
            }
            onBalanceChanged(result.balance)
            openedCardsRef.current.add(index)
            setOpenedCards((cards) => [...cards, index])
            const prize = result.prize
            if (prize) {
                setRevealedPrizes((current) => ({ ...current, [index]: prize }))
                // showOpenNotice(
                //     `Chúc mừng! Bạn đã nhận được: ${prize.name}.`
                // )
            } else {
                showOpenNotice('Lá bài này chưa có phần thưởng. Phí mở bài là 50.000 ₫.')
            }
            const openedAt = result.openedAt
                ? new Intl.DateTimeFormat('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                }).format(new Date(result.openedAt))
                : undefined
            onCardOpened(index + 1, prize, openedAt, true)

            if (!flipSound.current) {
                flipSound.current = new Audio('/sounds/lapbai.mp3')
            }
            flipSound.current.currentTime = 0
            void flipSound.current.play().catch((error: unknown) => {
                console.error('Không thể phát âm thanh lật bài:', error)
            })
        } catch (error) {
            setOpenError(error instanceof Error ? error.message : 'Không thể mở lá bài. Vui lòng thử lại.')
        } finally {
            openingCardRef.current = false
            setOpeningCard(null)
        }
    }

    const previewPrizes = [
        ...prizes.filter((prize) => prize.type === 'special'),
        ...shuffleItems(prizes.filter((prize) => prize.type === 'secondary')),
    ].slice(0, 5)

    return (
        <div className="w-full rounded-[2rem] border-2 border-orange-300/80 bg-gradient-to-br from-orange-300 via-orange-100 to-amber-200 p-1.5 shadow-[0_0_60px_rgba(251,146,60,0.16)] sm:p-2">
            {showShuffleNotice && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-slate-950/90 px-5 py-2.5 text-sm font-bold text-amber-100 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-sm sm:text-base"
                >
                    Xào bài xong — mời bạn lật bài!
                </div>
            )}
            <div className="rounded-[1.65rem] border border-orange-200 bg-gradient-to-b from-white to-orange-50 p-3 sm:p-5">
                {prizesError && (
                    <p role="alert" className="mb-4 text-center text-sm font-medium text-red-700">
                        Không thể tải giải thưởng. Vui lòng tải lại trang để thử lại.
                    </p>
                )}
                {openError && (
                    <p
                        role="alert"
                        className="fixed left-1/2 top-20 z-[60] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full border border-red-300 bg-red-950 px-4 py-2 text-center text-sm font-semibold text-red-100 shadow-lg"
                    >
                        {openError}
                    </p>
                )}
                {openNotice && (
                    <p
                        role="status"
                        className="fixed left-1/2 top-32 z-[60] max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full border border-emerald-300/70 bg-slate-950/95 px-4 py-2 text-center text-sm font-semibold text-emerald-100 shadow-lg backdrop-blur-sm"
                    >
                        {openNotice}
                    </p>
                )}

                <p aria-live="polite" className="mb-4 text-center text-xs font-medium text-slate-600 sm:text-sm">
                    {roundStateLoading
                        ? 'Đang tải trạng thái ván Tarot...'
                        : roundStateError
                            ? 'Không thể tải ván Tarot. Vui lòng tải lại trang để thử lại.'
                            : shufflePhase === 'ready'
                                ? 'Trước khi mở các lá bài hãy tiến hành xào bài. Chọn vào 1 lá bài bất kỳ để bắt đầu xào hoặc nhấn "Xào bài".'
                                : shufflePhase === 'preparing'
                                    ? 'Đang chuẩn bị lượt chơi...'
                                    : shufflePhase === 'gathering' || shufflePhase === 'mixing' || shufflePhase === 'dealing'
                                        ? 'Đang xào và chia lại bài...'
                                        : 'Bài đã được xào. Hãy chọn một lá để khám phá phần quà!'}
                </p>
                <div ref={gridRef} className="relative grid grid-cols-5 gap-2 sm:gap-4 lg:gap-5">
                    {Array.from({ length: 20 }, (_, index) => {
                        const isOpened = openedCards.includes(index)
                        const previewPrize = shufflePhase === 'ready' && !roundStateLoading ? previewPrizes[index] : undefined
                        const prize = revealedPrizes[index] || previewPrize
                        const isSpecialPrize = prize?.type === 'special'
                        const isSecondaryPrize = prize?.type === 'secondary'
                        const isInShuffle = ['preparing', 'gathering', 'mixing', 'dealing'].includes(shufflePhase)
                        const showPrize = (shufflePhase === 'ready' && !roundStateLoading) || shufflePhase === 'shuffled'
                        const animationClass = shufflePhase === 'gathering'
                            ? 'tarot-card-gather'
                            : shufflePhase === 'mixing'
                                ? 'tarot-card-mix'
                                : shufflePhase === 'dealing'
                                    ? 'tarot-card-deal'
                                    : ''

                        return (
                            <button
                                key={index}
                                ref={(element) => {
                                    cardRefs.current[index] = element
                                }}
                                type="button"
                                onClick={() => openCard(index)}
                                disabled={isOpened || authLoading || roundStateLoading || roundStateError || prizesLoading || Boolean(prizesError) || isInShuffle}
                                aria-label={`${openingCard === index ? 'Đang mở ' : ''}Lá bài ${index + 1}${showPrize && prize ? ` hiển thị ${prize.name}` : isOpened ? ' đã mở, không trúng quà' : shufflePhase === 'ready' ? ', nhấn để xào bài' : ', nhấn để mở, tốn 50.000 đồng'}`}
                                aria-pressed={isOpened}
                                className={`group relative overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow,filter] duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-default disabled:hover:translate-y-0 sm:rounded-xl ${animationClass} ${isSpecialPrize
                                    ? 'z-10 border-amber-300 ring-2 ring-amber-300/90 ring-offset-1 ring-offset-orange-50 shadow-[0_0_16px_4px_rgba(251,191,36,0.7),0_0_42px_10px_rgba(249,115,22,0.5)] focus-visible:ring-amber-400'
                                    : isSecondaryPrize
                                        ? 'border-fuchsia-300 shadow-[0_0_12px_2px_rgba(217,70,239,0.45),0_0_30px_rgba(168,85,247,0.3)] focus-visible:ring-fuchsia-400'
                                        : 'border-orange-200/80 shadow-md shadow-orange-900/10 hover:border-orange-400 hover:shadow-lg hover:shadow-orange-900/20 focus-visible:ring-orange-500'
                                    }`}
                            >
                                <span
                                    className="relative flex aspect-[2/3] w-full flex-col items-center justify-center overflow-hidden bg-white"
                                    style={!isOpened && shufflePhase !== 'ready'
                                        ? { backgroundImage: "url('/sau.png')", backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }
                                        : undefined}
                                >
                                    <Image
                                        key={`${index}-${isOpened ? 'opened' : 'closed'}-${shufflePhase}`}
                                        src={isOpened || (shufflePhase === 'ready' && previewPrize) ? '/truoc.png' : '/sau.png'}
                                        alt={`Lá bài ${index + 1}${showPrize && prize ? ` hiển thị ${prize.name}` : ''}`}
                                        fill
                                        loading="eager"
                                        sizes="(max-width: 640px) 18vw, (max-width: 1024px) 17vw, 220px"
                                        className={`object-contain ${isOpened && !prize ? 'opacity-80' : ''}`}
                                    />
                                    {showPrize && prize && (
                                        <span
                                            aria-hidden="true"
                                            className={`pointer-events-none absolute inset-0 z-[1] ${isSpecialPrize
                                                ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,215,90,0.62),rgba(249,115,22,0.32)_48%,transparent_78%)]'
                                                : isSecondaryPrize
                                                    ? 'bg-[radial-gradient(ellipse_at_center,rgba(217,70,239,0.4),rgba(129,140,248,0.22)_50%,transparent_78%)]'
                                                    : ''
                                                }`}
                                        />
                                    )}
                                    {showPrize && prize && (
                                        <>
                                            {isSpecialPrize && (
                                                <span className="absolute left-1/2 top-[7%] z-10 inline-flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-full border border-amber-200/90 bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-300 px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wide text-amber-950 shadow-[0_0_12px_rgba(251,191,36,0.8)] sm:gap-1 sm:px-2 sm:text-[9px]">
                                                    <Sparkles size={9} aria-hidden="true" />
                                                    Đặc biệt
                                                </span>
                                            )}
                                            <span className={`absolute left-[14%] right-[14%] top-[24%] bottom-[33%] z-[2] ${isSpecialPrize
                                                ? '[filter:drop-shadow(0_0_8px_rgba(251,191,36,0.9))]'
                                                : isSecondaryPrize
                                                    ? '[filter:drop-shadow(0_0_6px_rgba(217,70,239,0.65))]'
                                                    : ''
                                                }`}>
                                                <Image
                                                    src={prize.imageUrl}
                                                    alt=""
                                                    fill
                                                    unoptimized
                                                    sizes="(max-width: 640px) 14vw, 150px"
                                                    className="object-contain p-0.5"
                                                />
                                            </span>
                                            <span
                                                title={prize.name}
                                                className={`absolute left-[12%] right-[12%] bottom-[14%] z-10 line-clamp-2 rounded px-0.5 py-0.5 text-[8px] font-extrabold leading-tight sm:px-1 sm:py-1 sm:text-[11px] ${isSpecialPrize
                                                    ? 'bg-amber-50/95 text-amber-950 ring-1 ring-amber-300'
                                                    : isSecondaryPrize
                                                        ? 'bg-fuchsia-50/95 text-fuchsia-950 ring-1 ring-fuchsia-300'
                                                        : 'bg-white/95 text-slate-950'
                                                    }`}
                                            >
                                                {prize.name}
                                            </span>
                                        </>
                                    )}
                                </span>
                            </button>
                        )
                    })}
                    {shufflePhase === 'mixing' && (
                        <div
                            role="status"
                            aria-label="Đang xào bài"
                            className="pointer-events-none absolute left-1/2 top-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                        >
                            <Image
                                src="/xoabai.gif"
                                alt="Đang xào bài"
                                width={440}
                                height={320}
                                unoptimized
                                className="h-44 w-64 object-contain drop-shadow-[0_0_28px_rgba(251,191,36,0.55)] sm:h-64 sm:w-96"
                            />
                            <span className="mt-1 flex items-center gap-1 rounded-full bg-slate-950/65 px-3 py-1 text-xs font-bold text-amber-100 shadow-lg backdrop-blur-sm sm:text-sm">
                                <Shuffle size={13} aria-hidden="true" />
                                Đang xào bài...
                            </span>
                        </div>
                    )}
                    {shufflePhase === 'ready' && !roundStateLoading && !roundStateError && (
                        <button
                            type="button"
                            onClick={beginShuffle}
                            disabled={authLoading || prizesLoading || Boolean(prizesError)}
                            className="group absolute left-1/2 top-1/2 z-20 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 whitespace-nowrap rounded-full border-2 border-amber-100 bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 px-10 py-5 text-xl font-black uppercase tracking-wide text-amber-950 shadow-[0_0_0_4px_rgba(251,191,36,0.35),0_8px_32px_rgba(251,191,36,0.8)] ring-1 ring-amber-700/40 transition duration-200 hover:scale-110 hover:shadow-[0_0_0_6px_rgba(251,191,36,0.45),0_12px_44px_rgba(251,191,36,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 sm:px-12 sm:py-6 sm:text-2xl"
                        >
                            <Shuffle
                                size={28}
                                aria-hidden="true"
                                className="transition-transform duration-500 group-hover:rotate-180"
                            />
                            <span className="drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">Xào bài</span>
                        </button>
                    )}
                </div>
            </div>
            {showTopUpForm && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setShowTopUpForm(false)
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tarot-topup-title"
                        className="relative w-full max-w-md rounded-3xl border border-amber-300/30 bg-slate-900 p-6 text-left text-white shadow-2xl shadow-black/50 sm:p-8"
                    >
                        <button
                            type="button"
                            onClick={() => setShowTopUpForm(false)}
                            aria-label="Đóng form nạp tiền"
                            className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-300">
                            <CircleAlert size={25} aria-hidden="true" />
                        </span>
                        <h2 id="tarot-topup-title" className="text-xl font-black sm:text-2xl">
                            Số dư chưa đủ
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-slate-300">
                            Mỗi lá bài cần <strong className="text-amber-200">50.000₫</strong>. Vui lòng nạp thêm tiền để tiếp tục. Lá bài này chưa bị mở và chưa bị trừ phí.
                        </p>
                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                            <Link
                                href="/topup"
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
                            >
                                <Wallet size={17} aria-hidden="true" />
                                Nạp thêm
                            </Link>
                            <button
                                type="button"
                                onClick={() => setShowTopUpForm(false)}
                                className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                            >
                                Để sau
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    )
}
