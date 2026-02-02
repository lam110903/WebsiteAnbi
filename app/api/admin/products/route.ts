import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/lib/models/product';
import Category from '@/lib/models/category';
import Manufacturer from '@/lib/models/manufacturer';

// GET - Lấy danh sách sản phẩm
export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const saleOnly = searchParams.get('sale') === 'true';

    let query: Record<string, unknown> = {};

    // Nếu sale=true, lọc các sản phẩm có isSale hoặc isDiscount = true
    if (saleOnly) {
      query = {
        $or: [
          { isSale: true },
          { isDiscount: true },
        ],
      };
    }

    const products = await Product.find(query).populate('category').populate('manufacturer');
    return NextResponse.json({ success: true, data: products });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch products' }, { status: 500 });
  }
}

// POST - Tạo sản phẩm mới
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    
    console.log('Received body:', body);

    // Validate dữ liệu
    const { name, description, image, subImages, colors, version, versions, originalPrice, sellingPrice, stock, category, manufacturer, rating, isFeatured, isSale, isDiscount, comments } = body;

    if (!name || !originalPrice || !sellingPrice || !category || !manufacturer) {
      console.error('Missing fields:', { name, originalPrice, sellingPrice, category, manufacturer });
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    const product = new Product({
      name,
      description,
      image,
      subImages: subImages || [],
      colors: colors || [],
      version,
      versions: versions || [],
      originalPrice: Number(originalPrice),
      sellingPrice: Number(sellingPrice),
      stock: Number(stock) || 0,
      category,
      manufacturer,
      rating: Number(rating) || 0,
      isFeatured: isFeatured || false,
      isSale: isSale || false,
      isDiscount: isDiscount || false,
      comments: comments || [],
      views: 0,
      sold: 0,
    });

    await product.save();
    await product.populate(['category', 'manufacturer']);

    console.log('Product created successfully:', product);
    return NextResponse.json({ success: true, data: product }, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ success: false, error: 'Failed to create product', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
}

// PUT - Cập nhật sản phẩm
export async function PUT(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    // Xử lý các giá trị số
    if (updateData.originalPrice) updateData.originalPrice = Number(updateData.originalPrice);
    if (updateData.sellingPrice) updateData.sellingPrice = Number(updateData.sellingPrice);
    if (updateData.stock !== undefined) updateData.stock = Number(updateData.stock);
    if (updateData.rating !== undefined) updateData.rating = Number(updateData.rating);

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true })
      .populate('category')
      .populate('manufacturer');

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ success: false, error: 'Failed to update product' }, { status: 500 });
  }
}

// DELETE - Xóa sản phẩm
export async function DELETE(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Product ID is required' }, { status: 400 });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete product' }, { status: 500 });
  }
}
