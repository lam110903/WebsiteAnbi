import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import FavoriteMMO from '@/lib/models/favoriteMMO';
import ProductMMO from '@/lib/models/productMMO';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, cert, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin SDK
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

export async function GET(req: NextRequest) {
  await connectDB();
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.warn('[favoritesMMO/list][GET] missing Authorization header');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const idToken = authHeader.split(' ')[1];
  let decodedToken;
  try {
    decodedToken = await getAuth().verifyIdToken(idToken);
  } catch {
    console.warn('[favoritesMMO/list][GET] token verification failed');
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
  const userId = decodedToken.uid;

  console.log('[favoritesMMO/list][GET] userId=', userId);

  // find MMO favorites — include legacy entries that may not have productType set
  const favorites = await FavoriteMMO.find({
    userId,
    $or: [ { productType: 'mmo' }, { productType: { $exists: false } } ]
  });
  const productIds = favorites.map(f => f.productId);
  const products = await ProductMMO.find({ _id: { $in: productIds } });

  const favoritesWithProduct = favorites.map((fav) => {
    const prod = products.find(p => p._id.toString() === String(fav.productId));
    return {
      _id: fav._id,
      productId: fav.productId,
      wishlistKey: fav.wishlistKey || null,
      selectedVersion: fav.selectedVersion || null,
      selectedVersionImage: fav.selectedVersionImage || null,
      selectedColor: fav.selectedColor || null,
      selectedColorImage: fav.selectedColorImage || null,
      selectedColorCode: fav.selectedColorCode || null,
      product: prod || null,
    };
  });

  console.log('[favoritesMMO/list][GET] returning', favoritesWithProduct.length, 'favorites');
  return NextResponse.json({ favorites: favoritesWithProduct });
}
