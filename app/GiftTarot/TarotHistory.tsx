import Link from 'next/link'
import { Clock3, Gift, MessageCircle, Sparkles } from 'lucide-react'

export interface TarotHistoryEntry {
    cardNumber: number
    openedAt: string
    prizeName?: string
    prizePrice?: number
    hasPrizeResult?: boolean
}

interface TarotHistoryProps {
    entries: TarotHistoryEntry[]
}

const formatPrice = (price?: number) => (price ? `${price.toLocaleString('vi-VN')} ₫` : null)

export default function TarotHistory({ entries }: TarotHistoryProps) {
    const latestFirst = [...entries].reverse()
    const wonEntries = entries.filter((entry) => entry.hasPrizeResult !== false && entry.prizeName)
    const totalValue = wonEntries.reduce((sum, entry) => sum + (entry.prizePrice || 0), 0)

    return (
        <section
            aria-label="Lịch sử mở Tarot và liên hệ nhận quà"
            className="grid w-full max-w-5xl gap-3 sm:gap-4 lg:grid-cols-[1.2fr_0.8fr]"
        >
            {/* Lịch sử */}
            <div className="min-w-0 rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-left shadow-xl shadow-black/20 backdrop-blur-md sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="flex items-center gap-2">
                        <Clock3 size={18} className="shrink-0 text-amber-300" aria-hidden="true" />
                        <h2 className="text-base font-bold text-white sm:text-lg">
                            Lịch sử mở Tarot của bạn
                        </h2>
                    </div>
                    {entries.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-slate-300">
                                Đã mở {entries.length} lá
                            </span>
                            {wonEntries.length > 0 && (
                                <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-300">
                                    Trúng {wonEntries.length}
                                    {totalValue > 0 && ` · ${totalValue.toLocaleString('vi-VN')} ₫`}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {entries.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
                        <Gift size={26} className="text-slate-500" aria-hidden="true" />
                        <p className="text-sm text-slate-400">
                            Bạn chưa mở lá Tarot nào. Hãy chọn một lá để bắt đầu!
                        </p>
                    </div>
                ) : (
                    <ol className="max-h-72 space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-80 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]">
                        {latestFirst.map((entry) => {
                            const unsaved = entry.hasPrizeResult === false
                            const won = !unsaved && Boolean(entry.prizeName)
                            const price = formatPrice(entry.prizePrice)

                            return (
                                <li
                                    key={`${entry.cardNumber}-${entry.openedAt}`}
                                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 ${won
                                        ? 'border-emerald-400/20 bg-emerald-400/[0.06]'
                                        : 'border-transparent bg-white/[0.04]'
                                        }`}
                                >
                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-black tabular-nums ${won
                                            ? 'bg-emerald-400/15 text-emerald-200'
                                            : 'bg-orange-300/10 text-orange-200'
                                            }`}
                                        aria-hidden="true"
                                    >
                                        {entry.cardNumber}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-1.5 text-sm font-semibold leading-snug text-slate-100">
                                            {won && <Sparkles size={14} className="shrink-0 text-amber-300" aria-hidden="true" />}
                                            <span className="line-clamp-2 break-words">
                                                <span className="sr-only">Lá {entry.cardNumber}: </span>
                                                {unsaved
                                                    ? 'Đã mở — chưa lưu thông tin phần thưởng'
                                                    : entry.prizeName || 'Không trúng quà'}
                                            </span>
                                        </p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                                            <span>Lá {entry.cardNumber}</span>
                                            {won && price && (
                                                <span className="font-semibold text-emerald-300">{price}</span>
                                            )}
                                        </p>
                                    </div>

                                    <time className="shrink-0 self-start text-[11px] tabular-nums text-slate-400 sm:self-center sm:text-xs">
                                        {entry.openedAt}
                                    </time>
                                </li>
                            )
                        })}
                    </ol>
                )}
            </div>

            {/* Liên hệ nhận quà */}
            <aside className="flex min-w-0 flex-col justify-center rounded-2xl border border-orange-300/20 bg-gradient-to-br from-orange-300/[0.1] to-amber-200/[0.04] p-4 text-left shadow-xl shadow-black/20 backdrop-blur-md sm:p-6">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-300/10 text-orange-200">
                    <MessageCircle size={20} aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold text-white sm:text-lg">
                    Nhận quà cùng Anbi
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                    Liên hệ Anbi để được hỗ trợ nhận phần quà của bạn.
                </p>
                <Link
                    href="https://m.me/108522968993821"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-3 text-center text-sm font-bold text-slate-950 transition hover:bg-orange-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-fit sm:py-2.5 lg:w-full xl:w-fit"
                >
                    <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                    Liên hệ Anbi để nhận quà!
                </Link>
            </aside>
        </section>
    )
}