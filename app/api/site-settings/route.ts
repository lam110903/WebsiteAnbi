import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import SettingModel from '@/lib/models/setting';

const KEY = 'site-settings';

export async function GET() {
  try {
    await connectDB();
    const record = await SettingModel.findOne({ key: KEY }).lean();
    if (!record) return NextResponse.json({}, { status: 200 });
    return NextResponse.json(record.value || {});
  } catch (err) {
    console.error('Load site settings error', err);
    return NextResponse.json({ error: 'Load failed' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await connectDB();
    const existing = await SettingModel.findOne({ key: KEY }).lean();
    const current = existing?.value && typeof existing.value === 'object' ? existing.value as Record<string, unknown> : {};
    const merged = { ...current, ...body };
    const updated = await SettingModel.findOneAndUpdate(
      { key: KEY },
      { $set: { value: merged } },
      { upsert: true, new: true }
    ).lean();
    return NextResponse.json({ success: true, data: merged, wroteTo: 'mongodb' });
  } catch (err: unknown) {
    console.error('Save site settings error', err);
    const msg = err instanceof Error ? err.message : 'Save failed';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
