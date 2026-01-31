
import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongodb';
import Topup from '../../../../lib/models/topup';

import { sendTelegramMessage } from '../../../../lib/telegram';

export async function POST(req: NextRequest) {
  console.log('API /api/topup/viettel-card đã nhận request');
  try {
    console.log('--- API /api/topup/viettel-card called ---');
    await dbConnect();
    console.log('DB connected');
    const body = await req.json();
    console.log('Request body:', body);
    const { userId, serial, code, value, orderCode } = body;
    if (!userId || !serial || !code || !value) {
      console.error('Thiếu thông tin thẻ cào');
      return NextResponse.json({ error: 'Bạn chưa đăng nhập , vui lòng đăng nhập để gửi thẻ' }, { status: 400 });
    }
    // Kiểm tra đã tồn tại serial hoặc code này chưa
    const existed = await Topup.findOne({ $or: [ { serial }, { code } ] });
    if (existed) {
      console.error('Thẻ cào đã tồn tại trong hệ thống');
      return NextResponse.json({ error: 'Thẻ cào đã tồn tại trong hệ thống' }, { status: 409 });
    }
    // Lấy email user nếu có, nếu không thì lấy từ body (client gửi lên)
    let email = '';
    try {
      const userModel = (await import('../../../../lib/models/webUser')).default;
      const user = await userModel.findOne({ uid: userId }).lean();
      if (user && user.email) email = user.email;
    } catch {}
    // Nếu vẫn chưa có email, thử lấy từ body (client gửi lên)
    if (!email && body.email) {
      email = body.email;
    }
    // Nếu không có orderCode, tự động sinh mã random để tránh null trùng lặp
    const topupData: Record<string, unknown> = {
      userId,
      serial,
      code,
      amount: Number(value),
      status: 'pending',
      type: 'viettel-card',
      createdAt: new Date(),
      updatedAt: new Date(),
      orderCode: orderCode || `VC${Date.now()}${Math.floor(Math.random()*10000)}`,
      email
    };
    const topup = await Topup.create(topupData);
    console.log('Topup created:', topup);

      // Gửi thông tin về Telegram
      const TELEGRAM_BOT_TOKEN_TOPUP = process.env.TELEGRAM_BOT_TOKEN_TOPUP;
      const TELEGRAM_CHAT_ID_TOPUP = process.env.TELEGRAM_CHAT_ID_TOPUP;
      const message = `<b>#chatbottelegram - chatbot topup</b>\n<b>Gmail:</b> ${email}\n<b>Mã thẻ:</b> ${code}\n<b>Serial:</b> ${serial}\n<b>Số tiền nhận:</b> ${(Number(value) * 0.7).toLocaleString('vi-VN')}đ\n<b>Mệnh giá:</b> ${Number(value).toLocaleString('vi-VN')}đ\n<b>Ngày gửi:</b> ${new Date().toLocaleString('vi-VN')}`;
      const telegramResult = await sendTelegramMessage(message, TELEGRAM_BOT_TOKEN_TOPUP, TELEGRAM_CHAT_ID_TOPUP);
      if (!telegramResult) {
        console.error('Gửi Telegram thất bại:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
      } else {
        console.log('Gửi Telegram thành công:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
      }
    return NextResponse.json({ message: 'Gửi thẻ cào thành công', topup });
  } catch (err) {
    console.error('API error:', err);
    return NextResponse.json({ error: 'Không thể lưu thẻ, vui lòng thử lại.' }, { status: 500 });
  }
}
