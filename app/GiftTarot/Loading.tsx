'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'

interface LoadingProps {
    onComplete: () => void
}

const DURATION_MS = 7000

const MESSAGES = [
    'Đang xáo bộ bài...',
    'Lắng nghe năng lượng của bạn...',
    'Lá bài dành cho bạn sắp hé lộ...',
]

// Vị trí cố định để tránh lệch hydration giữa server và client
const STARS: Array<[number, number, number, number, number]> = [
    [8, 12, 2, 0, 3.2], [18, 68, 1.5, 1.1, 4], [27, 28, 2.5, 0.4, 3.6],
    [36, 84, 1.5, 2.1, 4.4], [44, 8, 2, 0.8, 3], [52, 90, 1.5, 1.6, 3.8],
    [61, 20, 2.5, 0.2, 4.2], [70, 74, 2, 1.9, 3.4], [78, 10, 1.5, 0.6, 4.6],
    [86, 46, 2.5, 1.3, 3.1], [92, 82, 2, 2.4, 3.9], [95, 22, 1.5, 0.9, 4.1],
    [4, 48, 2, 1.7, 3.5], [13, 90, 2.5, 0.3, 4.3], [33, 52, 1.5, 2.6, 3.3],
    [58, 56, 2, 1.0, 4.5], [74, 36, 1.5, 2.2, 3.7], [88, 64, 2, 0.5, 4],
]

function CardBack() {
    return (
        <div className="relative h-full w-full overflow-hidden rounded-2xl border border-amber-300/60 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
            <div className="absolute inset-2 rounded-xl border border-amber-200/30" />
            <svg viewBox="0 0 100 150" className="absolute inset-0 h-full w-full text-amber-200" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.85" transform="translate(50 75)">
                    <circle r="26" />
                    <circle r="19" opacity="0.6" />
                    <path d="M0 -34 L6 -6 L34 0 L6 6 L0 34 L-6 6 L-34 0 L-6 -6 Z" strokeLinejoin="round" />
                    <path d="M-24 -24 L24 24 M24 -24 L-24 24" opacity="0.35" />
                </g>
                <circle cx="50" cy="75" r="3" fill="currentColor" />
                <g fill="currentColor" opacity="0.7">
                    <circle cx="16" cy="18" r="1.4" />
                    <circle cx="84" cy="18" r="1.4" />
                    <circle cx="16" cy="132" r="1.4" />
                    <circle cx="84" cy="132" r="1.4" />
                </g>
            </svg>
            <span className="tl-shimmer pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>
    )
}

