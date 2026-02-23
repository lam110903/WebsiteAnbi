import { NextResponse } from 'next/server';

type ReqBody = {
  review: {
    _id?: string;
    productId?: string;
    productName?: string;
    rating?: number;
    comment?: string;
    email?: string;
    displayName?: string;
    images?: string[];
    createdAt?: string;
  };
};

export async function POST(req: Request) {
  try {
    const { review } = (await req.json()) as ReqBody;

    const token = process.env.TELEGRAM_BOT_TOKEN_EVALUATE;
    const chatId = process.env.TELEGRAM_CHAT_ID_EVALUATE;

    if (!token || !chatId) {
      return NextResponse.json({ ok: false, error: 'Missing Telegram credentials' }, { status: 500 });
    }

    const lines: string[] = [];
    lines.push('<b>🎯 New Review Received</b>');
    if (review.displayName) lines.push(`<b>Name:</b> ${escapeHtml(review.displayName)}`);
    if (review.email) lines.push(`<b>Email:</b> ${escapeHtml(review.email)}`);
    if (review.productName) lines.push(`<b>Product:</b> ${escapeHtml(review.productName)}`);
    if (typeof review.rating === 'number') lines.push(`<b>Rating:</b> ${review.rating} ⭐`);
    if (review.comment) lines.push(`<b>Comment:</b> ${escapeHtml(review.comment)}`);
    if (review.createdAt) lines.push(`<b>Time:</b> ${escapeHtml(new Date(review.createdAt).toLocaleString())}`);

    const text = lines.join('\n');

    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });

    const data = await resp.json();
    if (!data || !data.ok) {
      return NextResponse.json({ ok: false, error: data }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}

function escapeHtml(s?: string) {
  if (!s) return '';
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
