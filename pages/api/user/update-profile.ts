import { NextApiRequest, NextApiResponse } from 'next';
import { getFirestore } from 'firebase-admin/firestore';
import getAdmin from '../../../lib/firebaseAdmin';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }
  try {
    const { uid, displayName, phoneNumber, birthday, gender, address } = req.body;
    if (!uid) return res.status(400).json({ message: 'Thiếu uid' });
    const adminApp = getAdmin();
    const db = getFirestore(adminApp);
    await db.collection('users').doc(uid).set({
      displayName,
      phoneNumber,
      birthday,
      gender,
      address,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    return res.status(200).json({ message: 'Cập nhật thành công' });
  } catch (err) {
    return res.status(500).json({ message: 'Lỗi server', error: (err as Error).message });
  }
}
