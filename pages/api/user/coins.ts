import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdmin } from '../../../lib/firebaseAdmin';
import dbConnect from '../../../lib/mongodb';
import WebUser from '../../../lib/models/webUser';

type Data = {
  success: boolean;
  coins?: number;
  balance?: number;
  message?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  // Verify authentication
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const token = authHeader.split('Bearer ')[1];
  
  try {
    // Verify Firebase token
    const adminApp = getAdmin();
    const decodedToken = await adminApp.auth().verifyIdToken(token);
    const uid = decodedToken.uid;
    const email = decodedToken.email || '';

    // Connect to MongoDB
    await dbConnect();

    if (req.method === 'GET') {
      // Get user coins
      let user = await WebUser.findOne({ uid });
      
      // Create user if not exists with initial coins
      if (!user) {
        user = await WebUser.create({
          uid,
          email,
          balance: 0,
          totalRecharged: 0,
          group: 'Member',
          points: 1000, // Initial coins for new users
        });
      }

      return res.status(200).json({ 
        success: true, 
        coins: user.points,
        balance: user.balance
      });

    } else if (req.method === 'POST') {
      // Update user coins or balance
      const { coins, action, useBalance } = req.body as { coins?: number; action?: 'add' | 'subtract' | 'set'; useBalance?: boolean };

      if (typeof coins !== 'number' || coins < 0) {
        return res.status(400).json({ success: false, message: 'Invalid coins value' });
      }

      let user = await WebUser.findOne({ uid });
      
      if (!user) {
        user = await WebUser.create({
          uid,
          email,
          balance: useBalance ? 0 : 0,
          totalRecharged: 0,
          group: 'Member',
          points: useBalance ? 0 : coins,
        });
      } else {
        // Update balance or coins based on useBalance flag
        if (useBalance) {
          // Update balance
          if (action === 'add') {
            user.balance += coins;
          } else if (action === 'subtract') {
            user.balance = Math.max(0, user.balance - coins);
          } else {
            user.balance = coins;
          }
        } else {
          // Update points
          if (action === 'add') {
            user.points += coins;
          } else if (action === 'subtract') {
            user.points = Math.max(0, user.points - coins);
          } else {
            user.points = coins;
          }
        }
        await user.save();
      }

      return res.status(200).json({ 
        success: true, 
        coins: user.points,
        balance: user.balance
      });

    } else {
      return res.status(405).json({ success: false, message: 'Method not allowed' });
    }

  } catch (error) {
    console.error('Error in user coins API:', error);
    return res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Internal server error' 
    });
  }
}
