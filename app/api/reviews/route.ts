import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Review from '@/lib/models/review';

export async function GET() {
  try {
    await connectDB();
    const reviews = await Review.find().sort({ createdAt: -1 });
    console.log('reviews:', reviews); // Log để kiểm tra dữ liệu trả về
    return NextResponse.json({ reviews });
  } catch (error) {
    return NextResponse.json({ error: 'Lỗi server.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { productId, productName, rating, comment, images, email, displayName, photoURL } = await req.json();
    // Basic validation: require rating, comment and email; accept either productId OR productName
    if (!rating || !comment || !email || (!productId && !productName)) {
      console.warn('Invalid review submission', { productId, productName, rating, comment, email });
      return NextResponse.json({ error: 'Thiếu thông tin bắt buộc để gửi đánh giá.' }, { status: 400 });
    }
    await connectDB();
    try {
      const review = await Review.create({
        productId,
        productName,
        rating,
        comment,
        images: images || [],
        email,
        displayName,
        photoURL,
      });
      return NextResponse.json({ success: true, review });
    } catch (createErr) {
      console.error('Error creating review:', createErr);
      return NextResponse.json({ error: 'Lỗi khi lưu đánh giá.' }, { status: 500 });
    }
  } catch (error) {
    console.error('reviews POST handler error:', error);
    return NextResponse.json({ error: 'Lỗi server.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 });
  await connectDB();
  const deleted = await Review.findByIdAndDelete(id);
  if (!deleted) return NextResponse.json({ error: 'Không tìm thấy review' }, { status: 404 });
  return NextResponse.json({ success: true });
}
