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
  // Chỉ cho phép admin xóa đơn hàng
  if (!user.admin && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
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
import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';
import { getAuthUser } from '@/lib/firebaseAdmin';
import { Types } from 'mongoose';

// Lấy chi tiết đơn hàng theo id
// ...existing code...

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

  const baseQuery: { userId: string; _id?: string | Types.ObjectId } = { userId: user.uid };
  let parsedOrderId: string | Types.ObjectId = orderId;
  if (orderId && Types.ObjectId.isValid(orderId)) {
    parsedOrderId = new Types.ObjectId(orderId);
  }
  baseQuery._id = parsedOrderId;

  console.log('[API][Order Detail] params.id:', orderId, '| user:', user.uid, '| baseQuery:', baseQuery);
  const order = await Order.findOne(baseQuery).lean();
  if (!order) {
    // ...existing code...
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  console.log('[API][Order Detail] DB result: FOUND, orderId:', order._id, '| userId:', order.userId);

  // Chuẩn hóa dữ liệu trả về cho client
  const info = order.info || {};
  const voucher = order.voucher || {};
  const discount = order.discount || 0;
  const paymentMethod = order.info?.delivery || '';

  // Gộp dữ liệu trả về
  const responseOrder = {
    _id: order._id,
    userId: order.userId,
    date: order.date,
    products: order.products,
    total: order.total,
    finalTotal: order.finalTotal,
    status: order.status,
    fullName: info.name || '',
    address: [info.address, info.ward, info.district, info.city].filter(Boolean).join(', '),
    phone: info.phone || '',
    email: info.email || '',
    paymentMethod,
    vouchers: voucher.code ? [{ code: voucher.code, description: voucher.title || '', discount }] : [],
    voucher: voucher.code ? { code: voucher.code, discount: voucher.discount || 0 } : undefined,
    note: info.note || '',
  };
  return NextResponse.json({ order: responseOrder });
}
