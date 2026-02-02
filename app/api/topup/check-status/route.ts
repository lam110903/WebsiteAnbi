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

    // Nếu chưa success, gọi PayOS để check status
    try {
      const paymentRequest = await payos.paymentRequests.get(Number(orderCode));
      
      console.log('PayOS Status Check:', { orderCode, paymentRequestStatus: paymentRequest.status });

      // Nếu PayOS trả về PAID nhưng database chưa update, update thủ công
      if (paymentRequest.status === 'PAID' && topup.status !== 'success') {
        topup.status = 'success';
        topup.payosData = paymentRequest;
        await topup.save();

        // Cộng tiền cho user
        const user = await User.findOne({ uid: topup.userId });
        if (user) {
          // Tính toán dựa trên phương thức
          let amountToAdd = topup.amount;
          if (topup.type === 'viettel-card') {
            // Thẻ cào Viettel: chỉ cộng 70% (phí 30%)
            amountToAdd = Math.floor(topup.amount * 0.7);
          }
          const dcoin = Math.floor(amountToAdd / 1000);
          user.balance = (user.balance || 0) + amountToAdd;
          user.totalRecharged = (user.totalRecharged || 0) + topup.amount;
          await user.save();
          console.log('Check-Status: Đã cộng tiền cho user', { 
            uid: user.uid, 
            balance: user.balance,
            amountToAdd,
            type: topup.type
          });
        }

        return NextResponse.json({ 
          amount: topup.amount, 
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
