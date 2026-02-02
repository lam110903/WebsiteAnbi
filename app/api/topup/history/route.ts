import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/app/lib/mongodb';
import Topup from '@/lib/models/topup';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search'); // search by orderCode or status
    const skip = (page - 1) * limit;

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    // Build filter
    const filter: { userId: string; $or?: Array<{ [key: string]: { $regex: string; $options: string } }> } = { userId };
    
    // Add search filter
    if (search) {
      filter.$or = [
        { orderCode: { $regex: search, $options: 'i' } },
        { status: { $regex: search, $options: 'i' } },
      ];
    }

    // Lấy lịch sử giao dịch với pagination
    const topups = await Topup.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Topup.countDocuments(filter);

    // Format dữ liệu để hiển thị
    const transactions = topups.map(topup => ({
      _id: topup._id,
      orderCode: topup.orderCode,
      amount: topup.amount,
      status: topup.status,
      type: topup.type || 'payos',
      createdAt: topup.createdAt,
      updatedAt: topup.updatedAt,
      // Tính coin nhận được (1,000 VND = 1 coin)
      coin: Math.floor(topup.amount / 1000),
    }));

    return NextResponse.json({ 
      success: true, 
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      }
    });
  } catch (error) {
    console.error('History error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
