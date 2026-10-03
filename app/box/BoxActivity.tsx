'use client'

import Image from 'next/image'
import { Gift, History, Inbox, LogIn, PackageOpen, Ticket, Trophy } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { User } from 'firebase/auth'

type BoxPrize = {
    _id?: string
    code?: string
    name: string
    description: string
    imageUrl?: string
}

type AwardInfo = {
    name: string
    code: string
    description: string
    imageUrl: string
}

type BoxSpinHistoryItem = {
    _id: string
    result: 'win' | 'miss'
    bonusCredited?: number
    award: AwardInfo
    displayedAward?: AwardInfo | null
    createdAt: string
}

type BoxActivityProps = {
    user: User | null
    refreshKey: number
}

type TabKey = 'prizes' | 'history'

const TABS: TabKey[] = ['prizes', 'history']

const focusRing =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#53634d]'

const formatNumber = (value: number) => value.toLocaleString('vi-VN')

function formatRelativeTime(iso: string) {
    const date = new Date(iso)
    const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000)
    const abs = Math.abs(diffSeconds)
    const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })

    if (abs < 60) return rtf.format(diffSeconds, 'second')
    if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), 'minute')
    if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour')
    if (abs < 86400 * 7) return rtf.format(Math.round(diffSeconds / 86400), 'day')
    return date.toLocaleDateString('vi-VN')
}

/* ---------- Thành phần nhỏ ---------- */

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
    return (
        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-[#e3e6dd] sm:flex-none sm:px-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef1ea] text-[#53634d]">
                {icon}
            </div>
            <div className="min-w-0 leading-tight">
                <p className="truncate text-[11px] text-[#687260] sm:text-xs">{label}</p>
                <p className="text-lg font-bold tabular-nums text-[#20251f]">{value}</p>
            </div>
        </div>
    )
}

function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
    return (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#cfd4c6] bg-white/60 px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef1ea] text-[#53634d]">
                {icon}
            </div>
            <p className="font-semibold text-[#20251f]">{title}</p>
            {hint && <p className="max-w-xs text-sm text-[#687260]">{hint}</p>}
        </div>
    )
}

function PrizeSkeleton() {
    return (
        <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
                <div
                    key={i}
                    className="flex animate-pulse items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[#e3e6dd] motion-reduce:animate-none"
                >
                    <div className="h-16 w-16 shrink-0 rounded-xl bg-[#eceee8] sm:h-20 sm:w-20" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 rounded bg-[#eceee8]" />
                        <div className="h-3 w-full rounded bg-[#f1f2ed]" />
                        <div className="h-3 w-1/2 rounded bg-[#f1f2ed]" />
                    </div>
                </div>
            ))}
        </div>
    )
}

function HistorySkeleton() {
    return (
        <div className="divide-y divide-[#eceee8] rounded-2xl bg-white px-3 ring-1 ring-[#e3e6dd]" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex animate-pulse items-center gap-3 py-3 motion-reduce:animate-none">
                    <div className="h-12 w-12 shrink-0 rounded-xl bg-[#eceee8]" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/2 rounded bg-[#eceee8]" />
                        <div className="h-3 w-1/3 rounded bg-[#f1f2ed]" />
                    </div>
                </div>
            ))}
        </div>
    )
}

function PrizeThumb({ src, alt, className }: { src?: string; alt: string; className: string }) {
    return (
        <div className={`relative shrink-0 overflow-hidden rounded-xl bg-linear-to-br from-[#f7f4ee] to-[#eef1ea] ${className}`}>
            <Image
                src={src || '/box.png'}
                alt={alt}
                fill
                sizes="80px"
                unoptimized
                className="object-contain p-1.5"
            />
        </div>
    )
}

