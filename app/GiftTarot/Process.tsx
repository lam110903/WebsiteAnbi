'use client'

import { Check, Sparkles } from 'lucide-react'

const TOTAL_CARDS = 20

interface ProcessProps {
    openedCount: number
}

export default function Process({ openedCount }: ProcessProps) {
    const progress = Math.min(Math.round((openedCount / TOTAL_CARDS) * 100), 100)
    const isComplete = progress === 100

    return (
        <section
            aria-label="Tiến trình mở quà"
            className="w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-left shadow-xl shadow-black/20 backdrop-blur-md sm:p-5"
        >
            <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {isComplete ? (
                        <Check size={18} className="text-emerald-300" aria-hidden="true" />
                    ) : (
                        <Sparkles size={18} className="text-amber-300" aria-hidden="true" />
                    )}
                    <span>{isComplete ? 'Đã mở khóa toàn bộ giải thưởng!' : 'Tiến trình mở quà'}</span>
                </div>
                <span className="shrink-0 text-sm font-bold tabular-nums text-amber-200">
                    {progress}%
                </span>
            </div>

            <div
                role="progressbar"
                aria-label="Tiến độ mở các lá bài"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-3 overflow-hidden rounded-full bg-white/10"
            >
                <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-200 transition-[width] duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>{openedCount} / {TOTAL_CARDS} lượt đã mở</span>
                <span>{TOTAL_CARDS - openedCount === 0 ? 'Hoàn tất' : `Còn ${TOTAL_CARDS - openedCount} lượt`}</span>
            </div>

            <div className="mt-3 space-y-1 text-xs leading-5 text-slate-400 sm:text-sm">
                <p>- Tích lũy càng nhiều lượt, cơ hội trúng quà đặc biệt càng cao.</p>
                <p>- Tiến trình mở quà thấp vẫn có khả năng trúng quà đặc biệt và các giải thưởng khác.</p>
                <p>- Mở đủ 20 lượt (100%) để chắc chắn nhận trọn bộ giải thưởng.</p>
            </div>
        </section>
    )
}