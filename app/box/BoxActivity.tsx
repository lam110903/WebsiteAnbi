'use client'

import Image from 'next/image'
import { Gift, History, Inbox, LogIn, PackageOpen, Ticket, Trophy } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent } from 'react'
import type { User } from 'firebase/auth'

type BoxPrize = {
    _id?: string
    code?: string
    name: string
    description: string
    imageUrl?: string
}

type BoxSpinHistoryItem = {
    _id: string
    result: 'win' | 'miss'
    bonusCredited?: number
    award: {
        name: string
        code: string
        description: string
        imageUrl: string
    }
    displayedAward?: {
        name: string
        code: string
        description: string
        imageUrl: string
    } | null
    createdAt: string
}

type BoxActivityProps = {
    user: User | null
    refreshKey: number
}

type TabKey = 'prizes' | 'history'

const TABS: TabKey[] = ['prizes', 'history']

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

function StatCard({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode
    label: string
    value: string
}) {
    return (
        <div className="flex min-w-36 flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-[#e3e6dd] sm:flex-none">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef1ea] text-[#53634d]">
                {icon}
            </div>
            <div>
                <p className="text-xs text-[#687260]">{label}</p>
                <p className="text-xl font-bold leading-tight tabular-nums text-[#20251f]">{value}</p>
            </div>
        </div>
    )
}

