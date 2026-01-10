import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import type { IReply } from '@/lib/models/askQuestion';
import ProductModel from '@/lib/models/product';
import { sendTelegramMessage } from '@/lib/telegram';
import AskQuestionModel from '@/lib/models/askQuestion';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { name, content, createdAt, email, photoURL, productId } = body;
    if (!name || !content || !createdAt || !productId) {
      return NextResponse.json({ error: 'Thiếu thông tin' }, { status: 400 });
    }
    const doc = await AskQuestionModel.create({ name, content, createdAt, email, photoURL, productId });

    // Lấy tên sản phẩm
    let productName = productId;
    try {
      const product = await ProductModel.findOne({ $or: [{ _id: productId }, { slug: productId }] });
      if (product && product.name) productName = product.name;
    } catch {}

    // Lấy các phản hồi khác (nếu có)
    let otherReplies = '';
    if (doc.replies && doc.replies.length > 0) {
      otherReplies = '\nCác phản hồi khác:';
      doc.replies.forEach((r: IReply, i: number) => {
        otherReplies += `\n${i + 1}. ${r.name}: ${r.content}`;
      });
    }

    // Gửi thông báo Telegram
    const message =
      `<b>Có bình luận mới về sản phẩm</b>\n` +
      `👤 <b>Tên:</b> ${name}\n` +
      (email ? `✉️ <b>Email:</b> ${email}\n` : '') +
      `📦 <b>Sản phẩm:</b> ${productName}\n` +
      `💬 <b>Nội dung:</b> ${content}` +
      (otherReplies ? `\n${otherReplies}` : '') +
      `\n#ChatbotTelegram`;
    sendTelegramMessage(message).catch(() => {});

    return NextResponse.json({ success: true, id: doc._id });
  } catch (err) {
    console.error('[API/ASK] Lỗi POST:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const productId = req.nextUrl.searchParams.get('productId');
    console.log('[API/ASK] Nhận GET với productId:', productId);
    if (!productId) {
      return NextResponse.json({ error: 'Thiếu productId' }, { status: 400 });
    }
    const questions = await AskQuestionModel.find({ productId }).sort({ createdAt: -1 });
    console.log('[API/ASK] Trả về', questions.length, 'bình luận:', questions.map(q => ({ _id: q._id, email: q.email, productId: q.productId, name: q.name })));
    return NextResponse.json(questions);
  } catch (err) {
    console.error('[API/ASK] Lỗi server:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

// PATCH: Thêm phản hồi vào bình luận (reply cho câu hỏi hoặc reply lồng nhau)
export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const { questionId, reply, parentReplyId } = await req.json();
    if (!questionId || !reply || !reply.name || !reply.content || !reply.createdAt) {
      return NextResponse.json({ error: 'Thiếu thông tin phản hồi' }, { status: 400 });
    }
    // Nếu phản hồi cho reply lồng nhau
    if (parentReplyId) {
      // Tìm câu hỏi
      const doc = await AskQuestionModel.findById(questionId);
      if (!doc) return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 });
      // Đệ quy tìm parentReplyId trong replies lồng nhau
      function addReplyRecursive(replies: IReply[]): boolean {
        for (const r of replies) {
          if (r._id && r._id.toString() === parentReplyId) {
            if (!r.replies) r.replies = [];
            r.replies.push(reply);
            return true;
          }
          if (r.replies && r.replies.length > 0) {
            if (addReplyRecursive(r.replies)) return true;
          }
        }
        return false;
      }
      if (!addReplyRecursive(doc.replies)) {
        return NextResponse.json({ error: 'Không tìm thấy reply cha' }, { status: 404 });
      }
      await doc.save();
      return NextResponse.json({ success: true });
    } else {
      // Phản hồi trực tiếp cho câu hỏi
      await AskQuestionModel.updateOne(
        { _id: questionId },
        { $push: { replies: reply } }
      );
      return NextResponse.json({ success: true });
    }
  } catch (err) {
    console.error('[API/ASK] Lỗi PATCH:', err);
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}

