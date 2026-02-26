import connectDB from '@/lib/mongodb';
import SoftwareField from '@/lib/models/softwareField';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    await connectDB();
    const items = await SoftwareField.find().sort({ createdAt: -1 });
    return NextResponse.json(items);
  } catch (err: unknown) {
    console.error('GET /api/admin/software/fields error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Server error', message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const { id, name, description } = await req.json();
    if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });
    if (id) {
      const updated = await SoftwareField.findByIdAndUpdate(id, { name, description: description || '' }, { new: true });
      if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      return NextResponse.json(updated);
    }
    const created = await SoftwareField.create({ name, description: description || '' });
    return NextResponse.json(created);
  } catch (err: unknown) {
    console.error('POST /api/admin/software/fields error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Server error', message }, { status: 500 });
  }
}
