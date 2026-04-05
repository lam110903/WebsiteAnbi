import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdmin } from '@/lib/firebaseAdmin';

type UserProfile = {
  uid: string;
  displayName?: string;
  photoURL?: string;
  email?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ data?: UserProfile; error?: string }>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id } = req.query;

  if (!id || Array.isArray(id)) {
    return res.status(400).json({ error: 'Missing user ID' });
  }

  try {
    const admin = getAdmin();
    const db = admin.firestore();
    
    const userDocRef = db.collection('users').doc(id);
    const userDoc = await userDocRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    return res.status(200).json({
      data: {
        uid: id,
        displayName: userData?.displayName || userData?.email?.split('@')[0] || 'User',
        photoURL: userData?.photoURL || null,
        email: userData?.email,
      },
    });
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    console.error('users/[id] error:', detail);
    return res.status(500).json({ error: 'Server error' });
  }
}
