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
    console.log('API get-amount: Không tìm thấy đơn nạp', { orderCode });
    return NextResponse.json({ error: 'Topup not found' }, { status: 404 });
  }
  // Log chi tiết trạng thái đơn nạp và dữ liệu PayOS
  console.log('API get-amount:', {
    orderCode,
    status: topup.status,
    amount: topup.amount,
    payosData: topup.payosData
  });
  // Nếu trạng thái là success hoặc PAID từ payosData thì trả về số tiền
  if (topup.status === 'success' || (topup.payosData && topup.payosData.status === 'PAID')) {
    return NextResponse.json({ amount: topup.amount, status: 'success' });
  } else {
    return NextResponse.json({ amount: 0, status: topup.status });
  }
}
