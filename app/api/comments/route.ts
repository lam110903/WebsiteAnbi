// DELETE: Xóa bình luận theo commentId
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const url = new URL(req.url);
    const commentId = url.searchParams.get('commentId');
    if (!commentId) {
      return NextResponse.json({ error: 'Thiếu commentId' }, { status: 400 });
    }
    const deleted = await AskQuestionModel.findByIdAndDelete(commentId);
    if (!deleted) {
      return NextResponse.json({ error: 'Không tìm thấy bình luận' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API/COMMENTS] Lỗi DELETE:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
// PATCH: Lưu phản hồi admin cho bình luận
export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, reply } = body;
    if (!commentId || !reply || !reply.message) {
      return NextResponse.json({ error: 'Thiếu thông tin phản hồi' }, { status: 400 });
    }
    // Cập nhật trường adminReply cho bình luận
    const updated = await AskQuestionModel.findByIdAndUpdate(
      commentId,
      {
        $set: {
          adminReply: {
            content: reply.message,
            createdAt: reply.repliedAt || new Date().toISOString()
          }
        }
      },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy bình luận' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API/COMMENTS] Lỗi PATCH:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AskQuestionModel from '@/lib/models/askQuestion';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    // Lấy tất cả bình luận, có thể thêm filter nếu cần
    const comments = await AskQuestionModel.find().sort({ createdAt: -1 });
    return NextResponse.json(comments);
  } catch (err) {
    console.error('[API/COMMENTS] Lỗi GET:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
