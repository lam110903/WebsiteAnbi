import { NextRequest, NextResponse } from 'next/server';
import { PayOS } from '@payos/node';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';

const payos = new PayOS({
  clientId: process.env.PAYOS_CLIENT_ID!,
  apiKey: process.env.PAYOS_API_KEY!,
  checksumKey: process.env.PAYOS_CHECKSUM_KEY!,
});

export async function POST(req: NextRequest) {
  try {
    const { amount, orderCode } = await req.json();
    if (!amount) {
      return NextResponse.json({ error: 'Missing amount' }, { status: 400 });
    }
    // orderCode: luôn ép về string để lấy 6 ký tự cuối
    // orderCode gửi lên PayOS phải là số nguyên dương
    const payosOrderCode = Number(orderCode);
    if (!payosOrderCode || isNaN(payosOrderCode) || payosOrderCode <= 0 || payosOrderCode > 9007199254740991) {
      return NextResponse.json({ error: 'Invalid orderCode' }, { status: 400 });
    }
    // Lấy order từ DB để lấy mã _id (ObjectId)
    await dbConnect();
    const order = await Order.findOneAndUpdate({ orderCode: payosOrderCode }, { paymentMethod: 'bank' });
    let adminOrderCode = '';
    if (order && order._id) {
      adminOrderCode = String(order._id).slice(-6).toUpperCase();
    } else {
      adminOrderCode = String(orderCode).slice(-6).toUpperCase(); // fallback
    }

    // Cập nhật paymentMethod thành 'bank' trực tiếp vào DB
    if (orderCode) {
      await dbConnect();
      await Order.findOneAndUpdate({ orderCode: payosOrderCode }, { paymentMethod: 'bank' });
    }
    const safeDescription = `Thanh toán ${adminOrderCode}`;
    // Truyền orderId (mã đơn hàng gốc) về returnUrl để checkout lấy thông tin đơn
    const orderIdParam = orderCode && typeof orderCode === 'string' ? orderCode : String(orderCode);
    const paymentLink = await payos.paymentRequests.create({
      orderCode: payosOrderCode,
      amount: Number(amount),
      description: safeDescription,
      returnUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/cart/checkout?orderId=${orderIdParam}&method=bank`,
      cancelUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/cart/fail`,
    });
    return NextResponse.json({ payUrl: paymentLink.checkoutUrl });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Internal server error';
    console.error('PayOS ERROR:', err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
