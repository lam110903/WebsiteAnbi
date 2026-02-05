import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import connectDB from '@/lib/mongodb';
import ShopImage from '@/lib/models/shopImage';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const runtime = 'nodejs';

type CloudinaryResult = {
  secure_url: string;
  public_id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
};

// GET - Lấy danh sách ảnh
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const isActive = searchParams.get('isActive');

    type QueryType = {
      category?: string;
      isActive?: boolean;
    };

    const query: QueryType = {};
    if (category) query.category = category;
    if (isActive !== null) query.isActive = isActive === 'true';

    const images = await ShopImage.find(query)
      .sort({ displayOrder: 1, createdAt: -1 })
      .exec();

    return NextResponse.json({
      success: true,
      data: images,
      count: images.length,
    });
  } catch (error) {
    console.error('Lỗi GET shop images:', error);
    return NextResponse.json(
      { error: 'Lỗi khi lấy danh sách ảnh', details: String(error) },
      { status: 500 }
    );
  }
}

// POST - Thêm ảnh mới
export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;
    const altText = formData.get('altText') as string;
    const tags = formData.get('tags') as string;

    if (!file || !name) {
      return NextResponse.json(
        { error: 'Tệp và tên ảnh là bắt buộc' },
        { status: 400 }
      );
    }

    // Upload to Cloudinary
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cloudinaryResult = await new Promise<CloudinaryResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          folder: 'shop-images',
          public_id: `${Date.now()}-${file.name.split('.')[0]}`,
        },
        (error, result) => {
          if (error) reject(error);
          else if (result) resolve(result);
        }
      );

      uploadStream.end(buffer);
    }) as unknown as CloudinaryResult;

    // Create and save to MongoDB
    const shopImage = new ShopImage({
      name,
      description,
      imageUrl: cloudinaryResult.secure_url,
      cloudinaryPublicId: cloudinaryResult.public_id,
      category: category || 'Other',
      displayOrder,
      altText: altText || name,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      isActive: true,
    });

    await shopImage.save();

    return NextResponse.json(
      {
        success: true,
        message: 'Ảnh đã được thêm thành công',
        data: shopImage,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Lỗi POST shop images:', error);
    return NextResponse.json(
      { error: 'Lỗi khi thêm ảnh', details: String(error) },
      { status: 500 }
    );
  }
}

// PUT - Cập nhật ảnh
export async function PUT(req: NextRequest) {
  try {
    await connectDB();

    const formData = await req.formData();
    const imageId = formData.get('imageId') as string;
    const file = formData.get('file') as File | null;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;
    const altText = formData.get('altText') as string;
    const tags = formData.get('tags') as string;

    if (!imageId || !name) {
      return NextResponse.json(
        { error: 'ID ảnh và tên ảnh là bắt buộc' },
        { status: 400 }
      );
    }

    // Find image
    const image = await ShopImage.findById(imageId);
    if (!image) {
      return NextResponse.json(
        { error: 'Ảnh không tìm thấy' },
        { status: 404 }
      );
    }

    let imageUrl = image.imageUrl;
    let cloudinaryPublicId = image.cloudinaryPublicId;

    // If new file uploaded, replace the old one
    if (file) {
      try {
        // Delete old image from Cloudinary
        if (image.cloudinaryPublicId) {
          await cloudinary.uploader.destroy(image.cloudinaryPublicId);
        }

        // Upload new image
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const cloudinaryResult = await new Promise<CloudinaryResult>((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              resource_type: 'auto',
              folder: 'shop-images',
              public_id: `${Date.now()}-${file.name.split('.')[0]}`,
            },
            (error, result) => {
              if (error) reject(error);
              else if (result) resolve(result);
            }
          );

          uploadStream.end(buffer);
        }) as unknown as CloudinaryResult;

        imageUrl = cloudinaryResult.secure_url;
        cloudinaryPublicId = cloudinaryResult.public_id;
      } catch (error) {
        console.error('Lỗi upload ảnh mới:', error);
        return NextResponse.json(
          { error: 'Lỗi khi upload ảnh mới', details: String(error) },
          { status: 500 }
        );
      }
    }

    // Update image
    image.name = name;
    image.description = description;
    image.imageUrl = imageUrl;
    image.cloudinaryPublicId = cloudinaryPublicId;
    image.category = category || image.category;
    image.displayOrder = displayOrder;
    image.altText = altText || name;
    if (tags) {
      image.tags = tags.split(',').map(t => t.trim());
    }

    await image.save();

    return NextResponse.json({
      success: true,
      message: 'Ảnh đã được cập nhật thành công',
      data: image,
    });
  } catch (error) {
    console.error('Lỗi PUT shop images:', error);
    return NextResponse.json(
      { error: 'Lỗi khi cập nhật ảnh', details: String(error) },
      { status: 500 }
    );
  }
}

// DELETE - Xóa ảnh
export async function DELETE(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const imageId = searchParams.get('id');

    if (!imageId) {
      return NextResponse.json(
        { error: 'ID ảnh là bắt buộc' },
        { status: 400 }
      );
    }

    // Find image
    const image = await ShopImage.findById(imageId);
    if (!image) {
      return NextResponse.json(
        { error: 'Ảnh không tìm thấy' },
        { status: 404 }
      );
    }

    // Delete from Cloudinary
    try {
      if (image.cloudinaryPublicId) {
        await cloudinary.uploader.destroy(image.cloudinaryPublicId);
      }
    } catch (cloudinaryError) {
      console.warn('Lỗi xóa ảnh từ Cloudinary:', cloudinaryError);
    }

    // Delete from MongoDB
    await ShopImage.deleteOne({ _id: imageId });

    return NextResponse.json({
      success: true,
      message: 'Ảnh đã được xóa thành công',
    });
  } catch (error) {
    console.error('Lỗi DELETE shop images:', error);
    return NextResponse.json(
      { error: 'Lỗi khi xóa ảnh', details: String(error) },
      { status: 500 }
    );
  }
}
