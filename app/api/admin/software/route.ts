import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import { NextResponse } from 'next/server';

export async function GET() {
  await connectDB();
  // ensure existing documents have slugs (backfill)
    try {
      const slugify = (str: string) =>
        str
          .toString()
          .normalize('NFKD')
          .replace(/\s+/g, '-')
          .replace(/[^a-zA-Z0-9\-]/g, '')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
          .toLowerCase();

  const items = await Software.find().populate('field').sort({ createdAt: -1 });
  for (const it of items) {
    if (!it.slug) {
      const base = it.name ? slugify(it.name) : `item-${Date.now()}`;
      let slug = base;
      let i = 1;
      while (await Software.findOne({ slug })) {
        slug = `${base}-${i++}`;
      }
      // update document
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      await Software.findByIdAndUpdate(it._id, { slug });
    }
  }

  const fresh = await Software.find().populate('field').sort({ createdAt: -1 });
  return NextResponse.json(fresh);
    } catch (err: unknown) {
      console.error('GET /api/admin/software error:', err);
      const message = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: 'Server error', message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
      await connectDB();
      const body = await req.json();
  const { id, name, description, fieldId, imageData, price } = body;
  // simple slugify helper
  const slugify = (str: string) =>
    str
      .toString()
      .normalize('NFKD')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9\-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();

  if (id) {
  // update - if name changed, regenerate slug
  const updateData: Record<string, unknown> = { name, description, field: fieldId || null, imageData: imageData || '' };
  if (typeof price !== 'undefined') updateData.price = Number(price) || 0;
    if (name) {
      const base = slugify(name);
      let slug = base;
      let i = 1;
      while (await Software.findOne({ slug, _id: { $ne: id } })) {
        slug = `${base}-${i++}`;
      }
      updateData.slug = slug;
    }
    const updated = await Software.findByIdAndUpdate(id, updateData, { new: true });
    return NextResponse.json(updated);
  }

  // create: generate unique slug
  const base = name ? slugify(name) : `item-${Date.now()}`;
  let slug = base;
  let i = 1;
  while (await Software.findOne({ slug })) {
    slug = `${base}-${i++}`;
  }

  const created = await Software.create({ name, description, field: fieldId || null, imageData: imageData || '', slug, price: Number(price) || 0 });
      return NextResponse.json(created);
    } catch (err: unknown) {
      console.error('POST /api/admin/software error:', err);
      const message = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: 'Server error', message }, { status: 500 });
    }
}
