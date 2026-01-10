import type { NextApiRequest, NextApiResponse } from 'next';
import { sendLuckySpinTelegramMessage } from '@/lib/telegram';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, gmail, prize, prizeIndex, description, code, price } = req.body;

  if (!name || !gmail || !prize || typeof prizeIndex !== 'number') {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    await sendLuckySpinTelegramMessage({
      name,
      gmail,
      prize,
      prizeIndex,
      description,
      code,
      price
    });
    return res.status(200).json({ message: 'Notification sent to Telegram' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to send Telegram notification' });
  }
}
