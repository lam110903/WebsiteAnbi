import { sendOrderEmail } from '../../lib/emailService';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const order = req.body;
    // Gửi email cho khách hàng
    await sendOrderEmail(order);
    return res.status(200).json({ message: 'Email sent successfully' });
  } catch (error) {
    console.error('Error sending order email:', error);
    return res.status(500).json({ message: 'Failed to send email' });
  }
}
