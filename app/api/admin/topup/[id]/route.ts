

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Topup from '@/lib/models/topup';
import WebUser from '@/lib/models/webUser';
import { sendTopupStatusEmail } from '@/lib/emailTopupService';

import { sendTelegramMessage } from '@/lib/telegram';


export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  await dbConnect();
  const { status } = await req.json();
  const { id } = await context.params;
  if (!id || !status) return NextResponse.json({ error: 'Thiếu id hoặc trạng thái' }, { status: 400 });
  const topup = await Topup.findByIdAndUpdate(id, { status, updatedAt: new Date() }, { new: true });
  if (!topup) return NextResponse.json({ error: 'Không tìm thấy thẻ' }, { status: 404 });

  // Khi status = 'success', cộng coin vào tài khoản user
  if (status === 'success' && topup.userId) {
    try {
      const user = await WebUser.findOne({ uid: topup.userId });
      if (user) {
        // Tính toán coin dựa trên phương thức
        let amountToAdd = topup.amount;
        if (topup.type === 'viettel-card') {
          // Thẻ cào Viettel: chỉ cộng 70% (phí 30%)
          amountToAdd = Math.floor(topup.amount * 0.7);
        }
        // Quy đổi: 1 VNĐ = 1 coin
        const coinToAdd = Math.floor(amountToAdd);
        // Tính điểm tích lũy: 1 điểm = 1.000 VNĐ
        const pointsToAdd = Math.floor(amountToAdd / 1000);
        user.balance = (user.balance || 0) + coinToAdd;
        user.totalRecharged = (user.totalRecharged || 0) + topup.amount;
        user.points = (user.points || 0) + pointsToAdd;
        await user.save();
        console.log('Admin confirm: Đã cộng coin và điểm cho user', {
          uid: user.uid,
          balance: user.balance,
          coinToAdd,
          pointsToAdd,
          type: topup.type,
          topupId: id
        });
      }
    } catch (e) {
      console.error('Lỗi khi cộng coin cho user:', e);
    }
  }

  // Gửi email cho user nếu trạng thái là success hoặc failed
  if ((status === 'success' || status === 'failed') && topup.userId) {
    try {
      // Lấy email user
      const user = await WebUser.findOne({ uid: topup.userId });
      if (user && user.email) {
        await sendTopupStatusEmail({
          email: user.email,
          amount: topup.amount,
          serial: topup.serial,
          code: topup.code,
          status,
          createdAt: topup.createdAt ? topup.createdAt.toISOString() : undefined,
        });

        // Nếu xác nhận nạp thành công thì gửi thông tin về Telegram
        if (status === 'success') {
          const TELEGRAM_BOT_TOKEN_TOPUP = process.env.TELEGRAM_BOT_TOKEN_TOPUP;
          const TELEGRAM_CHAT_ID_TOPUP = process.env.TELEGRAM_CHAT_ID_TOPUP;
          const message = `<b>#chatbottelegram - chatbot topup</b>\n<b>Gmail:</b> ${user.email}\n<b>Mã thẻ:</b> ${topup.code}\n<b>Serial:</b> ${topup.serial}\n<b>Số tiền nhận:</b> ${(Number(topup.amount) * 0.7).toLocaleString('vi-VN')}đ\n<b>Mệnh giá:</b> ${Number(topup.amount).toLocaleString('vi-VN')}đ\n<b>Ngày gửi:</b> ${topup.createdAt ? new Date(topup.createdAt).toLocaleString('vi-VN') : ''}`;
          const telegramResult = await sendTelegramMessage(message, TELEGRAM_BOT_TOKEN_TOPUP, TELEGRAM_CHAT_ID_TOPUP);
          if (!telegramResult) {
            console.error('Gửi Telegram thất bại:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
          } else {
            console.log('Gửi Telegram thành công:', { message, chatId: TELEGRAM_CHAT_ID_TOPUP });
          }
        }
      }
    } catch (e) {
      console.error('Gửi email trạng thái topup thất bại:', e);
    }
  }
  return NextResponse.json({ success: true, topup });
}


export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  await dbConnect();
  const { id } = await context.params;
  if (!id) return NextResponse.json({ error: 'Thiếu id' }, { status: 400 });
  const result = await Topup.findByIdAndDelete(id);
  if (!result) return NextResponse.json({ error: 'Không tìm thấy thẻ' }, { status: 404 });
  return NextResponse.json({ success: true });
}
