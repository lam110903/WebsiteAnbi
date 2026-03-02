import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import CommentMMO from '@/lib/models/commentMMO';
import ProductMMO from '@/lib/models/productMMO';

// GET: Lấy tất cả bình luận (cho admin)
export async function GET() {
  try {
    await connectDB();

    const comments = await CommentMMO.find()
      .sort({ createdAt: -1 })
      .lean();

    // Lấy thông tin sản phẩm cho mỗi bình luận
    const commentsWithProducts = await Promise.all(
      comments.map(async (comment) => {
        try {
          const product = await ProductMMO.findById(comment.productId).lean();
          return {
            ...comment,
            productName: product?.name || 'Sản phẩm không tồn tại',
          };
        } catch {
          return {
            ...comment,
            productName: 'Không tìm thấy sản phẩm',
          };
        }
      })
    );

    return NextResponse.json(commentsWithProducts);
  } catch {
    console.error('[API/COMMENT-ADMIN] Lỗi GET');
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
