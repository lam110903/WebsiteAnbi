import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import QuestionSeo from '@/lib/models/questionSeo';

export async function POST(request: Request) {
  try {
    await connectDB();
    const { question, answer } = await request.json();

    if (!question || !answer) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp cả câu hỏi và câu trả lời' },
        { status: 400 }
      );
    }

    const newQuestion = await QuestionSeo.create({ question, answer });
    return NextResponse.json(
      { message: 'Tạo câu hỏi thành công', data: newQuestion },
      { status: 201 }
    );
  } catch (error) {
    console.error('[api/admin/questionseo POST]', error);
    return NextResponse.json(
      { error: 'Lỗi khi tạo câu hỏi' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();
    const questions = await QuestionSeo.find().sort({ createdAt: -1 });
    return NextResponse.json({ questions });
  } catch (error) {
    console.error('[api/admin/questionseo GET]', error);
    return NextResponse.json(
      { error: 'Lỗi khi lấy danh sách câu hỏi' },
      { status: 500 }
    );
  }
}
