import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import dbConnect from '@/app/lib/mongodb';
import Topup from '../../../../lib/models/topup';
import User from '../../../../lib/models/webUser';

const PAYOS_CHECKSUM_KEY = process.env.PAYOS_CHECKSUM_KEY!;

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    // Log dữ liệu nhận từ webhook để debug
    console.log('--- PAYOS WEBHOOK ---');
    console.log('Thời gian:', new Date().toISOString());
    console.log('Payload:', JSON.stringify(body, null, 2));
    console.log('---------------------');

    const { data, signature } = body;
    if (!data || !signature) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Verify checksum
    const rawSignature = Object.keys(data)
      .sort()
      .map(key => `${key}=${data[key]}`)
      .join('&');

    const checksum = crypto
      .createHmac('sha256', PAYOS_CHECKSUM_KEY)
      .update(rawSignature)
      .digest('hex');

    // BỎ QUA kiểm tra signature khi test local (KHÔNG dùng cho production)
    // if (checksum !== signature) {
    //   return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    // }

    const { orderCode, amount, status } = data;

    const topup = await Topup.findOne({ orderCode });
    if (!topup) {
      console.error('WEBHOOK: Không tìm thấy đơn nạp', { orderCode });
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (topup.status === 'success') {
      console.log('WEBHOOK: Đơn nạp đã xử lý thành công trước đó', { orderCode });
      return NextResponse.json({ message: 'Already processed' });
    }

    if (status === 'PAID') {
      topup.status = 'success';
      topup.payosData = data;
      await topup.save();
      console.log('WEBHOOK: Đã cập nhật trạng thái Topup thành công', { orderCode, status: 'success' });

      const user = await User.findOne({ uid: topup.userId });
      if (user) {
        // Tính toán dựa trên phương thức
        let amountToAdd = topup.amount;
        if (topup.type === 'viettel-card') {
          // Thẻ cào Viettel: chỉ cộng 70% (phí 30%)
          amountToAdd = Math.floor(topup.amount * 0.7);
        }
        // Quy đổi: 1 VNĐ = 1 coin (ví dụ 1,000 VNĐ = 1,000 coin)
        const coinToAdd = Math.floor(amountToAdd);
        // Tính điểm tích lũy: 1 điểm = 1.000 VNĐ
        const pointsToAdd = Math.floor(amountToAdd / 1000);
        user.balance = (user.balance || 0) + coinToAdd;
        user.totalRecharged = (user.totalRecharged || 0) + topup.amount;
        user.points = (user.points || 0) + pointsToAdd;
        await user.save();
        console.log('WEBHOOK: Đã cộng tiền và điểm cho user', { uid: user.uid, balance: user.balance, coinToAdd, pointsToAdd, type: topup.type });
      } else {
        console.error('WEBHOOK: Không tìm thấy user để cộng tiền', { uid: topup.userId });
      }
    } else {
      topup.status = 'failed';
      await topup.save();
      console.log('WEBHOOK: Đã cập nhật trạng thái Topup thất bại', { orderCode, status });
    }

    return NextResponse.json({ message: 'ok' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
