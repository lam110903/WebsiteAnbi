'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'

interface LoadingProps {
    onComplete: () => void
}

export default function Loading({ onComplete }: LoadingProps) {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const [autoplayBlocked, setAutoplayBlocked] = useState(false)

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
        }, 7000)

        return () => {
            window.clearTimeout(timer)
            audio.pause()
            audio.currentTime = 0
        }
    }, [attemptPlay, onComplete])

    return (
        <main
            onPointerDown={attemptPlay}
            className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-5 text-white"
        >
            <audio
                ref={audioRef}
                src="/sounds/huyen-bi-hao-hung.mp3"
                autoPlay
                loop
                preload="auto"
                aria-hidden="true"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-[url('/tarot5.png')] bg-cover bg-center opacity-30" />
            <div aria-hidden="true" className="absolute inset-0 bg-slate-950/70" />
            <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/10 blur-[100px]" />

            <section role="status" aria-live="polite" className="relative z-10 flex max-w-md flex-col items-center text-center">
                <div className="relative mb-7 flex h-24 w-24 items-center justify-center rounded-full border border-amber-200/30 bg-slate-950/60 shadow-[0_0_50px_rgba(251,191,36,0.2)]">
                    <span className="absolute inset-0 animate-spin rounded-full border-2 border-amber-300/70 border-t-transparent" />
                    <Sparkles size={34} className="text-amber-200" aria-hidden="true" />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-300">Tarot Anbi</p>
                <h1 className="mt-3 text-2xl font-black sm:text-3xl">Đang chuẩn bị điều kỳ diệu</h1>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                    Hãy thư giãn một chút, hành trình khám phá phần quà sắp bắt đầu...
                </p>
                <div className="mt-6 flex items-center gap-2" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-200 [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-200 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-200" />
                </div>
            </section>
        </main>
    )
}