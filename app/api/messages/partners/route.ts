import { NextResponse } from 'next/server';
import { getAllParticipants } from '@/lib/messageService';
import connectDB from '@/app/lib/mongodb';
import WebUser from '@/lib/models/webUser';
import getAdmin from '@/lib/firebaseAdmin';

export async function GET() {
  try {
    const participants = await getAllParticipants();
    const uids = Array.from(new Set(Array.isArray(participants) ? participants : []));

    await connectDB();
    const webUsers = await WebUser.find({ uid: { $in: uids } }).lean() as Array<{ uid: string; displayName?: string; photoURL?: string; nickname?: string }>;
    const mapWeb = new Map(webUsers.map((w) => [w.uid, w]));

    const adminApp = getAdmin();

    const enriched = await Promise.all(uids.map(async (uid) => {
      const w = mapWeb.get(uid);
      let fbName = '';
      let fbPhoto = '';
      try {
        const fb = await adminApp.auth().getUser(uid);
        fbName = fb.displayName || '';
        fbPhoto = fb.photoURL || '';
      } catch {
        // ignore firebase lookup errors
      }

      const displayName = (w && (w.displayName || w.nickname)) || fbName || '(Chưa đặt tên)';
      const photoURL = (w && w.photoURL) || fbPhoto || '';

      return { id: uid, displayName, photoURL };
    }));

    return NextResponse.json({ success: true, users: enriched });
  } catch (err) {
    console.error('Get partners error', err);
    return NextResponse.json({ success: false, error: 'Failed to load partners' }, { status: 500 });
  }
}
