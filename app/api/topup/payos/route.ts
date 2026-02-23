import { NextRequest, NextResponse } from 'next/server'
import { PayOS } from '@payos/node'

const payos = new PayOS({
  clientId: process.env.PAYOS_CLIENT_ID!,
  apiKey: process.env.PAYOS_API_KEY!,
  checksumKey: process.env.PAYOS_CHECKSUM_KEY!,
})

export async function POST(req: NextRequest) {
  try {
    const { amount, userId, orderCode: clientOrderCode, email, method } = await req.json();
    const orderCode = clientOrderCode || Date.now();
    // Log thông tin trước khi kết nối DB
    console.log('PayOS API: chuẩn bị kết nối DB', { orderCode, userId, amount, email });
    const dbConnect = (await import('@/app/lib/mongodb')).default;
    const Topup = (await import('@/lib/models/topup')).default;
    await dbConnect();
    console.log('PayOS API: đã kết nối DB, chuẩn bị lưu Topup');
    try {
      const topup = await Topup.create({ 
        orderCode, 
        userId, 
        amount: Number(amount), 
        status: 'pending',
        email: email || '', // Lưu email nếu có
        type: method || 'payos'
      });
      console.log('PayOS API: Đã lưu Topup thành công', topup);
    } catch (err) {
      console.error('PayOS API: Lỗi khi lưu Topup', err);
      return NextResponse.json({ error: 'Lỗi khi lưu đơn nạp', detail: err }, { status: 500 });
    }

    // Cắt description tối đa 25 ký tự theo yêu cầu PayOS
    const description = `Nạp Dcoin cho user ${userId}`.slice(0, 25);
    const paymentLink = await payos.paymentRequests.create({
      orderCode,
      amount: Number(amount),
      description,
      returnUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/topup/confirm?orderCode=${orderCode}`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/topup/cancel?orderCode=${orderCode}`,
    });
    return NextResponse.json({ payUrl: paymentLink.checkoutUrl });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Internal server error';
    console.error('PayOS ERROR:', err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
