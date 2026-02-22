import { NextRequest, NextResponse } from 'next/server';
import Favorite from '@/lib/models/favorite';
import connectDB from '@/lib/mongodb';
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

async function verifyToken(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.split(' ')[1];
  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    return decoded.uid;
  } catch (err) {
    return null;
  }
}

export async function POST(req: NextRequest) {
  await connectDB();
  const userId = await verifyToken(req);
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const {
    productId,
    wishlistKey,
    selectedVersion,
    selectedVersionImage,
    selectedColor,
    selectedColorImage,
    selectedColorCode,
  } = await req.json();

  if (!productId) {
    return NextResponse.json({ error: 'Missing productId' }, { status: 400 });
  }

  const filter = wishlistKey ? { userId, wishlistKey } : { userId, productId };
  const update = {
    userId,
    productId,
    wishlistKey: wishlistKey || null,
    selectedVersion: selectedVersion || null,
    selectedVersionImage: selectedVersionImage || null,
    selectedColor: selectedColor || null,
    selectedColorImage: selectedColorImage || null,
    selectedColorCode: selectedColorCode || null,
  };

  await Favorite.updateOne(filter, { $set: update }, { upsert: true });
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  await connectDB();
  const userId = await verifyToken(req);
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { productId, wishlistKey } = await req.json();
  if (!productId && !wishlistKey) {
    return NextResponse.json({ error: 'Missing productId or wishlistKey' }, { status: 400 });
  }

  const filter = wishlistKey ? { userId, wishlistKey } : { userId, productId };
  await Favorite.deleteOne(filter);
  return NextResponse.json({ success: true });
}
