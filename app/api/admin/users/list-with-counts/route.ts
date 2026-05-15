import { NextResponse } from 'next/server';
import { adminAuth } from '@/app/lib/firebaseAdmin';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';
import ProductMMO from '@/lib/models/productMMO';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getFirestore } from 'firebase-admin/firestore';

interface UserCountRow {
  id: string;
  name: string;
  email: string;
  avatar: string;
  lastLogin: string;
  balance: number;
  totalRecharged: number;
  group: string;
  points: number;
  trustLevel: number;
  postCount: number;
  productCount: number;
}

export async function GET() {
  try {
    const list = await adminAuth.listUsers();
    const users = list.users.map((u) => ({
      id: u.uid,
      name: u.displayName || '(Chưa đặt tên)',
      email: u.email || '',
      avatar: u.photoURL || '',
      lastLogin: u.metadata.lastSignInTime || '',
    }));

    await connectDB();

    const uids = users.map((u) => u.id);
    const webUsers = await WebUser.find({ uid: { $in: uids } }).lean();
    const mapWeb = new Map(webUsers.map((w) => [w.uid, w]));

    const admin = getAdmin();
    const db = getFirestore(admin);

    const [postsSnapshot, products] = await Promise.all([
      db.collection('forumPosts').select('authorUid').get(),
      ProductMMO.find({ userId: { $in: uids } }).select('userId').lean(),
    ]);

    const postCountMap = new Map<string, number>();
    for (const doc of postsSnapshot.docs) {
      const authorUid = String(doc.data().authorUid || '');
      if (!authorUid) continue;
      postCountMap.set(authorUid, (postCountMap.get(authorUid) || 0) + 1);
    }

    const productCountMap = new Map<string, number>();
    for (const product of products) {
      const ownerId = String((product as { userId?: string }).userId || '');
      if (!ownerId) continue;
      productCountMap.set(ownerId, (productCountMap.get(ownerId) || 0) + 1);
    }

    const merged: UserCountRow[] = users.map((u) => {
      const w = mapWeb.get(u.id);
      const avatar = typeof w?.photoURL === 'string' && w.photoURL.trim() ? w.photoURL.trim() : u.avatar;

      return {
        ...u,
        avatar,
        email: u.email,
        lastLogin: u.lastLogin,
        balance: w ? w.balance : 0,
        totalRecharged: w ? w.totalRecharged : 0,
        group: w ? w.group : 'Member',
        points: w ? w.points : 0,
        trustLevel: typeof w?.trustLevel === 'number' ? w.trustLevel : 100,
        postCount: postCountMap.get(u.id) || 0,
        productCount: productCountMap.get(u.id) || 0,
      };
    });

    return NextResponse.json({ success: true, users: merged });
  } catch (err) {
    console.error('List users with counts error', err);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}
