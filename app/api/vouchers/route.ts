export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { id, ...updateData } = body;
    if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
    await Voucher.updateOne({ _id: new ObjectId(id) }, { $set: { ...updateData, updatedAt: new Date() } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error instanceof Error ? error.message : 'Unknown error') }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import Voucher from '@/lib/models/voucher';
import type { Document } from 'mongoose';

interface VoucherDoc extends Document {
  usedAccounts?: string[];
  toObject: () => Record<string, unknown> & { usedAccounts?: string[] };
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const voucher = await Voucher.create({
      ...body,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    // voucher có thể là object hoặc array nếu dùng insertMany, nhưng ở đây là create 1 object
    const vObj = voucher as unknown;
    const id = vObj && typeof vObj === 'object' && vObj !== null && '_id' in vObj ? (vObj as { _id: string })._id : undefined;
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error instanceof Error ? error.message : 'Unknown error') }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    if (code) {
      // Tìm voucher theo mã code
      const voucher = await Voucher.findOne({ code });
      if (!voucher) return NextResponse.json({ success: false, error: 'Voucher not found' }, { status: 404 });
      // Thêm số lượt dùng và danh sách tài khoản đã dùng
      const usedAccounts = Array.isArray(voucher.usedAccounts) ? voucher.usedAccounts : [];
      const usedCount = usedAccounts.length;
      return NextResponse.json({ success: true, voucher: { ...voucher.toObject(), usedCount, usedAccounts } });
    }
    // Nếu không có code, trả về toàn bộ danh sách
    const data = await Voucher.find({}).sort({ createdAt: -1 });
    // Thêm số lượt dùng và danh sách tài khoản đã dùng cho từng voucher
    const dataWithUsage = data.map((v: VoucherDoc) => {
      const usedAccounts = Array.isArray(v.usedAccounts) ? v.usedAccounts : [];
      const usedCount = usedAccounts.length;
      return { ...v.toObject(), usedCount, usedAccounts };
    });
    return NextResponse.json({ success: true, data: dataWithUsage });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error instanceof Error ? error.message : 'Unknown error') }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const { id } = await req.json();
    if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
    await Voucher.deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error instanceof Error ? error.message : 'Unknown error') }, { status: 500 });
  }
}
