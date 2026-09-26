import { NextRequest, NextResponse } from 'next/server';
import { PayOS } from '@payos/node';
import dbConnect from '@/app/lib/mongodb';
import Topup from '@/lib/models/topup';
import User from '@/lib/models/webUser';

const payos = new PayOS({
  clientId: process.env.PAYOS_CLIENT_ID!,
  apiKey: process.env.PAYOS_API_KEY!,
  checksumKey: process.env.PAYOS_CHECKSUM_KEY!,
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderCode = searchParams.get('orderCode');

    if (!orderCode) {
      return NextResponse.json({ error: 'Missing orderCode' }, { status: 400 });
    }

    await dbConnect();

    // Kiểm tra status trong database trước
    const topup = await Topup.findOne({ orderCode });
    if (!topup) {
      return NextResponse.json({ error: 'Topup not found' }, { status: 404 });
    }

    // Nếu đã success rồi, không cần check PayOS nữa
    if (topup.status === 'success') {
      return NextResponse.json({ 
        amount: topup.amount, 
        status: 'success',
        fromWebhook: true 
      });
    }

    // PayPal được capture tại callback server-side, chỉ cần trả trạng thái đã lưu.
    if (topup.type === 'paypal') {
      return NextResponse.json({
        amount: topup.amount,
        status: topup.status,
        actualAmount: topup.amount,
        coin: Math.floor(topup.amount),
        fromDatabase: true,
      });
    }

    // Nếu chưa success, gọi PayOS để check status
    try {
      const paymentRequest = await payos.paymentRequests.get(Number(orderCode));
      
      console.log('PayOS Status Check:', { orderCode, paymentRequestStatus: paymentRequest.status });

      // Nếu PayOS trả về PAID nhưng database chưa update, update thủ công
      if (paymentRequest.status === 'PAID' && topup.status !== 'success') {
        topup.status = 'success';
        topup.payosData = paymentRequest;
        await topup.save();

        // Tính toán dựa trên phương thức
        let amountToAdd = topup.amount;
        if (topup.type === 'viettel-card') {
          // Thẻ cào Viettel: chỉ cộng 70% (phí 30%)
          amountToAdd = Math.floor(topup.amount * 0.7);
        }

        // Cộng tiền cho user (1 VNĐ = 1 coin)
        const user = await User.findOne({ uid: topup.userId });
        if (user) {
          const coinToAdd = Math.floor(amountToAdd);
          // Tính điểm tích lũy: 1 điểm = 1.000 VNĐ
          const pointsToAdd = Math.floor(amountToAdd / 1000);
          user.balance = (user.balance || 0) + coinToAdd;
          user.totalRecharged = (user.totalRecharged || 0) + topup.amount;
          user.points = (user.points || 0) + pointsToAdd;
          await user.save();
          console.log('Check-Status: Đã cộng tiền và điểm cho user', {
            uid: user.uid,
            balance: user.balance,
            coinToAdd,
            pointsToAdd,
            type: topup.type
          });
        }

        return NextResponse.json({ 
          amount: topup.amount, 
          actualAmount: amountToAdd, // Số tiền thực tế nhận được sau trừ phí
          coin: Math.floor(amountToAdd), // Coin dựa trên số tiền thực tế (1 VNĐ = 1 coin)
          status: 'success',
          fromPayOS: true,
          message: 'Updated from PayOS'
        });
      }

      // Nếu thanh toán thất bại
      if (paymentRequest.status === 'CANCELLED' || paymentRequest.status === 'FAILED') {
        topup.status = 'failed';
        await topup.save();
        return NextResponse.json({ 
          amount: topup.amount, 
          status: 'failed',
          fromPayOS: true
        });
      }

      // Vẫn đang pending
      return NextResponse.json({ 
        amount: topup.amount, 
        status: 'pending',
        fromPayOS: true
      });
    } catch (payosError) {
      console.error('PayOS API Error:', payosError);
      // Nếu gọi PayOS lỗi, vẫn trả về status từ DB
      return NextResponse.json({ 
        amount: topup.amount, 
        status: topup.status,
        fromDatabase: true,
        error: 'Could not reach PayOS, using database status'
      });
    }
  } catch (error) {
    console.error('Check Status Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
