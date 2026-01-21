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
    // Thử tìm đơn hàng chỉ theo _id (không cần userId) để cảnh báo nếu userId không khớp
    const orderById = await Order.findOne({ _id: parsedOrderId }).lean();
    if (orderById) {
      console.log('[API][Order Detail] Đơn hàng tồn tại nhưng userId không khớp! order.userId:', orderById.userId, '| user.uid:', user.uid);
      return NextResponse.json({ error: 'Order found but userId mismatch', orderUserId: orderById.userId, currentUserId: user.uid }, { status: 403 });
    }
    console.log('[API][Order Detail] Không tìm thấy đơn hàng với _id:', orderId, 'và userId:', user.uid);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  console.log('[API][Order Detail] DB result: FOUND, orderId:', order._id, '| userId:', order.userId);
  return NextResponse.json({ order });
}
