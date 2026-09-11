'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertTriangle, ArrowLeft, Check, Clock3, Copy, Info, ShieldCheck, X } from 'lucide-react'
import Header from '@/app/components/layout/Header'
import Footer from '@/app/components/layout/Footer'

const MOMO_ACCOUNT = process.env.NEXT_PUBLIC_MOMO_ACCOUNT || 'PSP26033150000000306'
const MOMO_RECIPIENT = process.env.NEXT_PUBLIC_MOMO_RECIPIENT || 'HO BINH AN'
const EXPIRATION_SECONDS = 10 * 60

function MomoTopUpPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [secondsLeft, setSecondsLeft] = useState(EXPIRATION_SECONDS)
    const [copied, setCopied] = useState<'account' | 'content' | null>(null)
    const [showNotice, setShowNotice] = useState(true)

    const transferContent = useMemo(() => {
        const orderCode = searchParams?.get('orderCode')
        return orderCode ? `NAP TIEN ${orderCode}` : 'NAP TIEN DCOIN'
    }, [searchParams])

    useEffect(() => {
        const timer = window.setInterval(() => {
            setSecondsLeft((current) => {
                if (current <= 1) {
                    window.clearInterval(timer)
                    router.replace('/topup')
                    return 0
                }
                return current - 1
            })
        }, 1000)

        return () => window.clearInterval(timer)
    }, [router])

    const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, '0')
    const seconds = (secondsLeft % 60).toString().padStart(2, '0')
    const progress = (secondsLeft / EXPIRATION_SECONDS) * 100

    const copyValue = async (value: string, type: 'account' | 'content') => {
        if (!value || value.startsWith('Chưa cấu hình')) return
        await navigator.clipboard.writeText(value)
        setCopied(type)
        window.setTimeout(() => setCopied(null), 1600)
    }

    return (
        <div className="min-h-screen bg-[#fff8fb] text-zinc-900">
            <Header />
            {showNotice ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-5 shadow-[0_18px_60px_rgba(120,53,15,0.25)] sm:p-6">
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                                <AlertTriangle size={21} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="text-base font-black text-zinc-950">Lưu ý khi nạp tiền</h2>
                                    <button type="button" onClick={() => setShowNotice(false)} aria-label="Đóng thông báo" className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700">
                                        <X size={18} />
                                    </button>
                                </div>
                                <ul className="mt-3 space-y-2 text-sm leading-5 text-zinc-600">
                                    <li>Khi nạp thanh toán xong, bạn vui lòng rời khỏi trang nạp. Hệ thống sẽ tự xử lý trong <strong className="font-black text-zinc-950">10 - 15 phút</strong>.</li>
                                    <li>Chỉ nạp từ <strong className="font-black text-zinc-950">10.000 VNĐ</strong> trở lên.</li>
                                    <li>Thời gian nạp từ <strong className="font-black text-zinc-950">22h</strong>, hệ thống có thể xử lý lâu hơn.</li>
                                    <li>Vui lòng nhập <strong className="font-black text-zinc-950">đúng nội dung chuyển khoản</strong>.</li>
                                </ul>
                                <p className="mt-4 border-t border-zinc-100 pt-3 text-sm font-semibold text-zinc-700">
                                    Mọi thắc mắc vui lòng liên hệ qua{' '}
                                    <Link href="https://www.facebook.com/tech.anbi/" target="_blank" rel="noreferrer" className="font-black text-[#a50064] underline decoration-2 underline-offset-2 hover:text-[#d41475]">
                                        Fanpage
                                    </Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <button type="button" onClick={() => setShowNotice(true)} aria-label="Mở lại thông báo nạp tiền" className="fixed right-0 top-1/2 z-50 flex -translate-y-1/2 items-center gap-2 rounded-l-xl bg-amber-500 px-3 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-amber-600">
                    <Info size={18} />
                    <span className="hidden sm:inline">Lưu ý nạp tiền</span>
                </button>
            )}
            <main className="relative overflow-hidden px-4 py-8 sm:px-6 lg:py-12">
                <div className="pointer-events-none absolute left-0 top-0 h-72 w-72 rounded-full bg-pink-100/70 blur-3xl" />
                <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-rose-100/60 blur-3xl" />

                <div className="relative mx-auto max-w-5xl">
                    <Link href="/topup" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 transition hover:text-[#a50064]">
                        <ArrowLeft size={17} />
                        Quay lại nạp tiền
                    </Link>

                    <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                        <div>
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#fce7f3] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-[#a50064]">
                                <span className="h-2 w-2 rounded-full bg-[#d41475]" /> Thanh toán MoMo
                            </div>
                            <h1 className="text-3xl font-black tracking-tight text-zinc-950 sm:text-4xl">Quét mã để nạp Dcoin</h1>
                            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-600 sm:text-base">Mở ứng dụng MoMo, quét mã QR hoặc chuyển tiền trực tiếp đến thông tin bên dưới.</p>
                        </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                        <section className="rounded-[28px] border border-rose-100 bg-white p-5 shadow-[0_18px_60px_rgba(165,0,100,0.08)] sm:p-8">
                            <div className="mb-6 flex items-center justify-between border-b border-zinc-100 pb-5">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#d41475] p-2.5 shadow-lg shadow-pink-200">
                                        <Image src="/images/momo.png" alt="MoMo" width={32} height={32} className="h-full w-full object-contain" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-zinc-950">Ví MoMo</p>
                                        <p className="text-xs text-zinc-500">Chuyển khoản cá nhân</p>
                                    </div>
                                </div>
                                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Đang chờ thanh toán</span>
                            </div>

                            <div className="flex justify-center rounded-3xl bg-[#fff8fb] p-5 sm:p-8">
                                <Image src="/QRmomo12.png" alt="Mã QR thanh toán MoMo" width={320} height={320} priority className="h-72 w-72 rounded-xl bg-white p-3 shadow-sm sm:h-80 sm:w-80" />
                            </div>
                            <p className="mt-4 text-center text-sm text-zinc-500">Quét mã QR bằng ứng dụng MoMo để thanh toán</p>
                            <div className="mx-auto mt-5 flex max-w-sm items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-center">
                                <Clock3 size={21} className="shrink-0 text-[#d41475]" />
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Thời gian thanh toán còn lại</p>
                                    <p className="font-mono text-2xl font-black leading-7 text-[#a50064]">{minutes}:{seconds}</p>
                                </div>
                            </div>
                            <p className="mx-auto mt-4 w-fit rounded-lg border border-pink-200 bg-pink-50 px-4 py-1.5 text-center text-sm font-semibold tracking-wide text-[#a50064] sm:text-base">10,000 VNĐ = 10,000 DCOIN</p>
                        </section>

                        <aside className="rounded-[28px] bg-[#24121f] p-5 text-white shadow-[0_18px_60px_rgba(36,18,31,0.18)] sm:p-7">
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-pink-300">Thông tin nhận tiền</p>
                            <h2 className="mt-2 text-2xl font-black">Chuyển khoản MoMo</h2>
                            <div className="mt-7 space-y-3">
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                    <p className="text-xs text-pink-200">Ngân hàng / ví</p>
                                    <p className="mt-1 font-bold">MOMO</p>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                    <p className="text-xs text-pink-200">Số tài khoản MoMo</p>
                                    <div className="mt-1 flex items-center justify-between gap-3">
                                        <p className="break-all font-mono text-lg font-bold">{MOMO_ACCOUNT}</p>
                                        <button type="button" onClick={() => copyValue(MOMO_ACCOUNT, 'account')} aria-label="Sao chép số tài khoản MoMo" className="shrink-0 rounded-xl p-2 text-pink-200 transition hover:bg-white/10 hover:text-white">
                                            {copied === 'account' ? <Check size={18} /> : <Copy size={18} />}
                                        </button>
                                    </div>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                    <p className="text-xs text-pink-200">Tên người nhận</p>
                                    <p className="mt-1 font-bold uppercase">{MOMO_RECIPIENT}</p>
                                </div>
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                    <p className="text-xs text-pink-200">Nội dung chuyển khoản</p>
                                    <div className="mt-1 flex items-center justify-between gap-3">
                                        <p className="break-all font-mono text-sm font-bold text-pink-100">{transferContent}</p>
                                        <button type="button" onClick={() => copyValue(transferContent, 'content')} aria-label="Sao chép nội dung chuyển khoản" className="shrink-0 rounded-xl p-2 text-pink-200 transition hover:bg-white/10 hover:text-white">
                                            {copied === 'content' ? <Check size={18} /> : <Copy size={18} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#d41475]/20 p-4 text-sm leading-6 text-pink-100">
                                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-pink-300" />
                                <p>Vui lòng chuyển khoản đúng thông tin và nội dung để hệ thống đối soát nhanh hơn.</p>
                            </div>
                            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div className="h-full rounded-full bg-[#d41475] transition-all duration-1000" style={{ width: `${progress}%` }} />
                            </div>
                            <p className="mt-3 text-center text-xs text-pink-200">Trang sẽ tự đóng khi hết thời gian thanh toán</p>
                        </aside>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    )
}

export default MomoTopUpPage