'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Home, ScrollText, Trophy, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import useFirebaseAuth from '../hooks/useFirebaseAuth'
import LoginModal from '../components/ui/LoginModal'

type Panel = 'rules' | 'prizes' | null

type BoxHeaderProps = {
    title?: string
    activePanel: Panel
    onPanelChange: (panel: Panel) => void
    balanceRefreshKey?: number
}

const focusRing =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#53634d]'

const navItemClass = (active: boolean) =>
    [
        // Mobile: chia đều 3 cột, icon trên - chữ dưới. Từ sm: icon + chữ nằm ngang.
        'flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1.5',
        'text-xs font-semibold transition-colors sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm',
        focusRing,
        active ? 'bg-[#53634d] text-white shadow-sm' : 'text-[#53634d] hover:bg-white/80',
    ].join(' ')

export default function BoxHeader({
    title = 'Mở hộp nhận quà',
    activePanel,
    onPanelChange,
    balanceRefreshKey = 0,
}: BoxHeaderProps) {
    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth()
    const [balance, setBalance] = useState<number | null>(null)
    const [showLoginModal, setShowLoginModal] = useState(false)

    useEffect(() => {
        let cancelled = false

        const loadBalance = async () => {
            if (!user) {
                setBalance(null)
                return
            }

            try {
                const token = await user.getIdToken()
                const response = await fetch('/api/user/coins', {
                    headers: { Authorization: `Bearer ${token}` },
                })

                if (!cancelled && response.ok) {
                    const data = await response.json()
                    setBalance(typeof data.balance === 'number' ? data.balance : 0)
                }
            } catch {
                if (!cancelled) setBalance(0)
            }
        }

        loadBalance()
        return () => {
            cancelled = true
        }
    }, [user, balanceRefreshKey])

    useEffect(() => {
        if (user) setShowLoginModal(false)
    }, [user])

    const togglePanel = (panel: Exclude<Panel, null>) =>
        onPanelChange(activePanel === panel ? null : panel)

    const balanceChipClass =
        'flex h-11 shrink-0 items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-left shadow-sm ring-1 ring-[#e3e6dd]'

    const balanceContent = (
        <>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fbf1de] text-[#c48a3a]">
                <Wallet size={18} aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
                <span className="text-[11px] font-medium text-[#687260]">Đã nạp</span>
                {user ? (
                    balance === null ? (
                        <span
                            className="mt-0.5 block h-4 w-14 animate-pulse rounded bg-[#eceee8] motion-reduce:animate-none"
                            role="status"
                            aria-label="Đang tải số dư"
                        />
                    ) : (
                        <strong className="text-sm font-bold tabular-nums text-[#20251f]">
                            {balance.toLocaleString('vi-VN')}đ
                        </strong>
                    )
                ) : (
                    <span className="text-sm font-semibold text-[#c48a3a]">Đăng nhập</span>
                )}
            </span>
        </>
    )

    return (
        <>
            <header className="sticky top-2 z-40 mb-6 rounded-3xl bg-[#f3f5ef]/95 p-3 text-[#20251f] shadow-sm ring-1 ring-[#e3e6dd] backdrop-blur supports-[backdrop-filter]:bg-[#f3f5ef]/85 sm:top-3 sm:mb-10 sm:p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
                    {/* Hàng 1: thương hiệu + số dư (mobile) */}
                    <div className="flex items-center justify-between gap-3 lg:justify-start lg:gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                            <Image
                                src="/logo.png"
                                alt="Logo website"
                                width={56}
                                height={56}
                                priority
                                className="h-11 w-11 shrink-0 rounded-2xl bg-white object-contain p-1 shadow-sm ring-1 ring-[#e3e6dd] sm:h-14 sm:w-14"
                            />
                            <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-[#687260] sm:text-sm">
                                    Tinh mắt quan sát
                                </p>
                                <h1 className="truncate text-lg font-bold leading-tight tracking-tight sm:text-2xl lg:text-3xl">
                                    {title}
                                </h1>
                            </div>
                        </div>

                        {/* Số dư: hiển thị cạnh logo trên mobile, ẩn ở lg (đưa sang bên phải) */}
                        <div className="lg:hidden">
                            {user ? (
                                <div className={balanceChipClass}>{balanceContent}</div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowLoginModal(true)}
                                    className={`${balanceChipClass} transition-colors hover:bg-[#fbf1de]/60 ${focusRing}`}
                                >
                                    {balanceContent}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Hàng 2: điều hướng (+ số dư trên desktop) */}
                    <div className="flex items-center gap-3 lg:justify-end">
                        <div className="hidden lg:block">
                            {user ? (
                                <div className={balanceChipClass}>{balanceContent}</div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowLoginModal(true)}
                                    className={`${balanceChipClass} transition-colors hover:bg-[#fbf1de]/60 ${focusRing}`}
                                >
                                    {balanceContent}
                                </button>
                            )}
                        </div>

                        <nav
                            className="flex w-full items-center gap-1 rounded-full bg-[#e6e9e0] p-1 lg:w-auto"
                            aria-label="Thông tin chương trình"
                        >
                            <Link href="/" className={navItemClass(false)}>
                                <Home className="h-4 w-4" aria-hidden="true" />
                                Trang chủ
                            </Link>
                            <button
                                type="button"
                                aria-pressed={activePanel === 'rules'}
                                onClick={() => togglePanel('rules')}
                                className={navItemClass(activePanel === 'rules')}
                            >
                                <ScrollText className="h-4 w-4" aria-hidden="true" />
                                Thể lệ
                            </button>
                            <button
                                type="button"
                                aria-pressed={activePanel === 'prizes'}
                                onClick={() => togglePanel('prizes')}
                                className={navItemClass(activePanel === 'prizes')}
                            >
                                <Trophy className="h-4 w-4" aria-hidden="true" />
                                Giải thưởng
                            </button>
                        </nav>
                    </div>
                </div>
            </header>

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
        </>
    )
}