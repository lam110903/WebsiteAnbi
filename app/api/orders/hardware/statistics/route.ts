import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/lib/models/order';

// Định nghĩa kiểu Order đơn giản cho thống kê
type OrderStat = {
  status: string;
  paymentStatus: string;
  finalTotal?: number;
  total?: number;
  cost?: number;
  date?: Date | string;
};
// Helper để tính doanh thu, lợi nhuận, số đơn thành công, đã hủy
function calcStats(orders: OrderStat[]) {
  let revenue = 0;
  let profit = 0;
  let success = 0;
  let canceled = 0;
  for (const order of orders) {
    if (order.status === 'canceled') {
      canceled++;
      continue;
    }
    if (order.status === 'delivered' && order.paymentStatus === 'paid') {
      revenue += order.finalTotal || order.total || 0;
      profit += (order.finalTotal || order.total || 0) - (order.cost || 0); // cost là giá vốn, cần có trường này trong DB
      success++;
    }
  }
  return { revenue, profit, success, canceled };
}

function isSameDay(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}
function isSameWeek(d1: Date, d2: Date) {
  const onejan = new Date(d1.getFullYear(),0,1);
  const week1 = Math.ceil((((d1.getTime() - onejan.getTime())/86400000) + onejan.getDay()+1)/7);
  const week2 = Math.ceil((((d2.getTime() - onejan.getTime())/86400000) + onejan.getDay()+1)/7);
  return d1.getFullYear() === d2.getFullYear() && week1 === week2;
}
function isSameMonth(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();
}

export async function GET() {
  await dbConnect();
  // Không cần xác thực, public thống kê tất cả đơn hàng
  const orders = await Order.find({}).lean();
  // Chỉ lấy các đơn đã giao hàng hoặc đã thanh toán (hỗ trợ cả tiếng Việt và tiếng Anh)
  const isPaid = (status: string) => status === 'paid' || status === 'Đã thanh toán';
  const isDelivered = (status: string) => status === 'delivered' || status === 'Đã giao hàng';
  const filteredOrders = orders.filter(o => isPaid(o.status) || isDelivered(o.status));
  const now = new Date();
  const todayOrders = filteredOrders.filter(o => o.date && isSameDay(new Date(o.date), now));
  const weekOrders = filteredOrders.filter(o => o.date && isSameWeek(new Date(o.date), now));
  const monthOrders = filteredOrders.filter(o => o.date && isSameMonth(new Date(o.date), now));
  // Thống kê số lượng đơn đã thanh toán và đã giao hàng
  const paidCount = filteredOrders.filter(o => isPaid(o.status)).length;
  const deliveredCount = filteredOrders.filter(o => isDelivered(o.status)).length;
  // Tính doanh thu và lợi nhuận từ các đơn đã giao hàng hoặc đã thanh toán
  function calcRevenueProfit(list: OrderStat[]) {
    let revenue = 0;
    let profit = 0;
    for (const order of list) {
      revenue += order.finalTotal || order.total || 0;
      profit += (order.finalTotal || order.total || 0) - (order.cost || 0);
    }
    return { revenue, profit };
  }
  return NextResponse.json({
    today: { ...calcStats(todayOrders), ...calcRevenueProfit(todayOrders) },
    week: { ...calcStats(weekOrders), ...calcRevenueProfit(weekOrders) },
    month: { ...calcStats(monthOrders), ...calcRevenueProfit(monthOrders) },
    total: { ...calcStats(filteredOrders), ...calcRevenueProfit(filteredOrders) },
    paidCount,
    deliveredCount,
  });
}
