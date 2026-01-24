import { NextRequest, NextResponse } from 'next/server'
import { PayOS } from '@payos/node'

const payos = new PayOS({
  clientId: process.env.PAYOS_CLIENT_ID!,
  apiKey: process.env.PAYOS_API_KEY!,
  checksumKey: process.env.PAYOS_CHECKSUM_KEY!,
})

export async function POST(req: NextRequest) {
  try {
    const { amount, userId } = await req.json()
    const orderCode = Date.now()
    // Cắt description tối đa 25 ký tự theo yêu cầu PayOS
    const description = `Nạp Dcoin cho user ${userId}`.slice(0, 25);
    const paymentLink = await payos.paymentRequests.create({
      orderCode,
      amount: Number(amount),
      description,
      returnUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/topup/confirm`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/topup/cancel`,
    })
    return NextResponse.json({ payUrl: paymentLink.checkoutUrl })
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Internal server error'
    console.error('PayOS ERROR:', err)
    return NextResponse.json({ error: errorMsg }, { status: 500 })
  }
}
