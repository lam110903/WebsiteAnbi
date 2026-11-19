import Link from 'next/link'
import { Clock3, MessageCircle, Sparkles } from 'lucide-react'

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

export default function TarotHistory({ entries }: TarotHistoryProps) {
    return (
        <section
            aria-label="Lịch sử mở Tarot và liên hệ nhận quà"
            className="grid w-full max-w-5xl gap-4 md:grid-cols-[1.2fr_0.8fr]"
        >
            <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-5 text-left shadow-xl shadow-black/20 backdrop-blur-md sm:p-6">
                <div className="mb-4 flex items-center gap-2">
                    <Clock3 size={18} className="text-amber-300" aria-hidden="true" />
                    <h2 className="text-base font-bold text-white sm:text-lg">
                        Lịch sử mở Tarot của bạn
                    </h2>
                </div>

                {entries.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-400">
                        Bạn chưa mở lá Tarot nào. Hãy chọn một lá để bắt đầu!
                    </p>
                ) : (
                    <ol className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {[...entries].reverse().map((entry) => (
                            <li
                                key={`${entry.cardNumber}-${entry.openedAt}`}
                                className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-4 py-3"
                            >
                                <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-200">
                                    <Sparkles size={15} className="shrink-0 text-orange-300" aria-hidden="true" />
                                    <span className="truncate">
                                        Lá {entry.cardNumber}: {entry.hasPrizeResult === false
                                            ? 'Đã mở — chưa lưu thông tin phần thưởng'
                                            : entry.prizeName
                                                ? `${entry.prizeName}${entry.prizePrice ? ` - ${entry.prizePrice.toLocaleString('vi-VN')} ₫` : ''}`
                                                : 'Không trúng quà'}
                                    </span>
                                </span>
                                <time className="shrink-0 text-xs tabular-nums text-slate-400">
                                    {entry.openedAt}
                                </time>
                            </li>
                        ))}
                    </ol>
                )}
            </div>

            <aside className="flex flex-col justify-center rounded-2xl border border-orange-300/20 bg-gradient-to-br from-orange-300/[0.1] to-amber-200/[0.04] p-5 text-left shadow-xl shadow-black/20 backdrop-blur-md sm:p-6">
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
                    className="mt-5 inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                    <MessageCircle size={16} aria-hidden="true" />
                    Liên hệ Anbi để nhận quà!
                </Link>
            </aside>
        </section>
    )
}
