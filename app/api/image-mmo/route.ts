import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import connectDB from '@/lib/mongodb';
import ImageMMO from '@/lib/models/imageMMO';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const runtime = 'nodejs';

type CloudinaryResult = {
  secure_url: string;
  public_id: string;
  [key: string]: unknown;
};

// GET - list all imageMMO sorted by slotIndex
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const images = await ImageMMO.find({}).sort({ slotIndex: 1, createdAt: -1 }).exec();
    return NextResponse.json({ success: true, data: images, count: images.length });
  } catch (error) {
    console.error('Lỗi GET ImageMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi lấy ảnh', details: String(error) }, { status: 500 });
  }
}

// POST - upload one image
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const link = formData.get('link') as string;
    const slotIndexRaw = formData.get('slotIndex') as string;
    const slotIndex = slotIndexRaw ? parseInt(slotIndexRaw, 10) : undefined;

    if (!file) return NextResponse.json({ error: 'File là bắt buộc' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudinaryResult = await new Promise<CloudinaryResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { resource_type: 'auto', folder: 'image-mmo', public_id: `${Date.now()}-${file.name.split('.')[0]}` },
        (error, result) => {
          if (error) reject(error);
          else if (result) resolve(result as CloudinaryResult);
        }
      );
      uploadStream.end(buffer);
    }) as unknown as CloudinaryResult;

    const image = new ImageMMO({
      title,
      link,
      imageUrl: cloudinaryResult.secure_url,
      cloudinaryPublicId: cloudinaryResult.public_id,
      slotIndex,
      isActive: true,
    });

    await image.save();
    return NextResponse.json({ success: true, data: image }, { status: 201 });
  } catch (error) {
    console.error('Lỗi POST ImageMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi upload ảnh', details: String(error) }, { status: 500 });
  }
}

// PUT - update image metadata or replace file
export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const formData = await req.formData();
    const id = formData.get('id') as string;
    const file = formData.get('file') as File | null;
    const title = formData.get('title') as string;
    const link = formData.get('link') as string;
    const slotIndexRaw = formData.get('slotIndex') as string;
    const slotIndex = slotIndexRaw ? parseInt(slotIndexRaw, 10) : undefined;

    if (!id) return NextResponse.json({ error: 'ID là bắt buộc' }, { status: 400 });

    const image = await ImageMMO.findById(id);
    if (!image) return NextResponse.json({ error: 'Ảnh không tìm thấy' }, { status: 404 });

    let imageUrl = image.imageUrl;
    let cloudinaryPublicId = image.cloudinaryPublicId;

    if (file) {
      // delete old
      try { if (cloudinaryPublicId) await cloudinary.uploader.destroy(cloudinaryPublicId); } catch (e) { console.warn('Cloudinary destroy failed', e); }
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const cloudinaryResult = await new Promise<CloudinaryResult>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { resource_type: 'auto', folder: 'image-mmo', public_id: `${Date.now()}-${file.name.split('.')[0]}` },
          (error, result) => {
            if (error) reject(error);
            else if (result) resolve(result as CloudinaryResult);
          }
        );
        uploadStream.end(buffer);
      }) as unknown as CloudinaryResult;

      imageUrl = cloudinaryResult.secure_url;
      cloudinaryPublicId = cloudinaryResult.public_id;
    }

    image.title = title ?? image.title;
    image.link = link ?? image.link;
    if (slotIndex !== undefined) image.slotIndex = slotIndex;
    image.imageUrl = imageUrl;
    image.cloudinaryPublicId = cloudinaryPublicId;

    await image.save();
    return NextResponse.json({ success: true, data: image });
  } catch (error) {
    console.error('Lỗi PUT ImageMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi cập nhật ảnh', details: String(error) }, { status: 500 });
  }
}

// DELETE - delete image by id
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID là bắt buộc' }, { status: 400 });

    const image = await ImageMMO.findById(id);
    if (!image) return NextResponse.json({ error: 'Ảnh không tìm thấy' }, { status: 404 });

    try { if (image.cloudinaryPublicId) await cloudinary.uploader.destroy(image.cloudinaryPublicId); } catch (e) { console.warn('Cloudinary destroy failed', e); }
    await ImageMMO.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Lỗi DELETE ImageMMO:', error);
    return NextResponse.json({ error: 'Lỗi khi xóa ảnh', details: String(error) }, { status: 500 });
  }
}
