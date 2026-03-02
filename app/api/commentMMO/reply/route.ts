import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import CommentMMO from '@/lib/models/commentMMO';
import Product from '@/lib/models/product';
import { sendCommentMMOTelegramMessage } from '@/lib/telegram';

// POST: Thêm trả lời vào bình luận
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, userId, userName, userAvatar, content } = body;

    if (!commentId || !userId || !userName || !content) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    // Lấy comment gốc để có thông tin sản phẩm
    const comment = await CommentMMO.findById(commentId);
    if (!comment) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    // Thêm reply vào comment
    const updatedComment = await CommentMMO.findByIdAndUpdate(
      commentId,
      {
        $push: {
          replies: {
            userId,
            userName,
            userAvatar,
            content,
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!updatedComment) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    // Lấy tên sản phẩm từ comment hoặc từ database
    let displayProductName = comment.productName;
    
    // Nếu productName trông như ID (24 ký tự hex), hoặc không có, hãy lấy từ database
    if (!displayProductName || /^[0-9a-f]{24}$/i.test(displayProductName)) {
      try {
        console.log(`🔍 Fetching product name for ID: ${comment.productId}`);
        const product = await Product.findById(comment.productId).select('name').lean();
        if (product?.name) {
          displayProductName = product.name;
          console.log(`✅ Fetched product name: ${displayProductName}`);
        } else {
          console.warn(`⚠️ Product not found for ID: ${comment.productId}`);
          displayProductName = comment.productId;
        }
      } catch (error) {
        console.error(`❌ Error fetching product: ${error}`);
        displayProductName = comment.productId;
      }
    }

    // Gửi thông báo Telegram (với đánh dấu là reply)
    await sendCommentMMOTelegramMessage({
      userName: `↳ ${userName}`,
      userEmail: 'Trả lời',
      productName: displayProductName,
      content
    });

    return NextResponse.json(
      { success: true, comment: updatedComment },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API/COMMENT-MMO/REPLY] Lỗi POST:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// DELETE: Xóa trả lời khỏi bình luận
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, replyId } = body;

    if (!commentId || !replyId) {
      return NextResponse.json(
        { error: 'Thiếu commentId hoặc replyId' },
        { status: 400 }
      );
    }

    const updatedComment = await CommentMMO.findByIdAndUpdate(
      commentId,
      {
        $pull: {
          replies: { _id: replyId },
        },
      },
      { new: true }
    );

    if (!updatedComment) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API/COMMENT-MMO/REPLY] Lỗi DELETE:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// PATCH: Cập nhật trả lời
export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, replyId, content } = body;

    if (!commentId || !replyId || !content) {
      return NextResponse.json(
        { error: 'Thiếu commentId, replyId hoặc content' },
        { status: 400 }
      );
    }

    const updatedComment = await CommentMMO.findByIdAndUpdate(
      commentId,
      {
        $set: {
          'replies.$[elem].content': content,
          'replies.$[elem].isEdited': true,
        },
      },
      {
        arrayFilters: [{ 'elem._id': replyId }],
        new: true,
      }
    );

    if (!updatedComment) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, comment: updatedComment },
      { status: 200 }
    );
  } catch (err) {
    console.error('[API/COMMENT-MMO/REPLY] Lỗi PATCH:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
