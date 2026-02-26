import { NextResponse } from 'next/server';
import { readSettings, writeSettings } from '@/lib/siteSettings';

export async function GET() {
  const data = await readSettings();
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const current = (await readSettings()) || {};
    // merge shallowly
    const merged = { ...current, ...body };
    await writeSettings(merged);
    return NextResponse.json({ success: true, data: merged });
  } catch (err) {
    console.error('Save site settings error', err);
    return NextResponse.json({ success: false, error: 'Save failed' }, { status: 500 });
  }
}
