import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import { NextResponse, NextRequest } from 'next/server';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const idStr = String(id ?? '').trim();
    const item = await Software.findById(idStr).populate('field');
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(item);
  } catch (err: unknown) {
    console.error('GET /api/admin/software/[id] error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Server error', message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const idStr = String(id ?? '').trim();
    await Software.findByIdAndDelete(idStr);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error('DELETE /api/admin/software/[id] error:', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Server error', message }, { status: 500 });
  }
}
