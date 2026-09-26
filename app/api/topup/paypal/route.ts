import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Topup from '@/lib/models/topup';

const getPayPalBaseUrl = () =>
  process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_SECRET_KEY;
  if (!clientId || !clientSecret) throw new Error('Thiếu cấu hình PayPal');

  const response = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!response.ok) throw new Error('Không thể xác thực với PayPal');
  const data = await response.json() as { access_token: string };
  return data.access_token;
}

export async function POST(req: NextRequest) {
  try {
    const { amount, userId, email } = await req.json() as {
      amount?: number | string;
      userId?: string;
      email?: string;
    };
    const amountVnd = Number(amount);
    const usdVndRate = Number(process.env.PAYPAL_USD_VND_RATE || 25000);

    if (!userId || !Number.isInteger(amountVnd) || amountVnd <= 0 || !Number.isFinite(usdVndRate) || usdVndRate <= 0) {
      return NextResponse.json({ error: 'Thông tin nạp tiền không hợp lệ' }, { status: 400 });
    }

    const amountUsd = (amountVnd / usdVndRate).toFixed(2);
    if (Number(amountUsd) < 0.01) {
      return NextResponse.json({ error: 'Số tiền tối thiểu để thanh toán PayPal là 0,01 USD' }, { status: 400 });
    }

    const orderCode = `PP${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const token = await getPayPalAccessToken();
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
    const paypalResponse = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: orderCode,
          custom_id: orderCode,
          amount: { currency_code: 'USD', value: amountUsd },
        }],
        application_context: {
          user_action: 'PAY_NOW',
          return_url: `${baseUrl}/api/topup/paypal/capture`,
          cancel_url: `${baseUrl}/topup/cancel`,
        },
      }),
    });

    const paypalData = await paypalResponse.json() as {
      id?: string;
      links?: Array<{ rel: string; href: string }>;
    };
    if (!paypalResponse.ok || !paypalData.id) {
      return NextResponse.json({ error: 'Không thể tạo giao dịch PayPal' }, { status: 502 });
    }

    await dbConnect();
    await Topup.create({
      orderCode,
      paypalOrderId: paypalData.id,
      paypalData,
      userId,
      amount: amountVnd,
      email: email || '',
      type: 'paypal',
      status: 'pending',
    });

    const approvalUrl = paypalData.links?.find(link => link.rel === 'approve')?.href;
    if (!approvalUrl) return NextResponse.json({ error: 'PayPal không trả về link thanh toán' }, { status: 502 });
    return NextResponse.json({ payUrl: approvalUrl });
  } catch (error) {
    console.error('PayPal create order error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Lỗi PayPal' }, { status: 500 });
  }
}