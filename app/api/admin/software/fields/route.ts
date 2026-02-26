import connectDB from '@/lib/mongodb';
import SoftwareField from '@/lib/models/softwareField';
import { NextResponse } from 'next/server';

export async function GET() {
  await connectDB();
  const items = await SoftwareField.find().sort({ createdAt: -1 });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  await connectDB();
  const { id, name, description } = await req.json();
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });
  if (id) {
    // update existing
    try {
      const updated = await SoftwareField.findByIdAndUpdate(id, { name, description: description || '' }, { new: true });
      if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      return NextResponse.json(updated);
    } catch (err) {
      console.error(err);
      return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
  }
  const created = await SoftwareField.create({ name, description: description || '' });
  return NextResponse.json(created);
}
