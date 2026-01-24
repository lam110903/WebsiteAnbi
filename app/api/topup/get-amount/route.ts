import { NextRequest, NextResponse } from 'next/server';
import Topup from '@/lib/models/topup';
import dbConnect from '@/app/lib/mongodb';

export async function GET(req: NextRequest) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const orderCode = searchParams.get('orderCode');
  if (!orderCode) {
    return NextResponse.json({ error: 'Missing orderCode' }, { status: 400 });
  }
  const topup = await Topup.findOne({ orderCode });
  if (!topup) {
    return NextResponse.json({ error: 'Topup not found' }, { status: 404 });
  }
  return NextResponse.json({ amount: topup.amount, status: topup.status });
}
