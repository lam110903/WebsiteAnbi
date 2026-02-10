import { NextRequest, NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.warn('⚠️ Cloudinary environment variables missing:', {
    hasCloudName: !!CLOUDINARY_CLOUD_NAME,
    hasApiKey: !!CLOUDINARY_API_KEY,
    hasApiSecret: !!CLOUDINARY_API_SECRET,
  });
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

const MONGODB_URI = process.env.MONGODB_URI;

export const runtime = 'nodejs';

// Interface cho Shop Image
interface IShopImage {
  _id?: ObjectId;
  name: string;
  description?: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  category?: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

type CloudinaryResult = {
  secure_url: string;
  public_id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
};

// GET - Lấy danh sách ảnh
export async function GET() {
  try {
    if (!MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI không được cấu hình' },
        { status: 500 }
      );
    }

    const client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('Anbicompany');
    const collection = db.collection('shopimages');

    const images = await collection
      .find({})
      .sort({ displayOrder: 1, createdAt: -1 })
      .toArray();

    await client.close();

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
    if (!MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI không được cấu hình' },
        { status: 500 }
      );
    }

    // Validate Cloudinary configuration
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      console.error('❌ Cloudinary configuration missing');
      return NextResponse.json(
        { 
          error: 'Cloudinary không được cấu hình. Vui lòng kiểm tra environment variables.',
          details: 'Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET'
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;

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
          if (error) {
            console.error('❌ Cloudinary upload error:', error);
            reject(error);
          } else {
            resolve(result as CloudinaryResult);
          }
        }
      );

      uploadStream.on('error', (error) => {
        console.error('❌ Cloudinary stream error:', error);
        reject(error);
      });

      uploadStream.end(buffer);
    });

    // Save to MongoDB
    const client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('Anbicompany');
    const collection = db.collection<IShopImage>('shopimages');

    const shopImage: IShopImage = {
      name,
      description,
      imageUrl: cloudinaryResult.secure_url,
      cloudinaryPublicId: cloudinaryResult.public_id,
      category,
      displayOrder,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(shopImage as unknown as Parameters<typeof collection.insertOne>[0]);
    await client.close();

    return NextResponse.json(
      {
        success: true,
        message: 'Ảnh đã được thêm thành công',
        data: { _id: result.insertedId, ...shopImage },
      },
      { status: 201 }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Lỗi POST shop images:', errorMessage);

    // Check for Cloudinary configuration error
    if (errorMessage.includes('cloud_name')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Lỗi cấu hình Cloudinary. Vui lòng kiểm tra environment variables.',
          details: 'Thiếu CLOUDINARY_CLOUD_NAME hoặc cấu hình Cloudinary không hợp lệ',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage || 'Lỗi khi tải ảnh lên',
        details: error instanceof Error ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}

// PUT - Cập nhật ảnh
export async function PUT(req: NextRequest) {
  try {
    if (!MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI không được cấu hình' },
        { status: 500 }
      );
    }

    // Validate Cloudinary configuration
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      console.error('❌ Cloudinary configuration missing');
      return NextResponse.json(
        { 
          error: 'Cloudinary không được cấu hình. Vui lòng kiểm tra environment variables.',
          details: 'Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET'
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const imageId = formData.get('imageId') as string;
    const file = formData.get('file') as File | null;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;

    if (!imageId || !name) {
      return NextResponse.json(
        { error: 'ID ảnh và tên ảnh là bắt buộc' },
        { status: 400 }
      );
    }

    const client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('Anbicompany');
    const collection = db.collection('shopimages');

    // Get current image data
    const currentImage = await collection.findOne({ _id: new ObjectId(imageId) });

    if (!currentImage) {
      await client.close();
      return NextResponse.json(
        { error: 'Ảnh không tìm thấy' },
        { status: 404 }
      );
    }

    let imageUrl = currentImage.imageUrl;
    let cloudinaryPublicId = currentImage.cloudinaryPublicId;

    // If new file uploaded, replace the old one
    if (file) {
      try {
        // Delete old image from Cloudinary
        if (currentImage.cloudinaryPublicId) {
          await cloudinary.uploader.destroy(currentImage.cloudinaryPublicId);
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
              if (error) {
                console.error('❌ Cloudinary upload error:', error);
                reject(error);
              } else {
                resolve(result as CloudinaryResult);
              }
            }
          );

          uploadStream.on('error', (error) => {
            console.error('❌ Cloudinary stream error:', error);
            reject(error);
          });

          uploadStream.end(buffer);
        });

        imageUrl = cloudinaryResult.secure_url;
        cloudinaryPublicId = cloudinaryResult.public_id;
      } catch (uploadError) {
        const uploadErrorMsg = uploadError instanceof Error ? uploadError.message : String(uploadError);
        console.error('❌ Lỗi upload ảnh mới:', uploadErrorMsg);
        await client.close();

        // Check for Cloudinary configuration error
        if (uploadErrorMsg.includes('cloud_name')) {
          return NextResponse.json(
            { 
              error: 'Lỗi cấu hình Cloudinary. Vui lòng kiểm tra environment variables.',
              details: 'Thiếu CLOUDINARY_CLOUD_NAME hoặc cấu hình Cloudinary không hợp lệ'
            },
            { status: 500 }
          );
        }

        return NextResponse.json(
          { error: 'Lỗi khi upload ảnh mới', details: uploadErrorMsg },
          { status: 500 }
        );
      }
    }

    // Update image in MongoDB
    const updateResult = await collection.updateOne(
      { _id: new ObjectId(imageId) },
      {
        $set: {
          name,
          description,
          imageUrl,
          cloudinaryPublicId,
          category,
          displayOrder,
          updatedAt: new Date(),
        },
      }
    );

    await client.close();

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { error: 'Ảnh không tìm thấy' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Ảnh đã được cập nhật thành công',
      data: {
        _id: imageId,
        name,
        description,
        imageUrl,
        cloudinaryPublicId,
        category,
        displayOrder,
        updatedAt: new Date(),
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Lỗi PUT shop images:', errorMessage);

    // Check for Cloudinary configuration error
    if (errorMessage.includes('cloud_name')) {
      return NextResponse.json(
        {
          success: false,
          error: 'Lỗi cấu hình Cloudinary. Vui lòng kiểm tra environment variables.',
          details: 'Thiếu CLOUDINARY_CLOUD_NAME hoặc cấu hình Cloudinary không hợp lệ',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Lỗi khi cập nhật ảnh', details: errorMessage },
      { status: 500 }
    );
  }
}

// DELETE - Xóa ảnh
export async function DELETE(req: NextRequest) {
  try {
    if (!MONGODB_URI) {
      return NextResponse.json(
        { error: 'MONGODB_URI không được cấu hình' },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(req.url);
    const imageId = searchParams.get('id');

    if (!imageId) {
      return NextResponse.json(
        { error: 'ID ảnh là bắt buộc' },
        { status: 400 }
      );
    }

    const client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('Anbicompany');
    const collection = db.collection('shopimages');

    // Get image data
    const image = await collection.findOne({ _id: new ObjectId(imageId) });

    if (!image) {
      await client.close();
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
      // Tiếp tục xóa từ DB ngay cả nếu Cloudinary fail
    }

    // Delete from MongoDB
    const deleteResult = await collection.deleteOne({ _id: new ObjectId(imageId) });

    await client.close();

    if (deleteResult.deletedCount === 0) {
      return NextResponse.json(
        { error: 'Ảnh không tìm thấy' },
        { status: 404 }
      );
    }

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
