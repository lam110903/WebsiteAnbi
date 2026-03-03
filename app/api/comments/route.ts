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

// PATCH: Lưu phản hồi admin cho bình luận (hỗ trợ nhiều phản hồi)
export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, parentReplyId, reply } = body;
    
    console.log('[API/COMMENTS] PATCH request received:', { commentId, parentReplyId, reply });
    
    if (!commentId || !reply || !reply.message) {
      return NextResponse.json({ error: 'Thiếu thông tin phản hồi' }, { status: 400 });
    }
    
    // First, check if document exists and its current state
    const existing = await AskQuestionModel.findById(commentId);
    console.log('[API/COMMENTS] Existing document adminReplies:', existing?.adminReplies);
    
    const newAdminReply = {
      content: reply.message,
      createdAt: reply.repliedAt || new Date().toISOString(),
      ...(parentReplyId && { parentReplyId }) // Add parentReplyId if provided (for nested replies)
    };
    
    // Use $push to add to array, or $set if array doesn't exist
    let updated = await AskQuestionModel.findByIdAndUpdate(
      commentId,
      {
        $push: {
          adminReplies: newAdminReply
        }
      },
      { new: true }
    );
    
    // If $push didn't work (array doesn't exist), try to initialize and set
    if (!updated || !updated.adminReplies) {
      console.log('[API/COMMENTS] $push failed or array not created, trying $set');
      updated = await AskQuestionModel.findByIdAndUpdate(
        commentId,
        {
          $set: {
            adminReplies: [newAdminReply]
          }
        },
        { new: true }
      );
    }
    
    if (!updated) {
      console.log('[API/COMMENTS] Comment not found:', commentId);
      return NextResponse.json({ error: 'Không tìm thấy bình luận' }, { status: 404 });
    }
    
    console.log('[API/COMMENTS] Updated document:', {
      commentId,
      adminReplies: updated.adminReplies,
      adminRepliesLength: updated.adminReplies?.length
    });
    
    // Return the full updated document
    const responseData = updated.toObject ? updated.toObject() : updated;
    console.log('[API/COMMENTS] Returning response:', responseData);
    
    return NextResponse.json({ 
      success: true, 
      updated: responseData
    });
  } catch (err) {
    console.error('[API/COMMENTS] Lỗi PATCH:', err);
    return NextResponse.json({ 
      error: 'Lỗi server: ' + (err instanceof Error ? err.message : 'Unknown error') 
    }, { status: 500 });
  }
}
