import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import { NextResponse } from 'next/server';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  await connectDB();
  const { id } = params;
  const item = await Software.findById(id).populate('field');
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(item);
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  await connectDB();
  const { id } = params;
  await Software.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
