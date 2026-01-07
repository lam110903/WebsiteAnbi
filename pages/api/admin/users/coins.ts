import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/mongodb';
import WebUser from '../../../../lib/models/webUser';

type Data = {
  success: boolean;
  coins?: number;
  message?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const { uid, coins, action } = req.body as { uid: string; coins: number; action: 'add' | 'subtract' | 'set' };

  if (!uid || typeof coins !== 'number' || coins < 0) {
    return res.status(400).json({ success: false, message: 'Invalid parameters' });
  }

  try {
    await dbConnect();

    const user = await WebUser.findOne({ uid });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update coins based on action
    if (action === 'add') {
      user.points += coins;
    } else if (action === 'subtract') {
      user.points = Math.max(0, user.points - coins);
    } else {
      user.points = coins;
    }

    await user.save();

    return res.status(200).json({ 
      success: true, 
      coins: user.points 
    });

  } catch (error) {
    console.error('Error updating user coins:', error);
    return res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Internal server error' 
    });
  }
}
