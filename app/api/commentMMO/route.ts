import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import CommentMMO from '@/lib/models/commentMMO';
import Product from '@/lib/models/product';
import { sendCommentMMOTelegramMessage } from '@/lib/telegram';

// GET: Lấy bình luận theo sản phẩm
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const url = new URL(req.url);
    const productId = url.searchParams.get('productId');

    if (!productId) {
      return NextResponse.json(
        { error: 'Thiếu productId' },
        { status: 400 }
      );
    }

    const comments = await CommentMMO.find({ productId })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json(comments);
  } catch (err) {
    console.error('[API/COMMENT-MMO] Lỗi GET:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// POST: Tạo bình luận mới
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { productId, userId, userName, userEmail, userAvatar, content, productName, rating } = body;
    const submittedCreatedAt = body.createdAt;

    // Validate
    if (!productId || !userId || !userName || !userEmail || !content) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    if (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      return NextResponse.json(
        { error: 'Số sao phải là số nguyên từ 1 đến 5' },
        { status: 400 }
      );
    }

    let createdAt: Date | undefined;
    if (submittedCreatedAt !== undefined) {
      if (typeof submittedCreatedAt !== 'string') {
        return NextResponse.json(
          { error: 'Ngày giờ không hợp lệ' },
          { status: 400 }
        );
      }

      createdAt = new Date(submittedCreatedAt);
      if (Number.isNaN(createdAt.getTime())) {
        return NextResponse.json(
          { error: 'Ngày giờ không hợp lệ' },
          { status: 400 }
        );
      }
    }

    // Nếu không có tên sản phẩm, lấy từ database
    let displayProductName = productName || null;
    
    if (!displayProductName) {
      try {
        console.log(`🔍 Fetching product name for ID: ${productId}`);
        const product = await Product.findById(productId).select('name').lean();
        if (product?.name) {
          displayProductName = product.name;
          console.log(`✅ Fetched product name: ${displayProductName}`);
        } else {
          console.warn(`⚠️ Product not found for ID: ${productId}`);
          displayProductName = productId;
        }
      } catch (error) {
        console.error(`❌ Error fetching product: ${error}`);
        displayProductName = productId;
      }
    }

    // Tạo bình luận mới
    const newComment = new CommentMMO({
      productId,
      productName: displayProductName,
      userId,
      userName,
      userEmail,
      userAvatar,
      content,
      ...(rating !== undefined && { rating }),
      isPurchased: typeof userId === 'string' && userId.startsWith('admin-'),
      ...(createdAt && { createdAt }),
      replies: [],
    });

    const savedComment = await newComment.save();

    // Gửi thông báo Telegram
    await sendCommentMMOTelegramMessage({
      userName,
      userEmail,
      productName: displayProductName,
      content
    });

    return NextResponse.json(
      { success: true, comment: savedComment },
      { status: 201 }
    );
  } catch (err) {
    console.error('[API/COMMENT-MMO] Lỗi POST:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// DELETE: Xóa bình luận
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const url = new URL(req.url);
    const commentId = url.searchParams.get('commentId');

    if (!commentId) {
      return NextResponse.json(
        { error: 'Thiếu commentId' },
        { status: 400 }
      );
    }

    const deleted = await CommentMMO.findByIdAndDelete(commentId);
    if (!deleted) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[API/COMMENT-MMO] Lỗi DELETE:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// PATCH: Cập nhật bình luận
export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { commentId, content } = body;

    if (!commentId || !content) {
      return NextResponse.json(
        { error: 'Thiếu commentId hoặc content' },
        { status: 400 }
      );
    }

    const updatedComment = await CommentMMO.findByIdAndUpdate(
      commentId,
      { content, isEdited: true },
      { new: true }
    );

    if (!updatedComment) {
      return NextResponse.json(
        { error: 'Không tìm thấy bình luận' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, comment: updatedComment });
  } catch (err) {
    console.error('[API/COMMENT-MMO] Lỗi PATCH:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
