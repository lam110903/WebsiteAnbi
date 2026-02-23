import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Setting from '@/lib/models/setting';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const setting = await Setting.findOne({ key: 'showSlidebarhandle' }).lean();
    return NextResponse.json({ success: true, value: setting ? setting.value : true });
  } catch (err) {
    console.error('Get setting error', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { value } = body;
    await dbConnect();
    const updated = await Setting.findOneAndUpdate(
      { key: 'showSlidebarhandle' },
      { $set: { value } },
      { upsert: true, new: true }
    );
    return NextResponse.json({ success: true, value: updated.value });
  } catch (err) {
    console.error('Update setting error', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
