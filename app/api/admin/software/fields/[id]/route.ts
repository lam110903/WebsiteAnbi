import connectDB from '@/lib/mongodb';
import SoftwareField from '@/lib/models/softwareField';
import { NextResponse, NextRequest } from 'next/server';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  await SoftwareField.findByIdAndDelete(idStr);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  try {
    const body = await req.json();
    const { name, description } = body;
    if (!name || typeof name !== 'string') return NextResponse.json({ error: 'Name required' }, { status: 400 });
    const updated = await SoftwareField.findByIdAndUpdate(idStr, { name, description: description || '' }, { new: true });
    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
