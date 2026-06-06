import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import AutoLink from '@/lib/models/autoLink';

export async function POST(req: NextRequest) {
  try {
    // NOTE: intentionally public endpoint — no admin auth required per UI requirement

    const body = await req.json();
    const { id, status, progressLink } = body as { id?: string; status?: string; progressLink?: string };
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    if (!status && !progressLink) return NextResponse.json({ error: 'Missing status or progressLink' }, { status: 400 });

    await connectDB();

    const allowed = ['Đang tiến hành', 'completed', 'failed'];
    if (typeof status === 'string' && !allowed.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });

    const update: Record<string, unknown> = {};
    if (status) update.status = status;
    if (typeof progressLink === 'string') update.adminProgress = progressLink;

    const doc = await AutoLink.findByIdAndUpdate(id, update, { new: true }).lean();
    return NextResponse.json({ success: true, data: doc });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update status';
    console.error('admin update-status error', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
