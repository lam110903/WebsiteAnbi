import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import AutoLink from '@/lib/models/autoLink';

export async function POST(req: NextRequest) {
  try {
    // NOTE: intentionally public endpoint — no admin auth required per UI requirement

    const body = await req.json();
    const { id } = body as { id?: string };
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    await connectDB();

    const res = await AutoLink.deleteOne({ _id: id });
    return NextResponse.json({ success: true, deletedCount: res.deletedCount });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete';
    console.error('admin delete error', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
