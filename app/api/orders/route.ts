import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';
import Cart, { ICartItem } from '@/lib/models/cart';
import { getAuthUser } from '@/lib/firebaseAdmin';

// Lấy danh sách đơn hàng của user
export async function GET(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orders = await Order.find({ userId: user.uid }).sort({ date: -1 });
  return NextResponse.json({ orders });
}

// Tạo đơn hàng mới
export async function POST(req: NextRequest) {
  await dbConnect();
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json() as {
    products?: Partial<ICartItem>[];
    total?: number;
    info?: Record<string, unknown> | null;
    voucher?: Record<string, unknown> | null;
    discount?: number;
  };
  console.log('[API][Orders][POST] Incoming body:', JSON.stringify(body));
  const { products, total, info, voucher, discount } = body;

  // Ưu tiên lấy products từ payload gửi lên, chỉ fallback sang giỏ hàng server nếu không có products
  const serverCart = await Cart.findOne({ userId: user.uid }).lean();
  let finalProducts: ICartItem[] = [];
  if (Array.isArray(products) && products.length > 0) {
    finalProducts = (products as Partial<ICartItem>[]).map(p => ({
      _id: p._id as string,
      name: p.name || '',
      image: p.image || '',
      stock: typeof p.stock === 'number' ? p.stock : 0,
      quantity: typeof p.quantity === 'number' ? p.quantity : 1,
      price: typeof p.price === 'number' ? p.price : 0,
      originalPrice: typeof p.originalPrice === 'number' ? p.originalPrice : undefined
    }));
  } else if (serverCart && Array.isArray(serverCart.items)) {
    finalProducts = serverCart.items as ICartItem[];
  }

  const computedTotal = finalProducts.reduce((acc: number, p: ICartItem) => acc + (Number(p.price || 0) * Number(p.quantity || 0)), 0);
  const finalTotal = (typeof total === 'number' && total === computedTotal) ? total : computedTotal;

  const order = new Order({
    userId: user.uid,
    products: finalProducts,
    total: finalTotal,
    info,
    voucher,
    discount,
    status: 'pending'
  });
  await order.save();
  console.log('[API][Orders][POST] Saved order _id:', order._id, 'products count:', (order.products || []).length);
  return NextResponse.json({ success: true, order });
}