function TabButton({
    tab,
    active,
    onSelect,
    onKeyDown,
    icon,
    label,
    badge,
}: {
    tab: TabKey
    active: boolean
    onSelect: () => void
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
    icon: ReactNode
    label: string
    badge?: number
}) {
    return (
        <button
            id={`box-${tab}-tab`}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            aria-controls={`box-${tab}-panel`}
            onClick={onSelect}
            onKeyDown={onKeyDown}
            className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors sm:flex-none sm:px-4 ${focusRing} ${active
                ? 'bg-white text-[#20251f] shadow-sm ring-1 ring-[#e3e6dd]'
                : 'text-[#687260] hover:text-[#20251f]'
                }`}
        >
            {icon}
            <span className="truncate">{label}</span>
            {badge ? (
                <span className="rounded-full bg-[#eceee8] px-2 py-0.5 text-xs tabular-nums text-[#53634d]">
                    {badge}
                </span>
            ) : null}
        </button>
    )
}

/* ---------- Component chính ---------- */

export default function BoxActivity({ user, refreshKey }: BoxActivityProps) {
    const [activeTab, setActiveTab] = useState<TabKey>('prizes')
    const [prizes, setPrizes] = useState<BoxPrize[]>([])
    const [history, setHistory] = useState<BoxSpinHistoryItem[]>([])
    const [awardSpinCounts, setAwardSpinCounts] = useState<Record<string, number>>({})
    const [totalSpins, setTotalSpins] = useState<number | null>(null)
    const [userSpinCount, setUserSpinCount] = useState<number | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false

        const loadActivity = async () => {
            setLoading(true)
            setError(null)
            try {
                const token = user ? await user.getIdToken() : null
                const headers = token ? { Authorization: `Bearer ${token}` } : undefined
                const [prizesResponse, spinsResponse] = await Promise.all([
                    fetch('/api/admin/box-awards', { cache: 'no-store' }),
                    fetch('/api/box/spins', { cache: 'no-store', headers }),
                ])
                const prizesData = await prizesResponse.json()
                const spinsData = await spinsResponse.json()
                if (!prizesResponse.ok || !spinsResponse.ok) {
                    throw new Error(prizesData.error || spinsData.error || 'Không thể tải dữ liệu hộp quà')
                }
                if (cancelled) return

                setPrizes(prizesData.data || [])
                setHistory(spinsData.history || [])
                setAwardSpinCounts(spinsData.awardSpinCounts || {})
                setTotalSpins(typeof spinsData.totalSpins === 'number' ? spinsData.totalSpins : 0)
                setUserSpinCount(user ? spinsData.userSpinCount || 0 : null)
            } catch (loadError) {
                if (!cancelled) {
                    setError(loadError instanceof Error ? loadError.message : 'Không thể tải dữ liệu hộp quà')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        loadActivity()
        return () => {
            cancelled = true
        }
    }, [user, refreshKey])

    // Điều hướng tab bằng phím: ← → Home End
    const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const index = TABS.indexOf(activeTab)
        let nextIndex: number
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length
        else if (event.key === 'Home') nextIndex = 0
        else if (event.key === 'End') nextIndex = TABS.length - 1
        else return

        event.preventDefault()
        const next = TABS[nextIndex]
        setActiveTab(next)
        document.getElementById(`box-${next}-tab`)?.focus()
    }

    return (
        <section className="mt-8 rounded-3xl bg-[#f3f5ef] p-4 sm:mt-12 sm:p-6 lg:p-8">
            {/* Tiêu đề + số liệu */}
            <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-xl font-bold tracking-tight text-[#20251f] sm:text-2xl lg:text-3xl">
                        Giải thưởng và lịch sử
                    </h2>
                    <p className="mt-1 text-sm text-[#687260]">
                        Xem các phần quà trong hộp và những lần bạn đã mở.
                    </p>
                </div>
                <div className="flex gap-2 sm:gap-3">
                    <StatCard
                        icon={<Gift className="h-5 w-5" aria-hidden="true" />}
                        label="Tổng lượt mở"
                        value={totalSpins === null ? '...' : formatNumber(totalSpins)}
                    />
                    {user && (
                        <StatCard
                            icon={<Ticket className="h-5 w-5" aria-hidden="true" />}
                            label="Lượt của bạn"
                            value={userSpinCount === null ? '...' : formatNumber(userSpinCount)}
                        />
                    )}
                </div>
            </div>

            {error && (
                <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                    {error}
                </p>
            )}

            {/* Tab dạng segmented control */}
            <div
                role="tablist"
                aria-label="Giải thưởng và lịch sử"
                className="mb-4 flex w-full gap-1 rounded-2xl bg-[#e6e9e0] p-1 sm:mb-5 sm:w-fit"
            >
                <TabButton
                    tab="prizes"
                    active={activeTab === 'prizes'}
                    onSelect={() => setActiveTab('prizes')}
                    onKeyDown={handleTabKeyDown}
                    icon={<PackageOpen className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    label="Phần quà"
                    badge={!loading ? prizes.length : undefined}
                />
                <TabButton
                    tab="history"
                    active={activeTab === 'history'}
                    onSelect={() => setActiveTab('history')}
                    onKeyDown={handleTabKeyDown}
                    icon={<History className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    label="Lịch sử mở hộp"
                />
            </div>

            {activeTab === 'prizes' ? (
                <div id="box-prizes-panel" role="tabpanel" aria-labelledby="box-prizes-tab">
                    {loading ? (
                        <PrizeSkeleton />
                    ) : prizes.length === 0 ? (
                        <EmptyState
                            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
                            title="Chưa có phần quà"
                            hint="Các phần quà sẽ xuất hiện ở đây khi được thêm vào hộp."
                        />
                    ) : (
                        <div className="grid max-h-[32rem] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 sm:gap-3">
                            {prizes.map((prize, index) => {
                                const wins = prize.code ? awardSpinCounts[prize.code] || 0 : 0
                                const share = totalSpins && totalSpins > 0 ? Math.min(100, (wins / totalSpins) * 100) : 0

                                return (
                                    <article
                                        key={prize._id || `${prize.code}-${index}`}
                                        className="group flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#e3e6dd] transition-shadow hover:shadow-md sm:gap-4 sm:p-4"
                                    >
                                        <PrizeThumb
                                            src={prize.imageUrl}
                                            alt={prize.name}
                                            className="h-16 w-16 sm:h-20 sm:w-20"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate text-sm font-semibold text-[#20251f] sm:text-base">
                                                {prize.name}
                                            </h3>
                                            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-[#687260] sm:text-sm">
                                                {prize.description}
                                            </p>
                                            <div className="mt-2 flex items-center gap-2">
                                                <div
                                                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#eceee8]"
                                                    role="presentation"
                                                >
                                                    <div
                                                        className="h-full rounded-full bg-[#53634d]"
                                                        style={{ width: `${wins > 0 ? Math.max(share, 4) : 0}%` }}
                                                    />
                                                </div>
                                                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-[#53634d]">
                                                    <Trophy className="h-3 w-3" aria-hidden="true" />
                                                    {formatNumber(wins)} lượt trúng
                                                </span>
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </div>
            ) : (
                <div id="box-history-panel" role="tabpanel" aria-labelledby="box-history-tab">
                    {!user ? (
                        <EmptyState
                            icon={<LogIn className="h-6 w-6" aria-hidden="true" />}
                            title="Đăng nhập để xem lịch sử"
                            hint="Lịch sử mở hộp của bạn sẽ được lưu và hiển thị tại đây."
                        />
                    ) : loading ? (
                        <HistorySkeleton />
                    ) : history.length === 0 ? (
                        <EmptyState
                            icon={<Gift className="h-6 w-6" aria-hidden="true" />}
                            title="Bạn chưa mở hộp nào"
                            hint="Mở hộp đầu tiên để nhận quà và xem kết quả tại đây."
                        />
                    ) : (
                        <div className="max-h-[32rem] divide-y divide-[#eceee8] overflow-y-auto rounded-2xl bg-white px-3 shadow-sm ring-1 ring-[#e3e6dd] sm:px-4">
                            {history.map((spin) => {
                                const award = spin.displayedAward || spin.award
                                const bonus = spin.bonusCredited || 0
                                const time = (
                                    <time
                                        dateTime={spin.createdAt}
                                        title={new Date(spin.createdAt).toLocaleString('vi-VN')}
                                    >
                                        {formatRelativeTime(spin.createdAt)}
                                    </time>
                                )

                                return (
                                    <article key={spin._id} className="flex items-center gap-3 py-3 sm:gap-4">
                                        <PrizeThumb src={award.imageUrl} alt={award.name} className="h-12 w-12 sm:h-14 sm:w-14" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-[#20251f] sm:text-base">
                                                {award.name}
                                            </p>
                                            <p className="line-clamp-1 text-xs text-[#687260] sm:text-sm">
                                                {award.description}
                                            </p>
                                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                                                <span
                                                    className={`font-semibold ${bonus > 0 ? 'text-emerald-700' : 'text-[#899281]'}`}
                                                >
                                                    Đã cộng: {formatNumber(bonus)}đ
                                                </span>
                                                {/* Mobile: thời gian nằm cùng dòng để tiết kiệm chiều ngang */}
                                                <span className="text-[#899281] sm:hidden">{time}</span>
                                            </p>
                                        </div>
                                        <span className="hidden shrink-0 rounded-full bg-[#f3f5ef] px-3 py-1 text-xs text-[#687260] sm:inline">
                                            {time}
                                        </span>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}
        </section>
    )
}