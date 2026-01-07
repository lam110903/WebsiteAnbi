import connectDB from '@/lib/mongodb';
import SoftwareField from '@/lib/models/softwareField';
import { NextResponse } from 'next/server';

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  await connectDB();
  const { id } = params;
  await SoftwareField.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
