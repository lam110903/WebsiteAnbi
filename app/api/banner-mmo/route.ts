import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import connectDB from '@/lib/mongodb';
import BannerMMO from '@/lib/models/bannerMMO';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const runtime = 'nodejs';

type CloudinaryResult = {
  secure_url: string;
  public_id: string;
  // additional fields from Cloudinary responses
  [key: string]: unknown;
};

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const isActive = searchParams.get('isActive');

    type QueryType = { isActive?: boolean };
    const query: QueryType = {};
    if (isActive !== null) query.isActive = isActive === 'true';

    const banners = await BannerMMO.find(query).sort({ displayOrder: 1, createdAt: -1 }).exec();

    return NextResponse.json({ success: true, data: banners, count: banners.length });
  } catch (error) {
    console.error('Lỗi GET BannerMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi lấy banner', details: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const link = formData.get('link') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;
    const altText = formData.get('altText') as string;

    if (!file) {
      return NextResponse.json({ error: 'File ảnh là bắt buộc' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudinaryResult = await new Promise<CloudinaryResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          folder: 'banner-mmo',
          public_id: `${Date.now()}-${file.name.split('.')[0]}`,
        },
        (error, result) => {
          if (error) reject(error);
          else if (result) resolve(result as CloudinaryResult);
        }
      );

      uploadStream.end(buffer);
    }) as unknown as CloudinaryResult;

    const banner = new BannerMMO({
      title,
      link,
      imageUrl: cloudinaryResult.secure_url,
      cloudinaryPublicId: cloudinaryResult.public_id,
      displayOrder,
      altText: altText || title || '',
      isActive: true,
    });

    await banner.save();

    return NextResponse.json({ success: true, message: 'Banner đã được thêm', data: banner }, { status: 201 });
  } catch (error) {
    console.error('Lỗi POST BannerMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi thêm banner', details: String(error) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID banner là bắt buộc' }, { status: 400 });
    }

    const banner = await BannerMMO.findById(id);
    if (!banner) {
      return NextResponse.json({ error: 'Banner không tìm thấy' }, { status: 404 });
    }

    try {
      if (banner.cloudinaryPublicId) {
        await cloudinary.uploader.destroy(banner.cloudinaryPublicId);
      }
    } catch (cloudErr) {
      console.warn('Lỗi xóa Cloudinary:', cloudErr);
    }

    await BannerMMO.deleteOne({ _id: id });

    return NextResponse.json({ success: true, message: 'Banner đã được xóa' });
  } catch (error) {
    console.error('Lỗi DELETE BannerMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa banner', details: String(error) }, { status: 500 });
  }
}
