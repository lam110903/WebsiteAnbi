import connectDB from '@/lib/mongodb';
import Setting from '@/lib/models/setting';
import { NextResponse } from 'next/server';

export async function GET() {
  await connectDB();
  const doc = await Setting.findOne({ key: 'sidebar_links' });
  return NextResponse.json(doc ? doc.value : []);
}

export async function POST(req: Request) {
  await connectDB();
  try {
    const value = await req.json();
    if (!Array.isArray(value)) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    const updated = await Setting.findOneAndUpdate({ key: 'sidebar_links' }, { value }, { upsert: true, new: true, setDefaultsOnInsert: true });
    return NextResponse.json(updated.value);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
