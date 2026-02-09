import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Promotion from '@/lib/models/promotion';
import Product from '@/lib/models/product';

// POST - Tạo khuyến mãi mới
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const { name, price, image, productIds } = body;

    // Validate dữ liệu
    if (!name || price === undefined || !image || !productIds || productIds.length === 0) {
      console.error('Missing required fields:', { name, price, image, productIds });
      return NextResponse.json(
        { success: false, message: 'Vui lòng điền đầy đủ thông tin' },
        { status: 400 }
      );
    }

    // Verify that all product IDs exist
    const products = await Product.find({ _id: { $in: productIds } });
    if (products.length !== productIds.length) {
      return NextResponse.json(
        { success: false, message: 'Một hoặc nhiều sản phẩm không tồn tại' },
        { status: 400 }
      );
    }

    // Create new promotion
    const promotion = new Promotion({
      name,
      price: parseFloat(price),
      image,
      productIds,
      active: true
    });

    await promotion.save();

    return NextResponse.json(
      {
        success: true,
        message: 'Tạo khuyến mãi thành công!',
        data: promotion
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating promotion:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi khi tạo khuyến mãi', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// GET - Lấy danh sách khuyến mãi
export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('active') === 'true';

    const query: Record<string, unknown> = {};
    if (activeOnly) {
      query.active = true;
    }

    const promotions = await Promotion.find(query)
      .populate('productIds')
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      data: promotions
    });
  } catch (error) {
    console.error('Error fetching promotions:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi khi lấy khuyến mãi' },
      { status: 500 }
    );
  }
}
