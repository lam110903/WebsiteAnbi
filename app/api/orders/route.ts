import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';
import Cart, { ICartItem } from '@/lib/models/cart';
import { getAuthUser } from '@/lib/firebaseAdmin';
import { normalizePaymentMethod } from '@/lib/paymentMethodUtils';

// Lấy danh sách đơn hàng của user hoặc admin
export async function GET(req: NextRequest) {
  await dbConnect();
  const url = new URL(req.url);
  const type = url.searchParams.get('type');
  const all = url.searchParams.get('all');
  const query: Record<string, unknown> = {};
  // Nếu có all=true, public lấy tất cả đơn hàng
  if (all === 'true') {
    const orders = await Order.find({}).sort({ date: -1 });
    return NextResponse.json({ orders });
  }
  // Lọc đơn hàng phần cứng nếu có type=hardware
  if (type === 'hardware') {
    query['products'] = { $elemMatch: { category: 'hardware' } };
  }
  const orders = await Order.find(query).sort({ date: -1 });
  const mappedOrders = orders.map(order => {
    const paymentMethodRaw = order.paymentMethod || (order.info && order.info.delivery) || '';
    const paymentMethod = normalizePaymentMethod(paymentMethodRaw);
    return {
      ...order.toObject(),
      paymentMethod,
    };
  });
  return NextResponse.json({ orders: mappedOrders });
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
    finalTotal?: number;
    paymentMethod?: string;
  };
  console.log('[API][Orders][POST] Incoming body:', JSON.stringify(body));
  const { products, total, info, voucher, discount, finalTotal, paymentMethod } = body;

  // Ưu tiên lấy products từ payload gửi lên, chỉ fallback sang giỏ hàng server nếu không có products
  const serverCart = await Cart.findOne({ userId: user.uid }).lean();
  interface ProductWithCategory extends ICartItem {
    category?: string;
  }
  let finalProducts: ProductWithCategory[] = [];
  const getProductCategories = async (ids: string[]): Promise<{ _id: string; category?: string }[]> => {
    if (!ids.length) return [];
    const Product = (await import('@/lib/models/product')).default;
    // Loại bỏ undefined
    const validIds = ids.filter((id): id is string => typeof id === 'string');
    const dbProducts = await Product.find({ _id: { $in: validIds } }).lean();
    return dbProducts.map((p: { _id: string | { toString(): string }; category?: string | { toString(): string } }) => ({
      _id: typeof p._id === 'string' ? p._id : p._id.toString(),
      category: typeof p.category === 'string' ? p.category : p.category?.toString()
    }));
  };
  if (Array.isArray(products) && products.length > 0) {
    const productIds = products.map((p: Partial<ICartItem>) => p._id).filter((id: unknown): id is string => typeof id === 'string');
    const categories = await getProductCategories(productIds);
    finalProducts = (products as Partial<ICartItem>[]).map((p: Partial<ICartItem>) => {
      const found = categories.find((c) => c._id === p._id);
      return {
        _id: p._id as string,
        name: p.name || '',
        image: p.image || '',
        stock: typeof p.stock === 'number' ? p.stock : 0,
        quantity: typeof p.quantity === 'number' ? p.quantity : 1,
        price: typeof p.price === 'number' ? p.price : 0,
        originalPrice: typeof p.originalPrice === 'number' ? p.originalPrice : undefined,
        category: found?.category,
        selectedVersion: p.selectedVersion,
        selectedColor: p.selectedColor,
        selectedVersionImage: p.selectedVersionImage,
        selectedColorImage: p.selectedColorImage,
        selectedColorCode: p.selectedColorCode,
        versions: p.versions,
        colors: p.colors,
      };
    });
  } else if (serverCart && Array.isArray(serverCart.items)) {
    const productIds = serverCart.items.map((p: ICartItem) => p._id).filter((id: unknown): id is string => typeof id === 'string');
    const categories = await getProductCategories(productIds);
    finalProducts = (serverCart.items as ICartItem[]).map((p: ICartItem) => {
      const found = categories.find((c) => c._id === p._id);
      return {
        ...p,
        category: found?.category,
        selectedVersion: p.selectedVersion,
        selectedColor: p.selectedColor,
        selectedVersionImage: p.selectedVersionImage,
        selectedColorImage: p.selectedColorImage,
        selectedColorCode: p.selectedColorCode,
        versions: p.versions,
        colors: p.colors,
      };
    });
  }

  const computedTotal = finalProducts.reduce((acc: number, p) => acc + (Number(p.price || 0) * Number(p.quantity || 0)), 0);
  
  // Log variant fields để debug
  console.log('[API][Orders][POST] finalProducts with variants:', finalProducts.map((p: ProductWithCategory) => ({
    _id: p._id,
    name: p.name,
    selectedVersion: p.selectedVersion,
    selectedColor: p.selectedColor,
    selectedColorCode: p.selectedColorCode,
  })));
  
  // Nếu client gửi finalTotal (tổng tiền đã giảm), ưu tiên dùng, nếu không thì tự tính
  const paidTotal = typeof finalTotal === 'number' ? finalTotal : (typeof total === 'number' && total === computedTotal) ? total : computedTotal;

  // Nếu có voucher và discount, lưu discount vào voucher.discount để client lấy đúng mức giảm
  if (voucher && typeof discount === 'number') {
    voucher.discount = discount;
  }
  // Sinh orderCode là số nguyên dương duy nhất (timestamp + random)
  let orderCode = Date.now();
  // Đảm bảo không trùng lặp (tối thiểu 6 chữ số, tối đa 15 chữ số)
  orderCode = Number(String(orderCode) + String(Math.floor(Math.random() * 1000)).padStart(3, '0'));
  const order = new Order({
    userId: user.uid,
    products: finalProducts,
    submittedProducts: finalProducts, // Lưu vào submittedProducts để giữ lại tất cả variant fields
    total: computedTotal,
    finalTotal: paidTotal,
    info,
    voucher,
    discount,
    status: 'pending',
    paymentMethod: normalizePaymentMethod(typeof paymentMethod === 'string' ? paymentMethod : ''),
    orderCode
  });
  await order.save();
  console.log('[API][Orders][POST] Saved order _id:', order._id, 'submittedProducts count:', (order.submittedProducts || []).length, 'with variants:', order.submittedProducts?.map((p: { name?: string; selectedVersion?: string; selectedColor?: string; selectedColorCode?: string }) => ({
    name: p.name,
    selectedVersion: p.selectedVersion,
    selectedColor: p.selectedColor,
    selectedColorCode: p.selectedColorCode
  })));
  return NextResponse.json({ success: true, order });
}
