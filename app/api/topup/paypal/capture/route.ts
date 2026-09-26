import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Topup from '@/lib/models/topup';
import User from '@/lib/models/webUser';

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

export async function GET(req: NextRequest) {
  const cancelUrl = new URL('/topup/cancel', req.url);
  try {
    const paypalOrderId = new URL(req.url).searchParams.get('token');
    if (!paypalOrderId) return NextResponse.redirect(cancelUrl);

    await dbConnect();
    const topup = await Topup.findOne({ paypalOrderId });
    if (!topup) return NextResponse.redirect(cancelUrl);
    if (topup.status === 'success') {
      return NextResponse.redirect(new URL(`/topup/confirm?orderCode=${topup.orderCode}`, req.url));
    }

    const token = await getPayPalAccessToken();
    const captureResponse = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders/${paypalOrderId}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const paypalData = await captureResponse.json();
    if (!captureResponse.ok || paypalData.status !== 'COMPLETED') {
      await Topup.updateOne({ _id: topup._id, status: 'pending' }, { $set: { status: 'failed', paypalData } });
      return NextResponse.redirect(cancelUrl);
    }

    const processedTopup = await Topup.findOneAndUpdate(
      { _id: topup._id, status: 'pending' },
      { $set: { status: 'success', paypalData, updatedAt: new Date() } },
      { new: true },
    );
    if (processedTopup) {
      const user = await User.findOne({ uid: processedTopup.userId });
      if (user) {
        user.balance = (user.balance || 0) + Math.floor(processedTopup.amount);
        user.totalRecharged = (user.totalRecharged || 0) + processedTopup.amount;
        user.points = (user.points || 0) + Math.floor(processedTopup.amount / 1000);
        await user.save();
      }
    }

    return NextResponse.redirect(new URL(`/topup/confirm?orderCode=${topup.orderCode}`, req.url));
  } catch (error) {
    console.error('PayPal capture error:', error);
    return NextResponse.redirect(cancelUrl);
  }
}