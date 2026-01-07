import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Manufacturer from '@/lib/models/manufacturer';

export async function GET() {
  try {
    await dbConnect();
    const manufacturers = await Manufacturer.find();
    return NextResponse.json({ success: true, data: manufacturers });
  } catch (error) {
    console.error('Error fetching manufacturers:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch manufacturers' }, { status: 500 });
  }
}
