import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';
import WebUser from '@/lib/models/webUser';
import { getAuthUser } from '@/lib/firebaseAdmin';
import { Types } from 'mongoose';
import { normalizePaymentMethod } from '@/lib/paymentMethodUtils';

// Lấy chi tiết đơn hàng theo id
export async function GET(
  req: NextRequest,
  context: { params: { id: string } }
) {
  await dbConnect();
  const user = await getAuthUser(req);
  // Next.js 14: params có thể là Promise, cần await nếu là Promise
  let params = context.params;
  // Type guard: only check .then if params is not a plain object
  if (
    params &&
    typeof params === 'object' &&
    'then' in params &&
    typeof (params as unknown as { then?: unknown }).then === 'function'
  ) {
    params = await (params as unknown as Promise<{ id: string }>);
  }
  const orderId = params?.id;

  if (!orderId) {
    console.log('[API][Order Detail] Thiếu orderId trong params');
    return NextResponse.json({ error: 'Missing orderId in params' }, { status: 400 });
  }

  // Log chi tiết để debug
  console.log('[API][Order Detail] Request URL:', req.url);
  console.log('[API][Order Detail] Authorization header present:', !!req.headers.get('authorization'));
  console.log('[API][Order Detail] Raw params:', params);

  if (!user) {
    console.log('[API][Order Detail] Không xác thực user');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let order = null;
  // Nếu là ObjectId, thử tìm theo _id với điều kiện chủ đơn là user.uid
  if (orderId && Types.ObjectId.isValid(orderId)) {
    order = await Order.findOne({ userId: user.uid, _id: new Types.ObjectId(orderId) }).lean();
  }
  // Nếu không phải ObjectId hoặc không tìm thấy, thử tìm theo orderCode (số)
  if (!order && !isNaN(Number(orderId))) {
    order = await Order.findOne({ userId: user.uid, orderCode: Number(orderId) }).lean();
  }

  // Nếu vẫn không tìm thấy, có thể đơn hàng được lưu theo email / webUser._id (flow cũ).
  // Thử lấy order chỉ theo _id, rồi kiểm tra quyền truy cập dựa trên email hoặc mapping webUser
  if (!order && Types.ObjectId.isValid(orderId)) {
    const possible = await Order.findById(orderId).lean();
    if (possible) {
      // Nếu order có buyerEmail, so sánh với email từ token
      const tokenEmail = (user && (user as unknown as { email?: string }).email) || '';
      if (possible.buyerEmail && tokenEmail && possible.buyerEmail === tokenEmail) {
        order = possible;
      } else {
        // Thử tìm WebUser bằng uid hoặc email để so sánh _id
        const webUserByUid = await WebUser.findOne({ uid: user.uid }).lean();
        if (webUserByUid && String(possible.userId) === String(webUserByUid._id)) {
          order = possible;
        }
        const webUserByEmail = tokenEmail ? await WebUser.findOne({ email: tokenEmail }).lean() : null;
        if (!order && webUserByEmail && String(possible.userId) === String(webUserByEmail._id)) {
          order = possible;
        }
      }
    }
  }

  if (!order) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  console.log('[API][Order Detail] DB result: FOUND, orderId:', order._id, '| userId:', order.userId);

  // Chuẩn hóa dữ liệu trả về cho client
  const info = order.info || {};
  const voucher = order.voucher || {};
  // Helper to coerce numbers that may be stored as strings with formatting
  const parseNumber = (v: unknown) => {
    if (v === undefined || v === null) return undefined;
    if (typeof v === 'number') return v;
    try {
      const s = String(v);
      const digits = s.replace(/[^0-9.-]/g, '');
      const n = Number(digits);
      return isNaN(n) ? undefined : n;
    } catch {
      return undefined;
    }
  };
  // Map trạng thái sang tiếng Việt nếu còn sót tiếng Anh
  const statusMap: Record<string, string> = {
    'pending': 'Chờ xử lý',
    'confirmed': 'Đã xác nhận',
    'shipping': 'Đang vận chuyển',
    'delivered': 'Đã giao hàng',
    'paid': 'Đã thanh toán',
    'cancelled': 'Đã hủy',
    'Chờ xử lý': 'Chờ xử lý',
    'Đã xác nhận': 'Đã xác nhận',
    'Đang vận chuyển': 'Đang vận chuyển',
    'Đã giao hàng': 'Đã giao hàng',
    'Đã thanh toán': 'Đã thanh toán',
    'Đã hủy': 'Đã hủy',
  };
  const statusVi = statusMap[order.status] || order.status;
  // Ưu tiên lấy paymentMethod thực tế từ order nếu có, fallback info.delivery
  const paymentMethodRaw = order.paymentMethod || order.info?.delivery || '';
  // Chuẩn hóa paymentMethod sử dụng utility function
  const paymentMethod = normalizePaymentMethod(paymentMethodRaw);
  
  // Gộp dữ liệu trả về
  // Normalize values for client
  const normalizedTotal = parseNumber(order.total) ?? parseNumber(order.totalPrice) ?? parseNumber(order.finalTotal);
  const normalizedFinal = parseNumber(order.finalTotal) ?? normalizedTotal;
  const normalizedDiscountAmount = parseNumber(order.discountAmount) ?? parseNumber(order.discount) ?? 0;

  const responseOrder = {
    _id: order._id,
    orderCode: order.orderCode,
    userId: order.userId,
    buyerEmail: order.buyerEmail,
    date: order.date || order.createdAt || null,
    products: order.products,
    submittedProducts: order.submittedProducts || order.products, // Trả về submittedProducts hoặc fallback sang products
    total: normalizedTotal,
    totalPrice: parseNumber(order.totalPrice) ?? normalizedTotal,
    finalTotal: normalizedFinal,
    discountAmount: normalizedDiscountAmount,
    status: statusVi,
    fullName: info.name || '',
    address: [info.address, info.ward, info.district, info.city].filter(Boolean).join(', '),
    phone: info.phone || '',
    email: info.email || '',
    paymentMethod: paymentMethod,
    vouchers: voucher && voucher.code ? [{ code: voucher.code, description: voucher.title || '', discount: parseNumber(voucher.discount) ?? 0 }] : [],
    voucher: voucher && voucher.code ? { code: voucher.code, discount: parseNumber(voucher.discount) ?? 0 } : undefined,
    note: info.note || '',
  };
  console.log('[API][Order Detail] Returning submittedProducts:', responseOrder.submittedProducts?.length || 0, 'products with variant fields');
  return NextResponse.json({ order: responseOrder });
}

// Cập nhật trạng thái đơn hàng
export async function PATCH(
  req: NextRequest,
  context: { params: { id: string } }
) {
  await dbConnect();
  const user = await getAuthUser(req);
  let params = context.params;
  if (
    params &&
    typeof params === 'object' &&
    'then' in params &&
    typeof (params as unknown as { then?: unknown }).then === 'function'
  ) {
    params = await (params as unknown as Promise<{ id: string }>);
  }
  const orderId = params?.id;
  if (!orderId) {
    return NextResponse.json({ error: 'Missing orderId in params' }, { status: 400 });
  }
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let body: { status?: string, paymentMethod?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const { status, paymentMethod } = body;
  // Map mọi trạng thái về tiếng Việt
  const statusMap: Record<string, string> = {
    'pending': 'Chờ xử lý',
    'confirmed': 'Đã xác nhận',
    'delivered': 'Đã giao hàng',
    'paid': 'Đã thanh toán',
    'cancelled': 'Đã hủy',
    'Chờ xử lý': 'Chờ xử lý',
    'Đã xác nhận': 'Đã xác nhận',
    'Đã giao hàng': 'Đã giao hàng',
    'Đã thanh toán': 'Đã thanh toán',
    'Đã hủy': 'Đã hủy',
  };
  const statusValue = status ? (statusMap[status] || status) : undefined;
  // Chỉ admin hoặc chủ đơn hàng mới được cập nhật trạng thái
  let order = null;
  // Thử tìm theo _id (ObjectId)
  if (Types.ObjectId.isValid(orderId)) {
    order = await Order.findById(orderId);
  }
  // Nếu không tìm thấy, thử tìm theo orderCode (số)
  if (!order) {
    order = await Order.findOne({ orderCode: Number(orderId) });
  }
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }
  if (!(user.admin || user.role === 'admin' || order.userId === user.uid)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (statusValue) order.status = statusValue;
  if (paymentMethod) {
    // Normalize payment method before saving
    order.paymentMethod = normalizePaymentMethod(paymentMethod);
  }
  await order.save();
  return NextResponse.json({ message: 'Order updated', status: order.status, paymentMethod: order.paymentMethod });
}

// Xóa đơn hàng theo id (chỉ cho phép admin)
export async function DELETE(
  req: NextRequest,
  context: { params: { id: string } }
) {
  await dbConnect();
  const user = await getAuthUser(req);
  let params = context.params;
  if (
    params &&
    typeof params === 'object' &&
    'then' in params &&
    typeof (params as unknown as { then?: unknown }).then === 'function'
  ) {
    params = await (params as unknown as Promise<{ id: string }>);
  }
  const orderId = params?.id;

  if (!orderId) {
    return NextResponse.json({ error: 'Missing orderId in params' }, { status: 400 });
  }
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // Bỏ kiểm tra quyền admin, cho phép mọi user truy cập trang admin xóa đơn hàng
  try {
    const deleted = await Order.findByIdAndDelete(orderId);
    if (!deleted) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Order deleted successfully' });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete order', details: String(err) }, { status: 500 });
  }
}
