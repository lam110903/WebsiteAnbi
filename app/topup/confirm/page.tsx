'use client'
import React, { useEffect, useState } from 'react'
import Header from '@/app/components/layout/Header'
import Footer from '@/app/components/layout/Footer'
import { useSession } from 'next-auth/react'
import Link from 'next/link'


function getOrderCodeFromUrl() {
    if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search)
        return params.get('orderCode') || ''
    }
    return ''
}


function ConfirmPage() {
    const [amount, setAmount] = useState(0)
    const [coin, setCoin] = useState(0)
    const [user, setUser] = useState<{ balance: number; points: number } | null>(null)
    const [status, setStatus] = useState<string>('pending')
    const { data: session } = useSession()
    const userId = session?.user?.id
    const [loading, setLoading] = useState(true)
    useEffect(() => {
        let timeout: NodeJS.Timeout | undefined
        let pollCount = 0
        const maxPolls = 30 // Tối đa 2 phút (30 * 4s)
        const orderCode = getOrderCodeFromUrl()
        if (!orderCode) {
            setLoading(false)
            return
        }
        const fetchTopup = () => {
            // Thử check-status trước (kết nối PayOS), nếu fail thì fallback sang get-amount
            fetch(`/api/topup/check-status?orderCode=${orderCode}`)
                .then(res => res.json())
                .then(data => {
                    setAmount(data.amount || 0)
                    // Sử dụng actualAmount nếu có (đã trừ phí), nếu không thì tính từ amount
                    const actualAmount = data.actualAmount || data.amount || 0;
                    // Convert using 1 VND -> 1 coin (e.g. 1,000 VND => 1,000 coin)
                    setCoin(data.coin ?? Math.floor(actualAmount))
                    setStatus(data.status || 'pending')
                    setLoading(false)

                    console.log('Confirm Page - Status Check:', {
                        orderCode,
                        status: data.status,
                        amount: data.amount,
                        actualAmount: data.actualAmount,
                        coin: data.coin,
                        from: data.fromPayOS ? 'PayOS' : data.fromWebhook ? 'Webhook' : 'Database',
                        pollCount
                    });

                    if (data.status === 'success' && userId) {
                        fetch(`/api/user/${userId}`)
                            .then(res => res.json())
                            .then(data => setUser(data))
                            .catch(err => console.error('Failed to fetch user:', err))
                    }

                    if (data.status !== 'success' && pollCount < maxPolls) {
                        pollCount++
                        timeout = setTimeout(fetchTopup, 4000)
                    } else if (pollCount >= maxPolls) {
                        console.warn('Max polls reached, stopping polling')
                    }
                })
                .catch(err => {
                    console.error('Fetch error:', err)
                    setLoading(false)
                })
        }
        fetchTopup()
        return () => { if (timeout) clearTimeout(timeout) }
    }, [userId])

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Header />
            <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
                <div style={{ textAlign: 'center', padding: 32, borderRadius: 12, boxShadow: '0 2px 16px #0001', background: '#f6fff6', maxWidth: 420 }}>
                    <svg width="64" height="64" fill="none" viewBox="0 0 24 24" style={{ marginBottom: 16 }}>
                        <circle cx="12" cy="12" r="12" fill="#e6ffed" />
                        <path d="M7 13l3 3 7-7" stroke="#52c41a" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <h1 style={{ color: '#52c41a', fontSize: 28, marginBottom: 8 }}>
                        {status === 'success' ? 'Nạp tiền thành công!' : 'Đang xử lý nạp tiền...'}
                    </h1>
                    {loading ? (
                        <p style={{ color: '#333', marginBottom: 16 }}>Đang kiểm tra số tiền nạp...</p>
                    ) : status === 'success' ? (
                        <p style={{ color: '#333', marginBottom: 16 }}>Bạn đã nạp thành công <b>{amount.toLocaleString()} VND</b>.<br />Số coin nhận được: <b>{coin}</b> coin</p>
                    ) : (
                        <p style={{ color: '#333', marginBottom: 16 }}>Giao dịch đang được xử lý, vui lòng chờ vài giây...</p>
                    )}
                    {user && (
                        <div style={{ color: '#333', marginBottom: 16 }}>
                            Số dư mới: <b>{user.balance.toLocaleString()} coin</b><br />
                            Tổng coin hiện có: <b>{user.points}</b>
                        </div>
                    )}
                    <Link href="/user/account" style={{ color: '#0070f3', textDecoration: 'underline', fontWeight: 500 }}>Xem tài khoản</Link>
                </div>
            </main>
            <Footer />
        </div>
    )
}
export default ConfirmPage