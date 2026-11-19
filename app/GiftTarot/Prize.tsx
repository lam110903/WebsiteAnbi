'use client'

import Image from 'next/image'
import { Clock3, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { PointerEvent } from 'react'
import { getVietnamWeekStart } from '@/lib/tarotWeekly'

type TarotPrize = {
    name: string
    type: 'special' | 'secondary'
    position: number
    imageUrl: string
}

type TarotPrizesResponse = {
    success: boolean
    data?: TarotPrize[]
    error?: string
}

export default function Prize() {
    const [prizes, setPrizes] = useState<TarotPrize[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [remainingMs, setRemainingMs] = useState<number | null>(null)

    useEffect(() => {
        const updateCountdown = () => {
            const now = new Date()
            const nextMonday = new Date(getVietnamWeekStart(now).getTime() + 7 * 24 * 60 * 60 * 1000)
            setRemainingMs(Math.max(0, nextMonday.getTime() - now.getTime()))
        }

        updateCountdown()
        const timer = window.setInterval(updateCountdown, 1000)
        return () => window.clearInterval(timer)
    }, [])

    useEffect(() => {
        let cancelled = false

        const loadPrizes = async () => {
            try {
                const response = await fetch('/api/tarot-prizes', { cache: 'no-store' })
                const result: TarotPrizesResponse = await response.json()
                if (!response.ok || !result.success) {
                    throw new Error(result.error || 'Không thể tải giải thưởng')
                }
                if (!cancelled) setPrizes(result.data || [])
            } catch (loadError) {
                if (!cancelled) {
                    console.error('Không thể tải giải thưởng Tarot:', loadError)
                    setError(loadError instanceof Error ? loadError.message : 'Không thể tải giải thưởng')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        void loadPrizes()
        return () => {
            cancelled = true
        }
    }, [])

    const specialPrize = prizes.find((prize) => prize.type === 'special')
    const secondaryPrizes = prizes
        .filter((prize) => prize.type === 'secondary')
        .sort((first, second) => first.position - second.position)

    const handleSpecialPrizePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        const bounds = event.currentTarget.getBoundingClientRect()
        const horizontalPosition = (event.clientX - bounds.left) / bounds.width
        const verticalPosition = (event.clientY - bounds.top) / bounds.height
        const rotateX = (0.5 - verticalPosition) * 18
        const rotateY = (horizontalPosition - 0.5) * 18

        event.currentTarget.style.transform =
            `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`
    }

    const resetSpecialPrizeTilt = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
    }

    return (
        <section
            aria-labelledby="weekly-prizes-title"
            className="relative overflow-hidden bg-transparent px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8"
        >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute left-1/2 top-0 h-80 w-[min(48rem,100vw)] -translate-x-1/2 rounded-full bg-orange-500/10 blur-[120px]" />
            </div>

            <div className="relative mx-auto max-w-6xl">
                <div className="mb-10 text-center">
                    <h2
                        id="weekly-prizes-title"
                        className="flex items-center justify-center gap-3 text-3xl font-black tracking-tight sm:text-4xl"
                    >
                        <Trophy className="h-7 w-7 text-amber-300 sm:h-8 sm:w-8" aria-hidden="true" />
                        Giải thưởng tuần này
                    </h2>
                    <div className="mt-4 flex flex-col items-center gap-2">
                        {remainingMs !== null && (
                            <div
                                role="timer"
                                aria-label={`Còn ${Math.floor(remainingMs / 86400000)} ngày`}
                                className="inline-flex items-center gap-3 rounded-2xl border border-amber-200/20 bg-slate-950/45 px-4 py-2.5 text-amber-100 shadow-lg shadow-orange-950/20 backdrop-blur-sm"
                            >
                                <Clock3 size={17} className="text-amber-300" aria-hidden="true" />
                                <div className="flex items-center gap-2 font-mono text-lg font-bold tabular-nums sm:text-xl">
                                    <span>{String(Math.floor(remainingMs / 86400000)).padStart(2, '0')}<span className="ml-1 text-[10px] font-semibold text-slate-400 sm:text-xs">NGÀY</span></span>
                                    <span className="text-amber-300/50">:</span>
                                    <span>{String(Math.floor((remainingMs / 3600000) % 24)).padStart(2, '0')}<span className="ml-1 text-[10px] font-semibold text-slate-400 sm:text-xs">GIỜ</span></span>
                                    <span className="text-amber-300/50">:</span>
                                    <span>{String(Math.floor((remainingMs / 60000) % 60)).padStart(2, '0')}<span className="ml-1 text-[10px] font-semibold text-slate-400 sm:text-xs">PHÚT</span></span>
                                    <span className="text-amber-300/50">:</span>
                                    <span>{String(Math.floor((remainingMs / 1000) % 60)).padStart(2, '0')}<span className="ml-1 text-[10px] font-semibold text-slate-400 sm:text-xs">GIÂY</span></span>
                                </div>
                            </div>
                        )}
                        <p className="text-xs text-slate-400">Kết thúc lúc 00:00 thứ Hai (giờ Việt Nam)</p>
                    </div>
                </div>

                {loading ? (
                    <p className="py-8 text-center text-sm text-slate-400">Đang tải giải thưởng...</p>
                ) : error ? (
                    <p role="alert" className="py-8 text-center text-sm text-red-200">{error}</p>
                ) : (
                    <>
                        {specialPrize && (
                            <div className="flex justify-center py-2">
                                <article className="w-full max-w-xs text-center [perspective:900px]">
                                    <div
                                        onPointerMove={handleSpecialPrizePointerMove}
                                        onPointerLeave={resetSpecialPrizeTilt}
                                        className="group relative flex aspect-square items-center justify-center p-8 transition-transform duration-200 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
                                        style={{ touchAction: 'pan-y' }}
                                    >
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,146,60,0.2),transparent_65%)] transition-opacity duration-300 group-hover:opacity-80 motion-reduce:transition-none"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="absolute bottom-[9%] left-1/2 z-10 h-8 w-[72%] -translate-x-1/2 rounded-[50%] bg-amber-300/25 blur-xl"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="absolute bottom-[11%] left-1/2 z-10 h-7 w-[68%] -translate-x-1/2 rounded-[50%] border border-amber-100/80 bg-gradient-to-b from-amber-100 via-amber-400 to-orange-700 shadow-[0_8px_24px_rgba(251,146,60,0.45)]"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="absolute bottom-[15%] left-1/2 z-10 h-5 w-[56%] -translate-x-1/2 rounded-[50%] border border-yellow-100/90 bg-gradient-to-b from-yellow-50 via-amber-200 to-amber-500 shadow-[0_0_18px_rgba(251,191,36,0.4)]"
                                        />
                                        <div
                                            className="relative z-20 h-4/5 w-4/5"
                                            style={{ transform: 'translateY(-1.25rem) translateZ(32px)' }}
                                        >
                                            <Image
                                                src={specialPrize.imageUrl}
                                                alt={specialPrize.name}
                                                width={1280}
                                                height={1280}
                                                priority
                                                unoptimized
                                                sizes="(max-width: 768px) 55vw, 260px"
                                                className="animate-float h-full w-full object-contain drop-shadow-[0_12px_30px_rgba(251,146,60,0.45)] motion-reduce:animate-none"
                                            />
                                        </div>
                                    </div>
                                    <h3 className="-mt-2 text-xl font-bold text-white sm:text-2xl">
                                        {specialPrize.name}
                                    </h3>
                                </article>
                            </div>
                        )}

                        {secondaryPrizes.length > 0 && (
                            <div className="mt-10">
                                <div className="mb-4 flex items-center justify-between gap-4">
                                    <h3 className="text-lg font-bold text-white sm:text-xl">Và các phần quà khác</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
                                    {secondaryPrizes.map((prize) => (
                                        <article
                                            key={`${prize.position}-${prize.name}`}
                                            className="group transition duration-300 hover:-translate-y-1"
                                        >
                                            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-br from-white/[0.06] to-orange-300/[0.04] p-5 sm:p-6">
                                                <Image
                                                    src={prize.imageUrl}
                                                    alt={prize.name}
                                                    width={480}
                                                    height={360}
                                                    unoptimized
                                                    sizes="(max-width: 640px) 40vw, (max-width: 1024px) 28vw, 180px"
                                                    className="h-2/5 w-2/5 object-contain transition duration-300 group-hover:scale-105"
                                                />
                                            </div>
                                            <h4 className="mt-3 truncate text-center text-sm font-semibold text-slate-200">
                                                {prize.name}
                                            </h4>
                                        </article>
                                    ))}
                                </div>
                            </div>
                        )}

                        {!specialPrize && secondaryPrizes.length === 0 && (
                            <p className="py-8 text-center text-sm text-slate-400">
                                Chưa có giải thưởng nào được cấu hình.
                            </p>
                        )}
                    </>
                )}
            </div>
        </section>
    )
}