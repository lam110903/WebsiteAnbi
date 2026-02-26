import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import { NextResponse, NextRequest } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  const item = await Software.findById(idStr).populate('field');
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const idStr = String(id ?? '').trim();
  await Software.findByIdAndDelete(idStr);
  return NextResponse.json({ ok: true });
}
