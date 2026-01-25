import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import WebProduct from '@/lib/models/webProduct';

export async function GET() {
  await connectDB();
  const products = await WebProduct.find({ isDiscount: true })
    .sort({ createdAt: -1 })
    .populate('category')
    .lean();
  return NextResponse.json(products);
}
