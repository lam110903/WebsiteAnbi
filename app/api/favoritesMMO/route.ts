import { NextRequest, NextResponse } from 'next/server';
import FavoriteMMO from '@/lib/models/favoriteMMO';
import connectDB from '@/lib/mongodb';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, cert, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin if not already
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

export async function POST(req: NextRequest) {
  await connectDB();
  const userId = await verifyToken(req);
  if (!userId) {
    console.warn('[favoritesMMO][POST] Unauthorized request - missing/invalid token');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const {
    productId,
    wishlistKey,
    selectedVersion,
    selectedVersionImage,
    selectedColor,
    selectedColorImage,
    selectedColorCode,
  } = await req.json();

  console.log('[favoritesMMO][POST] userId=', userId, 'payload=', { productId, wishlistKey });

  if (!productId) return NextResponse.json({ error: 'Missing productId' }, { status: 400 });

  const filter = wishlistKey ? { userId, wishlistKey } : { userId, productId };
  type FavoriteUpdate = {
    userId: string;
    productId: string;
    wishlistKey: string | null;
    selectedVersion?: string | null;
    selectedVersionImage?: string | null;
    selectedColor?: string | null;
    selectedColorImage?: string | null;
    selectedColorCode?: string | null;
    productType?: string;
  };

  const update: FavoriteUpdate = {
    userId,
    productId,
    wishlistKey: wishlistKey || null,
    selectedVersion: selectedVersion || null,
    selectedVersionImage: selectedVersionImage || null,
    selectedColor: selectedColor || null,
    selectedColorImage: selectedColorImage || null,
    selectedColorCode: selectedColorCode || null,
    productType: 'mmo',
  };

  const result = await FavoriteMMO.updateOne(filter, { $set: update }, { upsert: true });
  console.log('[favoritesMMO][POST] update result=', result);
  // Return explicit favorited state for client to persist reliably
  return NextResponse.json({ success: true, result, favorited: true });
}

export async function DELETE(req: NextRequest) {
  await connectDB();
  const userId = await verifyToken(req);
  if (!userId) {
    console.warn('[favoritesMMO][DELETE] Unauthorized request - missing/invalid token');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const _id = body._id || null;
  const productIdBody = body.productId || null;
  const wishlistKeyBody = body.wishlistKey || null;
  console.log('[favoritesMMO][DELETE] userId=', userId, 'payload=', { _id, productId: productIdBody, wishlistKey: wishlistKeyBody });

  if (!_id && !productIdBody && !wishlistKeyBody) {
    return NextResponse.json({ error: 'Missing productId or wishlistKey or _id' }, { status: 400 });
  }

  const filter: Record<string, unknown> = { userId };
  if (_id) filter._id = _id;
  else if (wishlistKeyBody) filter.wishlistKey = wishlistKeyBody;
  else filter.productId = productIdBody;

  const result = await FavoriteMMO.deleteOne(filter);
  console.log('[favoritesMMO][DELETE] delete filter=', filter, 'result=', result);
  // Return explicit favorited state for client to persist reliably
  return NextResponse.json({ success: true, result, favorited: false });
}
