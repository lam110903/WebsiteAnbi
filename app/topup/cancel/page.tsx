'use client'
import React from 'react'
import Link from 'next/link'
import Header from '@/app/components/layout/Header'
import Footer from '@/app/components/layout/Footer'

function CancelPage() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Header />
            <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
                <div style={{ textAlign: 'center', padding: 32, borderRadius: 12, boxShadow: '0 2px 16px #0001', background: '#fafbfc', maxWidth: 420 }}>
                    <svg width="64" height="64" fill="none" viewBox="0 0 24 24" style={{ marginBottom: 16 }}>
                        <circle cx="12" cy="12" r="12" fill="#ffeaea" />
                        <path d="M8 8l8 8M16 8l-8 8" stroke="#ff4d4f" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <h1 style={{ color: '#ff4d4f', fontSize: 28, marginBottom: 8 }}>Thanh toán đã bị hủy</h1>
                    <p style={{ color: '#555', marginBottom: 16 }}>Bạn đã hủy giao dịch hoặc giao dịch không thành công.<br />Nếu cần hỗ trợ, vui lòng liên hệ hotline hoặc thử lại.</p>
                    <Link href="/topup" style={{ color: '#0070f3', textDecoration: 'underline', fontWeight: 500 }}>Quay lại trang nạp tiền</Link>
                </div>
            </main>
            <Footer />
        </div>
    )
}
export default CancelPage