import { NextResponse } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import Voucher from '@/lib/models/voucherMMO';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { code, title, productIds = [], discountType, discountValue, startDate, endDate } = body;

    if (!code || !discountType || discountValue == null || !startDate || !endDate) {
      return NextResponse.json({ success: false, message: 'Missing required fields' }, { status: 400 });
    }

    await connectDB();

    // Ensure code uniqueness
    const existing = await Voucher.findOne({ code }).lean();
    if (existing) {
      return NextResponse.json({ success: false, message: 'Code already exists' }, { status: 409 });
    }

    const v = await Voucher.create({
      code,
      title: title || '',
      productIds: Array.isArray(productIds) ? productIds : [String(productIds)],
      discountType,
      discountValue: Number(discountValue),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      active: true,
    });

    return NextResponse.json({ success: true, voucher: v });
  } catch (err) {
    console.error('Create voucherMMO error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    await connectDB();
    const vouchers = await Voucher.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, vouchers });
  } catch (err) {
    console.error('List voucherMMO error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, code, title, productIds = [], discountType, discountValue, startDate, endDate, active } = body;
    if (!id) return NextResponse.json({ success: false, message: 'Missing id' }, { status: 400 });

    await connectDB();
    type UpdatePayload = Partial<{
      code: string;
      title: string;
      productIds: string[];
      discountType: 'percent' | 'fixed' | string;
      discountValue: number;
      startDate: Date;
      endDate: Date;
      active: boolean;
      updatedAt: Date;
    }>;

    const update: UpdatePayload = {};
    if (code) update.code = code;
    if (title !== undefined) update.title = title;
    if (productIds !== undefined) update.productIds = Array.isArray(productIds) ? productIds : [String(productIds)];
    if (discountType !== undefined) update.discountType = discountType as UpdatePayload['discountType'];
    if (discountValue !== undefined) update.discountValue = Number(discountValue);
    if (startDate) update.startDate = new Date(startDate);
    if (endDate) update.endDate = new Date(endDate);
    if (active !== undefined) update.active = !!active;
    update.updatedAt = new Date();

    // if code changed, ensure uniqueness
    if (update.code) {
      const existing = await Voucher.findOne({ code: update.code, _id: { $ne: id } }).lean();
      if (existing) return NextResponse.json({ success: false, message: 'Code already exists' }, { status: 409 });
    }

    const updated = await Voucher.findByIdAndUpdate(id, update, { new: true }).lean();
    if (!updated) return NextResponse.json({ success: false, message: 'Voucher not found' }, { status: 404 });
    return NextResponse.json({ success: true, voucher: updated });
  } catch (err) {
    console.error('Update voucherMMO error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const { id } = body;
    if (!id) return NextResponse.json({ success: false, message: 'Missing id' }, { status: 400 });
    await connectDB();
    const deleted = await Voucher.findByIdAndDelete(id).lean();
    if (!deleted) return NextResponse.json({ success: false, message: 'Voucher not found' }, { status: 404 });
    return NextResponse.json({ success: true, voucher: deleted });
  } catch (err) {
    console.error('Delete voucherMMO error', err);
    return NextResponse.json({ success: false, message: 'Internal error' }, { status: 500 });
  }
}
