import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import Topup from '@/lib/models/topup';
import User from '@/lib/models/webUser';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status'); // filter by status
    const search = searchParams.get('search'); // search by email, orderCode, userId
    const skip = (page - 1) * limit;

    // Build filter
    const filter: { status?: string; $or?: Array<{ [key: string]: { $regex: string; $options: string } }> } = {};
    if (status) {
      filter.status = status;
    }

    // Add search filter
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { orderCode: { $regex: search, $options: 'i' } },
        { userId: { $regex: search, $options: 'i' } },
      ];
    }

    // Lấy lịch sử giao dịch với pagination
    const topups = await Topup.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Enriched data với thông tin user (email)
    const enrichedData = await Promise.all(
      topups.map(async (topup) => {
        const user = await User.findOne({ uid: topup.userId }).lean();
        
        // Tính coin dựa trên phương thức
        let actualAmount = topup.amount;
        if (topup.type === 'viettel-card') {
          // Thẻ cào Viettel: chỉ nhận 70% (trừ phí 30%)
          actualAmount = Math.floor(topup.amount * 0.7);
        }
        // Quy đổi: 1 VNĐ = 1 coin
        const coin = Math.floor(actualAmount);
        
        return {
          _id: topup._id,
          userId: topup.userId,
          email: user?.email || topup.email || 'N/A',
          orderCode: topup.orderCode,
          amount: topup.amount,
          actualAmount: actualAmount,
          status: topup.status,
          type: topup.type || 'payos',
          coin: coin,
          createdAt: topup.createdAt,
          updatedAt: topup.updatedAt,
        };
      })
    );

    // Get total count
    const total = await Topup.countDocuments(filter);

    return NextResponse.json({
      success: true,
      data: enrichedData,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Admin history error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
