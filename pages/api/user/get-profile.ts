import { NextApiRequest, NextApiResponse } from 'next';
import getAdmin from '../../../lib/firebaseAdmin';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }
  const { uid } = req.query;
  if (!uid || typeof uid !== 'string') {
    return res.status(400).json({ message: 'Thiếu uid' });
  }
  try {
    const adminApp = getAdmin();
    const db = adminApp.firestore();
    const doc = await db.collection('users').doc(uid).get();
    if (!doc.exists) {
      return res.status(200).json({});
    }
    return res.status(200).json(doc.data());
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi server', error: (err as Error).message });
  }
}
