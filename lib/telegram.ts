// lib/telegram.ts
export async function sendTelegramMessage(
  message: string,
  botToken?: string,
  chatId?: string
) {
  const TELEGRAM_BOT_TOKEN = botToken || process.env.TELEGRAM_BOT_TOKEN || '8243127162:AAEiy1Ee3xHfIB7ajKfMqQ_GYtO0xoCvoQ0';
  const TELEGRAM_CHAT_ID = chatId || process.env.TELEGRAM_CHAT_ID || '6272296083';
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });
  return res.ok;
}

// Gửi thông báo lucky spin về Telegram
export async function sendLuckySpinTelegramMessage({ name, gmail, prize, prizeIndex, description, code, price }: {
  name: string;
  gmail: string;
  prize: string;
  prizeIndex: number;
  description?: string;
  code?: string;
  price?: number;
}) {
  const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN_LUCKY_SPIN;
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID_LUCKY_SPIN;
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  let message = `<b>Vòng quay may mắn</b>\nTên: ${name}\nGmail: ${gmail}\nGiải thưởng: ${prize}\nQuay vào giải số: ${prizeIndex}`;
  if (description) message += `\nMô tả: ${description}`;
  if (code) message += `\nMã sản phẩm: ${code}`;
  if (price && price > 0) message += `\nGiá sản phẩm: ${price.toLocaleString('vi-VN')} đ`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  });
  return res.ok;
}

// Gửi thông báo đơn đăng ký dịch vụ SEO về Telegram
export async function sendServicePackageTelegramMessage({ fullName, email, phone, packageName, packagePrice, company, website, message: userMessage }: {
  fullName: string;
  email: string;
  phone: string;
  packageName: string;
  packagePrice: string;
  company?: string;
  website?: string;
  message?: string;
}) {
  const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN_ODER_SEO;
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID_ODER_SEO;

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('Telegram SEO bot not configured. Skipping Telegram notification.');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    let message = `<b>📋 Đơn Đăng Ký Gói SEO Mới</b>\n`;
    message += `\n<b>👤 Thông tin khách hàng:</b>\n`;
    message += `📝 Tên: <b>${fullName}</b>\n`;
    message += `📧 Email: <b>${email}</b>\n`;
    message += `📞 SĐT: <b>${phone}</b>\n`;
    
    if (company) {
      message += `🏢 Công ty: <b>${company}</b>\n`;
    }
    
    if (website) {
      message += `🌐 Website: <b>${website}</b>\n`;
    }

    message += `\n<b>📦 Gói dịch vụ:</b>\n`;
    message += `💼 Gói: <b>${packageName}</b>\n`;
    message += `💰 Giá: <b>${packagePrice}</b>\n`;

    if (userMessage) {
      message += `\n<b>💬 Ghi chú:</b>\n${userMessage}\n`;
    }

    message += `\n<b>⏰ Thời gian:</b> ${new Date().toLocaleString('vi-VN')}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    if (res.ok) {
      console.log(`✅ Service package Telegram notification sent to ${TELEGRAM_CHAT_ID}`);
      return true;
    } else {
      console.error(`❌ Failed to send Telegram notification: ${res.statusText}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending Telegram notification:', error);
    return false;
  }
}

// Gửi thông báo bình luận MMO về Telegram
export async function sendCommentMMOTelegramMessage({ userName, userEmail, productName, content }: {
  userName: string;
  userEmail: string;
  productName: string;
  content: string;
}) {
  const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN_COMMENT_MMO;
  const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID_COMMENT_MMO;

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('Telegram Comment MMO bot not configured. Skipping Telegram notification.');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    let message = `<b>💬 Bình Luận MMO Mới</b>\n\n`;
    message += `<b>👤 Người bình luận:</b>\n`;
    message += `📝 Tên: <b>${userName}</b>\n`;
    message += `📧 Email: <b>${userEmail}</b>\n`;
    message += `\n<b>📦 Sản phẩm:</b>\n`;
    message += `🛍️ <b>${productName}</b>\n`;
    message += `\n<b>💭 Nội dung:</b>\n`;
    message += `${content}\n`;
    message += `\n<b>⏰ Thời gian:</b> ${new Date().toLocaleString('vi-VN')}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    if (res.ok) {
      console.log(`✅ Comment MMO Telegram notification sent to ${TELEGRAM_CHAT_ID}`);
      return true;
    } else {
      console.error(`❌ Failed to send Telegram notification: ${res.statusText}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error sending Telegram notification:', error);
    return false;
  }
}
