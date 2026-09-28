'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Home, ScrollText, Trophy, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import useFirebaseAuth from '../hooks/useFirebaseAuth'
import LoginModal from '../components/ui/LoginModal'

type BoxHeaderProps = {
    title?: string
    activePanel: 'rules' | 'prizes' | null
    onPanelChange: (panel: 'rules' | 'prizes' | null) => void
    balanceRefreshKey?: number
}

const focusRing =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#53634d]'

export default function BoxHeader({ title = 'Mở hộp nhận quà', activePanel, onPanelChange, balanceRefreshKey = 0 }: BoxHeaderProps) {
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

    const panelButtonClass = (active: boolean) =>
        `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${active
            ? 'bg-[#53634d] text-white shadow-sm'
            : 'text-[#53634d] hover:bg-white'
        }`

    return (
        <>
            <header className="sticky top-0 z-40 mb-10 rounded-3xl bg-[#f3f5ef] p-4 text-[#20251f] shadow-sm ring-1 ring-[#e3e6dd] sm:p-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    {/* Thương hiệu + tiêu đề */}
                    <div className="flex items-center gap-4">
                        <Image
                            src="/logo.png"
                            alt="Logo website"
                            width={64}
                            height={64}
                            className="h-14 w-14 shrink-0 rounded-2xl bg-white object-contain p-1 shadow-sm ring-1 ring-[#e3e6dd] sm:h-16 sm:w-16"
                        />
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-[#687260]">Tinh mắt quan sát</p>
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
                        </div>
                    </div>

                    {/* Số dư + điều hướng */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
                        <div className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-sm ring-1 ring-[#e3e6dd]">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fbf1de] text-[#c48a3a]">
                                <Wallet size={18} />
                            </span>
                            <div className="flex items-baseline gap-2 text-sm">
                                <span className="text-[#687260]">Đã nạp</span>
                                {user ? (
                                    balance === null ? (
                                        <span
                                            className="inline-block h-4 w-16 animate-pulse rounded bg-[#eceee8] align-middle"
                                            role="status"
                                            aria-label="Đang tải số dư"
                                        />
                                    ) : (
                                        <strong className="text-base font-bold tabular-nums text-[#20251f]">
                                            {balance.toLocaleString('vi-VN')}đ
                                        </strong>
                                    )
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowLoginModal(true)}
                                        className={`rounded font-semibold text-[#c48a3a] underline decoration-dotted underline-offset-4 transition-colors hover:text-[#53634d] ${focusRing}`}
                                    >
                                        Chưa đăng nhập
                                    </button>
                                )}
                            </div>
                        </div>

                        <nav
                            className="flex items-center gap-1 overflow-x-auto rounded-full bg-[#e6e9e0] p-1"
                            aria-label="Thông tin chương trình"
                        >
                            <Link href="/" className={panelButtonClass(false)}>
                                <Home className="h-4 w-4" />
                                Trang chủ
                            </Link>
                            <button
                                type="button"
                                aria-pressed={activePanel === 'rules'}
                                onClick={() => onPanelChange(activePanel === 'rules' ? null : 'rules')}
                                className={panelButtonClass(activePanel === 'rules')}
                            >
                                <ScrollText className="h-4 w-4" />
                                Thể lệ
                            </button>
                            <button
                                type="button"
                                aria-pressed={activePanel === 'prizes'}
                                onClick={() => onPanelChange(activePanel === 'prizes' ? null : 'prizes')}
                                className={panelButtonClass(activePanel === 'prizes')}
                            >
                                <Trophy className="h-4 w-4" />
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