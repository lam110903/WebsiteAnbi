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