export default function Loading({ onComplete }: LoadingProps) {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const [autoplayBlocked, setAutoplayBlocked] = useState(false)
    const [messageIndex, setMessageIndex] = useState(0)

    const attemptPlay = useCallback(() => {
        const audio = audioRef.current
        if (!audio || !audio.paused) return

        void audio.play().then(() => {
            setAutoplayBlocked(false)
        }).catch((error: unknown) => {
            if (error instanceof DOMException) {
                if (error.name === 'NotAllowedError') {
                    setAutoplayBlocked(true)
                    return
                }

                if (error.name === 'AbortError') return
            }

            console.error('Không thể phát nhạc màn hình chờ Tarot:', error)
        })
    }, [])

    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return

        audio.volume = 0.7
        attemptPlay()

        const timer = window.setTimeout(() => {
            audio.pause()
            audio.currentTime = 0
            onComplete()
        }, DURATION_MS)

        return () => {
            window.clearTimeout(timer)
            audio.pause()
            audio.currentTime = 0
        }
    }, [attemptPlay, onComplete])

    useEffect(() => {
        const interval = window.setInterval(() => {
            setMessageIndex((index) => Math.min(index + 1, MESSAGES.length - 1))
        }, 2300)
        return () => window.clearInterval(interval)
    }, [])

    return (
        <main
            onPointerDown={attemptPlay}
            className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-5 text-white"
        >
            <style>{`
                @keyframes tl-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
                @keyframes tl-spin { to { transform: rotate(360deg) } }
                @keyframes tl-spin-rev { to { transform: rotate(-360deg) } }
                @keyframes tl-twinkle { 0%,100% { opacity: .15; transform: scale(.8) } 50% { opacity: 1; transform: scale(1.2) } }
                @keyframes tl-shimmer { 0% { transform: translateX(0) skewX(-12deg) } 60%,100% { transform: translateX(520%) skewX(-12deg) } }
                @keyframes tl-msg { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
                @keyframes tl-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }
                @keyframes tl-glow { 0%,100% { opacity: .55; transform: translate(-50%,-50%) scale(1) } 50% { opacity: .9; transform: translate(-50%,-50%) scale(1.15) } }
                .tl-float { animation: tl-float 4.2s ease-in-out infinite }
                .tl-spin { animation: tl-spin 40s linear infinite }
                .tl-spin-rev { animation: tl-spin-rev 60s linear infinite }
                .tl-twinkle { animation: tl-twinkle var(--d, 3s) ease-in-out var(--delay, 0s) infinite }
                .tl-shimmer { animation: tl-shimmer 3.2s ease-in-out infinite }
                .tl-msg { animation: tl-msg .6s ease-out both }
                .tl-glow { animation: tl-glow 5s ease-in-out infinite }
                .tl-progress { transform-origin: left; animation: tl-progress ${DURATION_MS}ms linear forwards }
                @media (prefers-reduced-motion: reduce) {
                    .tl-float, .tl-spin, .tl-spin-rev, .tl-twinkle, .tl-shimmer, .tl-glow, .tl-msg { animation: none !important }
                }
            `}</style>

            <audio
                ref={audioRef}
                src="/sounds/huyen-bi-hao-hung.mp3"
                autoPlay
                loop
                preload="auto"
                aria-hidden="true"
            />

            {/* Nền */}
            <div aria-hidden="true" className="absolute inset-0 bg-[url('/tarot5.png')] bg-cover bg-center opacity-25" />
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(30,27,75,0.55),rgba(2,6,23,0.95)_70%)]" />
            <div aria-hidden="true" className="tl-glow absolute left-1/2 top-[42%] h-96 w-96 rounded-full bg-amber-400/15 blur-[110px]" />

            {/* Sao lấp lánh */}
            <div aria-hidden="true" className="absolute inset-0">
                {STARS.map(([x, y, size, delay, dur], i) => (
                    <span
                        key={i}
                        className="tl-twinkle absolute rounded-full bg-amber-100"
                        style={{
                            left: `${x}%`,
                            top: `${y}%`,
                            width: size,
                            height: size,
                            ['--delay' as string]: `${delay}s`,
                            ['--d' as string]: `${dur}s`,
                        }}
                    />
                ))}
            </div>

            <section role="status" aria-live="polite" className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
                {/* Vòng thiên văn + bộ bài */}
                <div className="relative mb-10 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
                    <svg viewBox="0 0 200 200" className="tl-spin absolute inset-0 h-full w-full text-amber-200/50" aria-hidden="true">
                        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 5" />
                        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="0.4" />
                        {Array.from({ length: 12 }).map((_, i) => (
                            <circle
                                key={i}
                                cx="100"
                                cy="4"
                                r={i % 3 === 0 ? 2.2 : 1.2}
                                fill="currentColor"
                                transform={`rotate(${i * 30} 100 100)`}
                            />
                        ))}
                    </svg>
                    <svg viewBox="0 0 200 200" className="tl-spin-rev absolute inset-6 h-[calc(100%-3rem)] w-[calc(100%-3rem)] text-amber-300/30" aria-hidden="true">
                        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="10 6" />
                    </svg>

                    <div className="relative h-44 w-28 sm:h-48 sm:w-32">
                        <div className="absolute inset-0" style={{ transform: 'translateX(-44px) rotate(-14deg)' }}>
                            <div className="tl-float h-full w-full" style={{ animationDelay: '-1.4s' }}>
                                <CardBack />
                            </div>
                        </div>
                        <div className="absolute inset-0" style={{ transform: 'translateX(44px) rotate(14deg)' }}>
                            <div className="tl-float h-full w-full" style={{ animationDelay: '-2.8s' }}>
                                <CardBack />
                            </div>
                        </div>
                        <div className="absolute inset-0">
                            <div className="tl-float h-full w-full">
                                <CardBack />
                            </div>
                        </div>
                    </div>
                </div>

                <p className="text-sm font-medium text-amber-300">Tarot Anbi</p>
                <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-amber-50 sm:text-4xl">
                    Đang tải trang...
                </h1>
                <p key={messageIndex} className="tl-msg mt-4 min-h-6 text-sm leading-6 text-slate-300">
                    {MESSAGES[messageIndex]}
                </p>

                {/* Thanh tiến trình */}
                <div
                    aria-hidden="true"
                    className="mt-8 h-1 w-56 overflow-hidden rounded-full bg-white/10"
                >
                    <div className="tl-progress h-full w-full rounded-full bg-gradient-to-r from-amber-500 via-amber-200 to-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
                </div>

                {autoplayBlocked && (
                    <button
                        type="button"
                        onClick={attemptPlay}
                        className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-slate-950/60 px-4 py-2 text-xs text-amber-100 backdrop-blur transition hover:border-amber-200/60 hover:bg-slate-900/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                    >
                        <Volume2 size={14} aria-hidden="true" />
                        Chạm để bật nhạc
                    </button>
                )}
            </section>
        </main>
    )
}