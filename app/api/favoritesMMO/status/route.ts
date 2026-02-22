import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import FavoriteMMO from '@/lib/models/favoriteMMO';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, cert, getApps } from 'firebase-admin/app';

if (!getApps().length) {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
}

async function verifyToken(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.split(' ')[1];
  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    return decoded.uid;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  await connectDB();
  const userId = await verifyToken(req);
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const productId = url.searchParams.get('productId');
  const wishlistKey = url.searchParams.get('wishlistKey');
  if (!productId && !wishlistKey) return NextResponse.json({ error: 'Missing productId or wishlistKey' }, { status: 400 });

  try {
    // If wishlistKey provided, prefer checking by wishlistKey (per-variant)
    if (wishlistKey) {
      const favByKey = await FavoriteMMO.findOne({ userId, wishlistKey });
      return NextResponse.json({ favorited: Boolean(favByKey) });
    }

    // Otherwise, fallback to legacy productId check
    const fav = await FavoriteMMO.findOne({
      userId,
      productId,
      $or: [ { productType: 'mmo' }, { productType: { $exists: false } } ]
    });
    return NextResponse.json({ favorited: Boolean(fav) });
  } catch (err) {
    console.error('[favoritesMMO/status][GET] error', err);
    return NextResponse.json({ error: 'Internal' }, { status: 500 });
  }
}
