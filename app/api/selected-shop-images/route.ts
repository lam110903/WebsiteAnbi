import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose, { Schema, model, Document } from 'mongoose';

export const runtime = 'nodejs';

// Interface cho Selected Shop Image
interface ISelectedShopImage extends Document {
  imageId: string;
  link: string;
  displayOrder: number;
  createdAt?: Date;
  updatedAt?: Date;
}

// Schema cho Selected Shop Image
const SelectedShopImageSchema = new Schema(
  {
    imageId: {
      type: String,
      required: true,
    },
    link: {
      type: String,
      trim: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const SelectedShopImage =
  mongoose.models.SelectedShopImage ||
  model<ISelectedShopImage>('SelectedShopImage', SelectedShopImageSchema);

// GET - Lấy danh sách ảnh đã chọn
export async function GET() {
  try {
    await connectDB();

    const selectedImages = await SelectedShopImage.find()
      .sort({ displayOrder: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: selectedImages,
    });
  } catch (error) {
    console.error('Lỗi khi lấy ảnh đã chọn:', error);
    return NextResponse.json(
      { success: false, error: 'Lỗi khi lấy danh sách ảnh' },
      { status: 500 }
    );
  }
}

// POST - Lưu danh sách ảnh đã chọn
export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const body = await req.json();
    const { selectedImages } = body;

    if (!Array.isArray(selectedImages)) {
      return NextResponse.json(
        { success: false, error: 'selectedImages phải là một mảng' },
        { status: 400 }
      );
    }

    // Xóa tất cả ảnh cũ
    await SelectedShopImage.deleteMany({});

    // Thêm ảnh mới
    const saved = await SelectedShopImage.insertMany(selectedImages);

    return NextResponse.json({
      success: true,
      message: `Đã lưu ${saved.length} ảnh`,
      data: saved,
    });
  } catch (error) {
    console.error('Lỗi khi lưu ảnh đã chọn:', error);
    return NextResponse.json(
      { success: false, error: 'Lỗi khi lưu danh sách ảnh' },
      { status: 500 }
    );
  }
}

// DELETE - Xóa tất cả ảnh đã chọn
export async function DELETE() {
  try {
    await connectDB();

    const result = await SelectedShopImage.deleteMany({});

    return NextResponse.json({
      success: true,
      message: `Đã xóa ${result.deletedCount} ảnh`,
    });
  } catch (error) {
    console.error('Lỗi khi xóa ảnh đã chọn:', error);
    return NextResponse.json(
      { success: false, error: 'Lỗi khi xóa danh sách ảnh' },
      { status: 500 }
    );
  }
}
