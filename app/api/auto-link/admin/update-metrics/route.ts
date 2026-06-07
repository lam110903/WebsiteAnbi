import { NextResponse } from 'next/server';
import connectDBManage from '@/lib/mongodbManageShop';
import AutoLink from '@/lib/models/autoLink';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, metrics } = body || {};
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    await connectDBManage();
    const doc = await AutoLink.findById(id);
    if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // store metrics in affiliateMetrics field
    doc.set('affiliateMetrics', metrics);
    await doc.save();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('update-metrics error:', err);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
