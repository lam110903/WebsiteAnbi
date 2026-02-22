import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Favorite from '@/lib/models/favorite';
import Product from '@/lib/models/product';
import { getAuth } from 'firebase-admin/auth';
import { initializeApp, cert, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin SDK with cert() and env vars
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
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const idToken = authHeader.split(' ')[1];
  let decodedToken;
  try {
    decodedToken = await getAuth().verifyIdToken(idToken);
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
  const userId = decodedToken.uid;
  const favorites = await Favorite.find({ userId });
  const productIds = favorites.map(f => f.productId);
  const products = await Product.find({ _id: { $in: productIds } });

  // Map favorites to include product data and favorite metadata (wishlistKey, selected variant/color)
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

  return NextResponse.json({ favorites: favoritesWithProduct });
}
