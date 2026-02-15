// PUT: Cập nhật toàn bộ giỏ hàng (danh sách sản phẩm đã chọn)
export async function PUT(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { items } = await req.json();
  let cart = await Cart.findOne({ userId: user.uid });
  if (!cart) cart = new Cart({ userId: user.uid, items: [] });
  cart.items = Array.isArray(items) ? items : [];
  await cart.save();
  return NextResponse.json({ success: true, cart: cart.items });
}
import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Cart, { ICartItem } from '../../../lib/models/cart';
import { getAuthUser } from '@/lib/firebaseAdmin';

// GET: Lấy giỏ hàng của user
export async function GET(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const cart = await Cart.findOne({ userId: user.uid });
  return NextResponse.json({ cart: cart ? cart.items : [] });
}

// POST: Thêm/cập nhật sản phẩm vào giỏ hàng
export async function POST(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { product, action } = await req.json();
  console.log('🛒 API POST /cart received product:', JSON.stringify(product, null, 2));
  let cart = await Cart.findOne({ userId: user.uid });
  if (!cart) cart = new Cart({ userId: user.uid, items: [] });
  
  // Tìm sản phẩm dựa trên _id, selectedVersion, và selectedColor
  const idx = cart.items.findIndex((item: ICartItem) => 
    item._id === product._id && 
    item.selectedVersion === product.selectedVersion && 
    item.selectedColor === product.selectedColor
  );
  
  if (idx >= 0) {
    if (action === 'increment') {
      cart.items[idx].quantity = (cart.items[idx].quantity || 1) + 1;
    } else if (action === 'decrement') {
      cart.items[idx].quantity = Math.max((cart.items[idx].quantity || 1) - 1, 1);
    } else {
      // Mặc định: cộng dồn số lượng
      cart.items[idx].quantity = (cart.items[idx].quantity || 1) + (product.quantity || 1);
    }
  } else {
    // Đảm bảo tất cả field cần thiết được lưu
    const newItem: ICartItem = {
      _id: product._id,
      name: product.name,
      image: product.image,
      subImages: product.subImages,
      stock: product.stock,
      quantity: product.quantity || 1,
      price: product.price,
      originalPrice: product.originalPrice,
      selectedVersion: product.selectedVersion,
      selectedColor: product.selectedColor,
      selectedVersionImage: product.selectedVersionImage,
      selectedColorImage: product.selectedColorImage,
      selectedColorCode: product.selectedColorCode,
      versions: product.versions,
      colors: product.colors
    };
    console.log('📦 Adding new item to cart:', JSON.stringify(newItem, null, 2));
    cart.items.push(newItem);
  }
  await cart.save();
  console.log('✅ Cart after save:', JSON.stringify(cart.items, null, 2));
  return NextResponse.json({ success: true, cart: cart.items });
}


// Xóa sản phẩm khỏi giỏ hàng
export async function DELETE(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const cart = await Cart.findOne({ userId: user.uid });
  if (cart) {
    if (body && body.all) {
      cart.items = [];
    } else if (body && body.productId) {
      // Xóa dựa trên _id, selectedVersion, và selectedColor
      cart.items = cart.items.filter((item: ICartItem) => 
        !(item._id === body.productId && 
          item.selectedVersion === body.selectedVersion && 
          item.selectedColor === body.selectedColor)
      );
    }
    await cart.save();
    return NextResponse.json({ success: true, cart: cart.items });
  }
  return NextResponse.json({ success: true, cart: [] });
}
