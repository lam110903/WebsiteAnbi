import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Promotion from '@/lib/models/promotion';
import Product from '@/lib/models/product';

// GET - Lấy chi tiết một khuyến mãi
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    
    const promotion = await Promotion.findById(id).populate('productIds');

    if (!promotion) {
      return NextResponse.json(
        { success: false, message: 'Khuyến mãi không tồn tại' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: promotion
    });
  } catch (error) {
    console.error('Error fetching promotion:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi khi lấy khuyến mãi' },
      { status: 500 }
    );
  }
}

// PUT - Cập nhật khuyến mãi
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { name, price, image, productIds } = body;

    // Validate dữ liệu
    if (!name || price === undefined || !image || !productIds || productIds.length === 0) {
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

    const promotion = await Promotion.findByIdAndUpdate(
      id,
      {
        name,
        price: parseFloat(price),
        image,
        productIds
      },
      { new: true }
    ).populate('productIds');

    if (!promotion) {
      return NextResponse.json(
        { success: false, message: 'Khuyến mãi không tồn tại' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật khuyến mãi thành công!',
      data: promotion
    });
  } catch (error) {
    console.error('Error updating promotion:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi khi cập nhật khuyến mãi' },
      { status: 500 }
    );
  }
}

// DELETE - Xóa khuyến mãi
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    
    console.log('Deleting promotion with ID:', id);
    
    const promotion = await Promotion.findByIdAndDelete(id);

    if (!promotion) {
      console.log('Promotion not found for ID:', id);
      return NextResponse.json(
        { success: false, message: 'Khuyến mãi không tồn tại' },
        { status: 404 }
      );
    }

    console.log('Promotion deleted successfully:', promotion._id);
    
    return NextResponse.json({
      success: true,
      message: 'Xóa khuyến mãi thành công!'
    });
  } catch (error) {
    console.error('Error deleting promotion:', error);
    return NextResponse.json(
      { success: false, message: 'Lỗi khi xóa khuyến mãi' },
      { status: 500 }
    );
  }
}