function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#cfd4c6] bg-white/60 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#eef1ea] text-[#53634d]">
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
                <div key={i} className="flex animate-pulse items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-[#e3e6dd]">
                    <div className="h-20 w-20 shrink-0 rounded-xl bg-[#eceee8]" />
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
        <div className="divide-y divide-[#eceee8] rounded-2xl bg-white px-4 ring-1 ring-[#e3e6dd]" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex animate-pulse items-center gap-4 py-4">
                    <div className="h-14 w-14 shrink-0 rounded-xl bg-[#eceee8]" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/2 rounded bg-[#eceee8]" />
                        <div className="h-3 w-1/3 rounded bg-[#f1f2ed]" />
                    </div>
                </div>
            ))}
        </div>
    )
}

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

    // Điều hướng tab bằng phím mũi tên
    const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        event.preventDefault()
        const next = TABS[(TABS.indexOf(activeTab) + 1) % TABS.length]
        setActiveTab(next)
        document.getElementById(`box-${next}-tab`)?.focus()
    }

    const tabClass = (tab: TabKey) =>
        `flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#53634d] sm:flex-none ${activeTab === tab
            ? 'bg-white text-[#20251f] shadow-sm ring-1 ring-[#e3e6dd]'
            : 'text-[#687260] hover:text-[#20251f]'
        }`

    return (
        <section className="mt-12 rounded-3xl bg-[#f3f5ef] p-5 sm:p-8">
            {/* Tiêu đề + số liệu */}
            <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-[#20251f] sm:text-3xl">Giải thưởng và lịch sử</h2>
                    <p className="mt-1.5 text-sm text-[#687260]">Xem các phần quà trong hộp và những lần bạn đã mở.</p>
                </div>
                <div className="flex w-full gap-3 sm:w-auto">
                    <StatCard
                        icon={<Gift className="h-5 w-5" />}
                        label="Tổng lượt mở"
                        value={totalSpins === null ? '...' : formatNumber(totalSpins)}
                    />
                    {user && (
                        <StatCard
                            icon={<Ticket className="h-5 w-5" />}
                            label="Lượt của bạn"
                            value={userSpinCount === null ? '...' : formatNumber(userSpinCount)}
                        />
                    )}
                </div>
            </div>

            {error && (
                <p role="alert" className="mb-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                    {error}
                </p>
            )}

            {/* Tab dạng segmented control */}
            <div
                role="tablist"
                aria-label="Giải thưởng và lịch sử"
                className="mb-6 flex w-full gap-1 rounded-2xl bg-[#e6e9e0] p-1 sm:w-fit"
            >
                <button
                    id="box-prizes-tab"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'prizes' ? 0 : -1}
                    aria-selected={activeTab === 'prizes'}
                    aria-controls="box-prizes-panel"
                    onClick={() => setActiveTab('prizes')}
                    onKeyDown={handleTabKeyDown}
                    className={tabClass('prizes')}
                >
                    <PackageOpen className="h-4 w-4" />
                    Tất cả phần quà
                    {!loading && prizes.length > 0 && (
                        <span className="rounded-full bg-[#eceee8] px-2 py-0.5 text-xs tabular-nums text-[#53634d]">
                            {prizes.length}
                        </span>
                    )}
                </button>
                <button
                    id="box-history-tab"
                    type="button"
                    role="tab"
                    tabIndex={activeTab === 'history' ? 0 : -1}
                    aria-selected={activeTab === 'history'}
                    aria-controls="box-history-panel"
                    onClick={() => setActiveTab('history')}
                    onKeyDown={handleTabKeyDown}
                    className={tabClass('history')}
                >
                    <History className="h-4 w-4" />
                    Lịch sử mở hộp
                </button>
            </div>

            {activeTab === 'prizes' ? (
                <div id="box-prizes-panel" role="tabpanel" aria-labelledby="box-prizes-tab">
                    {loading ? (
                        <PrizeSkeleton />
                    ) : prizes.length === 0 ? (
                        <EmptyState
                            icon={<Inbox className="h-6 w-6" />}
                            title="Chưa có phần quà"
                            hint="Các phần quà sẽ xuất hiện ở đây khi được thêm vào hộp."
                        />
                    ) : (
                        <div className="grid max-h-128 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                            {prizes.map((prize, index) => {
                                const wins = prize.code ? awardSpinCounts[prize.code] || 0 : 0
                                const share = totalSpins && totalSpins > 0 ? Math.min(100, (wins / totalSpins) * 100) : 0

                                return (
                                    <article
                                        key={prize._id || `${prize.code}-${index}`}
                                        className="group flex min-w-0 items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#e3e6dd] transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-linear-to-br from-[#f7f4ee] to-[#eef1ea]">
                                            <Image
                                                src={prize.imageUrl || '/box.png'}
                                                alt={prize.name}
                                                fill
                                                sizes="80px"
                                                unoptimized
                                                className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className="truncate font-semibold text-[#20251f]">{prize.name}</h4>
                                            <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#687260]">{prize.description}</p>
                                            <div className="mt-3 flex items-center gap-2">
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
                                                    <Trophy className="h-3 w-3" />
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
                            icon={<LogIn className="h-6 w-6" />}
                            title="Đăng nhập để xem lịch sử"
                            hint="Lịch sử mở hộp của bạn sẽ được lưu và hiển thị tại đây."
                        />
                    ) : loading ? (
                        <HistorySkeleton />
                    ) : history.length === 0 ? (
                        <EmptyState
                            icon={<Gift className="h-6 w-6" />}
                            title="Bạn chưa mở hộp nào"
                            hint="Mở hộp đầu tiên để nhận quà và xem kết quả tại đây."
                        />
                    ) : (
                        <div className="max-h-128 divide-y divide-[#eceee8] overflow-y-auto rounded-2xl bg-white px-4 shadow-sm ring-1 ring-[#e3e6dd]">
                            {history.map((spin) => {
                                const displayedAward = spin.displayedAward || spin.award

                                return (
                                    <article key={spin._id} className="flex items-center gap-4 py-3.5">
                                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-linear-to-br from-[#f7f4ee] to-[#eef1ea]">
                                            <Image
                                                src={displayedAward.imageUrl || '/box.png'}
                                                alt={displayedAward.name}
                                                fill
                                                sizes="56px"
                                                unoptimized
                                                className="object-contain p-1.5"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-[#20251f]">{displayedAward.name}</p>
                                            <p className="mt-0.5 line-clamp-1 text-sm text-[#687260]">{displayedAward.description}</p>
                                            <p className={`mt-1 text-xs font-semibold ${(spin.bonusCredited || 0) > 0 ? 'text-emerald-700' : 'text-[#899281]'}`}>
                                                Đã cộng: {formatNumber(spin.bonusCredited || 0)}đ
                                            </p>
                                        </div>
                                        <time
                                            dateTime={spin.createdAt}
                                            title={new Date(spin.createdAt).toLocaleString('vi-VN')}
                                            className="shrink-0 rounded-full bg-[#f3f5ef] px-3 py-1 text-xs text-[#687260]"
                                        >
                                            {formatRelativeTime(spin.createdAt)}
                                        </time>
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