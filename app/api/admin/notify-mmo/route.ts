import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import mongoose from 'mongoose';

// Định nghĩa schema đơn giản cho thông báo MMO
const NotifySchema = new mongoose.Schema({
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const NotifyMMO = mongoose.models.NotifyMMO || mongoose.model('NotifyMMO', NotifySchema);

export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const notifies = await NotifyMMO.find().sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: notifies });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Lỗi server khi lấy danh sách.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const { text } = await request.json();
    if (!id || !text) return NextResponse.json({ success: false, error: 'Thiếu id hoặc text.' }, { status: 400 });
    const updated = await NotifyMMO.findByIdAndUpdate(id, { text }, { new: true });
    if (!updated) return NextResponse.json({ success: false, error: 'Không tìm thấy thông báo.' }, { status: 404 });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Lỗi server khi cập nhật.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Thiếu id.' }, { status: 400 });
    const deleted = await NotifyMMO.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ success: false, error: 'Không tìm thấy thông báo.' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Lỗi server khi xóa.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const { text } = await request.json();
    if (!text || typeof text !== 'string') {
      return NextResponse.json({ success: false, error: 'Thiếu nội dung thông báo.' }, { status: 400 });
    }
    const notify = await NotifyMMO.create({ text });
    return NextResponse.json({ success: true, data: notify });
  } catch (error) {
    console.error('Lỗi lưu thông báo MMO:', error);
    return NextResponse.json({ success: false, error: 'Lỗi server khi lưu thông báo.' }, { status: 500 });
  }
}
