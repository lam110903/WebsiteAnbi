import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import QuestionSeo from '@/lib/models/questionSeo';
import { Types } from 'mongoose';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { question, answer } = await request.json();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'ID không hợp lệ' },
        { status: 400 }
      );
    }

    if (!question || !answer) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp cả câu hỏi và câu trả lời' },
        { status: 400 }
      );
    }

    const updatedQuestion = await QuestionSeo.findByIdAndUpdate(
      id,
      { question, answer, updatedAt: new Date() },
      { new: true }
    );

    if (!updatedQuestion) {
      return NextResponse.json(
        { error: 'Không tìm thấy câu hỏi' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: 'Cập nhật thành công', data: updatedQuestion }
    );
  } catch (error) {
    console.error('[api/admin/questionseo/[id] PUT]', error);
    return NextResponse.json(
      { error: 'Lỗi khi cập nhật câu hỏi' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'ID không hợp lệ' },
        { status: 400 }
      );
    }

    const deletedQuestion = await QuestionSeo.findByIdAndDelete(id);

    if (!deletedQuestion) {
      return NextResponse.json(
        { error: 'Không tìm thấy câu hỏi' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: 'Xóa thành công', data: deletedQuestion }
    );
  } catch (error) {
    console.error('[api/admin/questionseo/[id] DELETE]', error);
    return NextResponse.json(
      { error: 'Lỗi khi xóa câu hỏi' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: 'ID không hợp lệ' },
        { status: 400 }
      );
    }

    const question = await QuestionSeo.findById(id);

    if (!question) {
      return NextResponse.json(
        { error: 'Không tìm thấy câu hỏi' },
        { status: 404 }
      );
    }

    return NextResponse.json({ question });
  } catch (error) {
    console.error('[api/admin/questionseo/[id] GET]', error);
    return NextResponse.json(
      { error: 'Lỗi khi lấy chi tiết câu hỏi' },
      { status: 500 }
    );
  }
}
