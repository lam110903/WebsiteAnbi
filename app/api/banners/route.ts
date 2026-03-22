import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { deleteFromCloudinary } from '@/lib/cloudinaryDelete';

export const runtime = 'nodejs';

function normalizeBannerUrl(url: string, width: number) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width},dpr_auto/`);
}

export async function DELETE(req: Request) {
  try {
    await connectDB();
    const mongoose = await connectDB();
    if (!mongoose.connection.db) throw new Error('MongoDB connection is not ready');
    const banners = mongoose.connection.db.collection('banners');
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    
    // Lấy banner trước khi xóa để có được URL ảnh
    const banner = await banners.findOne({ _id: new mongoose.mongo.ObjectId(id) });
    
    // Xóa khỏi database
    const result = await banners.deleteOne({ _id: new mongoose.mongo.ObjectId(id) });
    
    if (result.deletedCount === 1) {
      // Nếu tìm thấy banner và có URL, xóa khỏi Cloudinary
      if (banner && banner.url) {
        await deleteFromCloudinary(banner.url);
      }
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Banner not found or already deleted' }, { status: 404 });
    }
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const { url, alt, link } = await req.json();
    if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 });
    const mongoose = await connectDB();
    if (!mongoose.connection.db) throw new Error('MongoDB connection is not ready');
    const banners = mongoose.connection.db.collection('banners');
    const result = await banners.insertOne({ url, alt, link });
    return NextResponse.json({ success: true, id: result.insertedId });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function GET() {
  try {
    await connectDB();
    const mongoose = await connectDB();
    if (!mongoose.connection.db) throw new Error('MongoDB connection is not ready');
    const banners = mongoose.connection.db.collection('banners');
    const list = await banners.find({}).toArray();
    const normalized = list.map((item) => {
      const url = typeof item.url === 'string' ? item.url : '';
      return {
        ...item,
        url: normalizeBannerUrl(url, 1600),
        urlMobile: normalizeBannerUrl(url, 768),
        urlTablet: normalizeBannerUrl(url, 1200),
      };
    });

    return NextResponse.json(
      { banners: normalized },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// PATCH - Cập nhật thông tin banner (tên và link)
export async function PATCH(req: Request) {
  try {
    await connectDB();
    const { id, alt, link } = await req.json();
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    
    const mongoose = await connectDB();
    if (!mongoose.connection.db) throw new Error('MongoDB connection is not ready');
    const banners = mongoose.connection.db.collection('banners');
    
    const result = await banners.updateOne(
      { _id: new mongoose.mongo.ObjectId(id) },
      { $set: { alt, link } }
    );
    
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Banner not found' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
