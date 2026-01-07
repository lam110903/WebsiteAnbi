import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, content, createdAt, email, photoURL, productId } = body;
    if (!name || !content || !createdAt || !productId) {
      return NextResponse.json({ error: 'Thiếu thông tin' }, { status: 400 });
    }
    const db = await connectDB();
    if (!db.connection || !db.connection.db) {
      return NextResponse.json({ error: 'Không thể kết nối database' }, { status: 500 });
    }
    const result = await db.connection.db.collection('ask_questions').insertOne({ name, content, createdAt, email, photoURL, productId });
    return NextResponse.json({ success: true, id: result.insertedId });
  } catch {
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const productId = req.nextUrl.searchParams.get('productId');
    console.log('[API/ASK] Nhận GET với productId:', productId);
    if (!productId) {
      return NextResponse.json({ error: 'Thiếu productId' }, { status: 400 });
    }
    const db = await connectDB();
    if (!db.connection || !db.connection.db) {
      return NextResponse.json({ error: 'Không thể kết nối database' }, { status: 500 });
    }
    const questions = await db.connection.db.collection('ask_questions')
      .find({ productId })
      .sort({ createdAt: -1 })
      .toArray();
    console.log('[API/ASK] Trả về', questions.length, 'bình luận:', questions.map(q => ({ _id: q._id, email: q.email, productId: q.productId, name: q.name })));
    return NextResponse.json(questions);
  } catch (err) {
    console.error('[API/ASK] Lỗi server:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
