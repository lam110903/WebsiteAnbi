import connectDB from '@/lib/mongodb';
import SoftwareField from '@/lib/models/softwareField';
import { NextResponse } from 'next/server';

export async function GET() {
  await connectDB();
  const items = await SoftwareField.find().sort({ createdAt: -1 });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  await connectDB();
  const { name, description } = await req.json();
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });
  const created = await SoftwareField.create({ name, description: description || '' });
  return NextResponse.json(created);
}
