
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Topup from '@/lib/models/topup';

import { sendTelegramMessage } from '@/lib/telegram';
export async function POST(req: Request) {
  await dbConnect();
  try {
    const body = await req.json();
    // Tạo topup mới
    const topup = await Topup.create({
      userId: body.userId,
      amount: body.amount,
      serial: body.serial,
      code: body.code,
      type: body.type || 'viettel-card',
      email: body.email || '',
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'pending',
    });

    // Lấy email user nếu chưa có
    let email = topup.email;
    if (!email && topup.userId) {
      const WebUser = (await import('@/lib/models/webUser')).default;
      const user = await WebUser.findOne({ uid: topup.userId }).lean();
      if (user && user.email) email = user.email;
    }

    // Gửi thông tin về Telegram
    const TELEGRAM_BOT_TOKEN_TOPUP = process.env.TELEGRAM_BOT_TOKEN_TOPUP;
    const TELEGRAM_CHAT_ID_TOPUP = process.env.TELEGRAM_CHAT_ID_TOPUP;
    const message = `<b>#chatbottelegram - chatbot topup</b>\n<b>Gmail:</b> ${email}\n<b>Mã thẻ:</b> ${topup.code}\n<b>Serial:</b> ${topup.serial}\n<b>Số tiền nhận:</b> ${(Number(topup.amount) * 0.7).toLocaleString('vi-VN')}đ\n<b>Mệnh giá:</b> ${Number(topup.amount).toLocaleString('vi-VN')}đ\n<b>Ngày gửi:</b> ${topup.createdAt ? new Date(topup.createdAt).toLocaleString('vi-VN') : ''}`;
    const telegramResult = await sendTelegramMessage(message, TELEGRAM_BOT_TOKEN_TOPUP, TELEGRAM_CHAT_ID_TOPUP);
    if (!telegramResult) {
      console.error('Gửi Telegram thất bại:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
    } else {
      console.log('Gửi Telegram thành công:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
    }

    return NextResponse.json({ success: true, topup });
  } catch (error) {
    return NextResponse.json({ error: 'Không thể tạo topup.' }, { status: 500 });
  }
}

export async function GET() {
  try {
    await dbConnect();
    const topups = await Topup.find({ type: 'viettel-card' }, '-payosData -__v').sort({ createdAt: -1 }).lean();
    const WebUser = (await import('@/lib/models/webUser')).default;
    // Ưu tiên lấy email từ topup, nếu không có thì lấy từ WebUser
    const topupsWithEmail = await Promise.all(topups.map(async (t) => {
      let email = t.email || '';
      if (!email && t.userId) {
        const user = await WebUser.findOne({ uid: t.userId }).lean();
        if (user && user.email) email = user.email;
      }
      return { ...t, email };
    }));
    return NextResponse.json({ topups: topupsWithEmail });
  } catch {
    return NextResponse.json({ error: 'Không thể lấy dữ liệu.' }, { status: 500 });
  }
}

