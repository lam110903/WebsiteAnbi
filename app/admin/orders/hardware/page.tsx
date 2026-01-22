"use client";
import React, { useEffect, useState } from "react";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";
import { format } from "date-fns";


interface Voucher {
  code: string;
  discount?: number;
  description?: string;
}
interface OrderInfo {
  name?: string;
  phone?: string;
  city?: string;
  district?: string;
  ward?: string;
  address?: string;
  delivery?: string;
  email?: string;
  note?: string;
}
interface Product {
  _id: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
  originalPrice?: number;
}

interface Order {
  _id: string;
  userId: string;
  date: string;
  products: Product[];
  total: number;
  status: keyof typeof statusConfig;
  fullName?: string;
  address?: string;
  phone?: string;
  email?: string;
  paymentMethod?: string;
  vouchers?: Voucher[];
  voucher?: Voucher;
  discount?: number;
  info?: OrderInfo;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Chờ xử lý", color: "bg-yellow-100 text-yellow-700" },
  confirmed: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-700" },
  shipping: { label: "Đang vận chuyển", color: "bg-purple-100 text-purple-700" },
  delivered: { label: "Đã giao hàng", color: "bg-indigo-100 text-indigo-700" },
  paid: { label: "Đã thanh toán", color: "bg-green-100 text-green-700" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-700" },
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}


export default function HardwareOrdersPage() {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  // State cho modal xác nhận xóa
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string>("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { user } = useFirebaseAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        if (!user) {
          setOrders([]);
          setLoading(false);
          return;
        }
        const token = await user.getIdToken();
        const res = await fetch("/api/orders?all=true", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        const data = await res.json();
        console.log('orders:', data.orders);
        setOrders(data.orders || []);
      } catch {
        setOrders([]);
      }
      setLoading(false);
    };
    fetchOrders();
  }, [user]);

  const [message, setMessage] = useState<string>("");
  const handleAction = async (orderId: string, action: string) => {
    // Xác nhận trước khi cập nhật trạng thái (trừ khi xóa)
    if (action !== "delete") {
      let actionLabel = "";
      switch (action) {
        case "confirmed": actionLabel = "xác nhận"; break;
        case "shipping": actionLabel = "vận chuyển"; break;
        case "delivered": actionLabel = "đã giao hàng"; break;
        case "paid": actionLabel = "đã thanh toán"; break;
        case "cancelled": actionLabel = "hủy"; break;
        default: actionLabel = action;
      }
      if (!window.confirm(`Bạn có chắc chắn muốn chuyển trạng thái đơn hàng sang "${actionLabel}"?`)) {
        return;
      }
    }
    setActionLoading(orderId + action);
    setMessage("");
    try {
      if (!user) {
        setMessage("Bạn chưa đăng nhập!");
        setActionLoading("");
        return;
      }
      const token = await user.getIdToken();
      const method = action === "delete" ? "DELETE" : "PATCH";
      const body = action === "delete" ? undefined : JSON.stringify({ status: action });
      const res = await fetch(`/api/orders/${orderId}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body,
      });
      if (res.ok) {
        setOrders((orders) =>
          action === "delete"
            ? orders.filter((o) => o._id !== orderId)
            : orders.map((o) => (o._id === orderId ? { ...o, status: action } : o))
        );
        setMessage("Cập nhật thành công!");
        // Nếu đang xem chi tiết đơn hàng thì cập nhật luôn selectedOrder
        if (selectedOrder && selectedOrder._id === orderId && action !== "delete") {
          setSelectedOrder({ ...selectedOrder, status: action });
        }
        if (action === "delete") {
          setShowDetail(false);
        }
      } else {
        const err = await res.json().catch(() => ({}));
        setMessage(err?.message || "Có lỗi xảy ra!");
      }
    } catch (e) {
      setMessage("Có lỗi xảy ra!");
    }
    setActionLoading("");
  };

  // Lọc và tìm kiếm
  const filteredOrders: Order[] = orders.filter((order) => {
    const keyword = search.trim().toLowerCase();
    const match =
      order._id.toLowerCase().includes(keyword) ||
      (order.fullName && order.fullName.toLowerCase().includes(keyword)) ||
      (order.info?.name && order.info.name.toLowerCase().includes(keyword)) ||
      (order.email && order.email.toLowerCase().includes(keyword)) ||
      (order.info?.email && order.info.email.toLowerCase().includes(keyword)) ||
      (order.phone && order.phone.toLowerCase().includes(keyword)) ||
      (order.info?.phone && order.info.phone.toLowerCase().includes(keyword));
    const statusMatch = statusFilter ? order.status === statusFilter : true;
    return match && statusMatch;
  });

  // Phân trang
  const totalPages = Math.ceil(filteredOrders.length / pageSize);
  const paginatedOrders: Order[] = filteredOrders.slice((page - 1) * pageSize, page * pageSize);

  // Reset về trang 1 khi tìm kiếm hoặc lọc
  useEffect(() => { setPage(1); }, [search, statusFilter]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Quản lý đơn hàng sản phẩm phần cứng</h1>
      <div className="flex gap-4 mb-4">
        <input
          type="text"
          className="border px-2 py-1 rounded w-64"
          placeholder="Tìm kiếm theo mã, tên, email, SĐT..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border px-2 py-1 rounded"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusConfig).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div>Đang tải...</div>
      ) : filteredOrders.length === 0 ? (
        <div>Không có đơn hàng nào.</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full border text-sm bg-white">
              <thead>
                <tr className="bg-gray-100">
                  <th className="p-2 border">Mã ĐH</th>
                  <th className="p-2 border">Khách hàng</th>
                  <th className="p-2 border">SĐT</th>
                  <th className="p-2 border">Email</th>
                  <th className="p-2 border">Địa chỉ</th>
                  <th className="p-2 border">Ngày đặt</th>
                  <th className="p-2 border">Tổng tiền</th>
                  <th className="p-2 border">Trạng thái</th>
                  <th className="p-2 border">Voucher</th>
                  <th className="p-2 border">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order: Order) => (
                  <tr key={order._id} className="hover:bg-gray-50">
                    <td className="p-2 border font-mono">{order._id.slice(-6).toUpperCase()}</td>
                    <td className="p-2 border">{order.fullName || order.info?.name || order.userId}</td>
                    <td className="p-2 border">{order.phone || order.info?.phone || ""}</td>
                    <td className="p-2 border">{order.email || order.info?.email || ""}</td>
                    <td className="p-2 border">{order.address || (order.info ? [order.info.address, order.info.ward, order.info.district, order.info.city].filter(Boolean).join(", ") : "")}</td>
                    <td className="p-2 border">{order.date ? format(new Date(order.date), "dd/MM/yyyy HH:mm") : ""}</td>
                    {/* Tổng tiền đã trừ giảm giá nếu có */}
                    <td className="p-2 border text-right">
                      {(() => {
                        let discount = 0;
                        if (order.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
                          discount = order.voucher.discount;
                        } else if (typeof order.discount === 'number' && order.discount > 0) {
                          discount = order.discount;
                        }
                        const totalAfterDiscount = order.total - discount;
                        if (discount > 0) {
                          return <>
                            <span className="line-through text-gray-400 mr-1">{formatCurrency(order.total)}</span>
                            <span className="text-red-600 font-bold">{formatCurrency(totalAfterDiscount)}</span>
                            <div className="text-green-700 text-xs font-semibold">- {formatCurrency(discount)} (voucher)</div>
                          </>;
                        }
                        return <span>{formatCurrency(order.total)}</span>;
                      })()}
                    </td>
                    {/* Trạng thái */}
                    <td className={`p-2 border font-bold ${statusConfig[order.status]?.color || ''}`}>
                      {(() => {
                        const s = (order.status || '').toLowerCase();
                        switch (s) {
                          case 'pending': return 'Chờ xử lý';
                          case 'confirmed': return 'Đã xác nhận';
                          case 'shipping': return 'Đang vận chuyển';
                          case 'delivered': return 'Đã giao hàng';
                          case 'paid': return 'Đã thanh toán';
                          case 'cancelled': return 'Đã hủy';
                          default: return statusConfig[order.status]?.label || order.status;
                        }
                      })()}
                    </td>
                    {/* Voucher */}
                    <td className="p-2 border">
                      {order.vouchers && order.vouchers.length > 0
                        ? order.vouchers.map((v: Voucher) => (
                          <div key={v.code} className="text-blue-700 font-semibold">{v.code} {v.discount ? `- Giảm ${formatCurrency(v.discount)}` : ""}</div>
                        ))
                        : order.voucher?.code && (
                          <div className="text-blue-700 font-semibold">{order.voucher.code} {order.discount ? `- Giảm ${formatCurrency(order.discount)}` : ""}</div>
                        )}
                    </td>
                    {/* Thao tác */}
                    <td className="p-2 border space-x-1">
                      <button className="px-2 py-1 bg-gray-200 text-black rounded border hover:bg-gray-300" onClick={(e) => { e.stopPropagation(); setSelectedOrder(order); setShowDetail(true); }}>Xem chi tiết</button>
                      {order.status === "pending" && (
                        <button disabled={actionLoading === order._id + "confirmed"} className="px-2 py-1 bg-blue-500 text-white rounded" onClick={() => handleAction(order._id, "confirmed")}>Xác nhận</button>
                      )}
                      {order.status === "confirmed" && (
                        <button disabled={actionLoading === order._id + "shipping"} className="px-2 py-1 bg-purple-500 text-white rounded" onClick={() => handleAction(order._id, "shipping")}>Vận chuyển</button>
                      )}
                      {order.status === "shipping" && (
                        <>
                          <button disabled={actionLoading === order._id + "delivered"} className="px-2 py-1 bg-indigo-500 text-white rounded mr-1" onClick={() => handleAction(order._id, "delivered")}>Đã giao hàng</button>
                          <button disabled={actionLoading === order._id + "paid"} className="px-2 py-1 bg-green-500 text-white rounded" onClick={() => handleAction(order._id, "paid")}>Đã thanh toán</button>
                        </>
                      )}
                      {order.status !== "cancelled" && order.status !== "paid" && (
                        <button disabled={actionLoading === order._id + "cancelled"} className="px-2 py-1 bg-red-500 text-white rounded" onClick={() => handleAction(order._id, "cancelled")}>Hủy</button>
                      )}
                      <button disabled={actionLoading === order._id + "delete"} className="px-2 py-1 bg-gray-400 text-white rounded" onClick={() => { setSelectedOrder(order); setShowDetail(true); setShowDeleteConfirm(true); }}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Phân trang */}
          <div className="flex justify-center items-center gap-2 mt-4">
            <button
              className="px-3 py-1 border rounded disabled:opacity-50"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >Trước</button>
            <span>Trang {page} / {totalPages}</span>
            <button
              className="px-3 py-1 border rounded disabled:opacity-50"
              disabled={page === totalPages || totalPages === 0}
              onClick={() => setPage(page + 1)}
            >Sau</button>
          </div>
          {/* Modal chi tiết đơn hàng đặt ngoài bảng để tránh lỗi hydration */}
          {showDetail && selectedOrder && (
            <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
              <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl relative border border-gray-200">
                <button className="absolute top-3 right-3 w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-2xl flex items-center justify-center text-gray-700 shadow transition" onClick={() => setShowDetail(false)} title="Đóng">×</button>
                <div className="mb-6 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold shadow">{selectedOrder._id.slice(-2).toUpperCase()}</div>
                  <div>
                    <h2 className="text-xl font-bold mb-1">Chi tiết đơn hàng #{selectedOrder._id.slice(-6).toUpperCase()}</h2>
                    <div className="text-sm text-gray-500">Ngày đặt: {selectedOrder.date ? format(new Date(selectedOrder.date), "dd/MM/yyyy HH:mm") : ""}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                  <div>
                    <div className="mb-2"><b>Khách hàng:</b> {selectedOrder.fullName || selectedOrder.info?.name || selectedOrder.userId}</div>
                    <div className="mb-2"><b>SĐT:</b> {selectedOrder.phone || selectedOrder.info?.phone || ""}</div>
                    <div className="mb-2"><b>Email:</b> {selectedOrder.email || selectedOrder.info?.email || ""}</div>
                    <div className="mb-2"><b>Địa chỉ:</b> {selectedOrder.address || (selectedOrder.info ? [selectedOrder.info.address, selectedOrder.info.ward, selectedOrder.info.district, selectedOrder.info.city].filter(Boolean).join(", ") : "")}</div>
                    <div className="mb-2"><b>Ghi chú:</b> {selectedOrder.info?.note || <span className='text-gray-400'>Không có</span>}</div>
                  </div>
                  <div>
                    <div className="mb-2"><b>Phương thức thanh toán:</b> {selectedOrder.paymentMethod || <span className='text-gray-400'>COD</span>}</div>
                    <div className="mb-2"><b>Trạng thái:</b> <span className={`font-bold ${statusConfig[selectedOrder.status]?.color || ''}`}>
                      {(() => {
                        const s = (selectedOrder.status || '').toLowerCase();
                        switch (s) {
                          case 'pending': return 'Chờ xử lý';
                          case 'confirmed': return 'Đã xác nhận';
                          case 'shipping': return 'Đang vận chuyển';
                          case 'delivered': return 'Đã giao hàng';
                          case 'paid': return 'Đã thanh toán';
                          case 'cancelled': return 'Đã hủy';
                          default: return statusConfig[selectedOrder.status]?.label || selectedOrder.status;
                        }
                      })()}
                    </span></div>
                    <div className="mb-2"><b>Voucher:</b> {selectedOrder.vouchers && selectedOrder.vouchers.length > 0
                      ? selectedOrder.vouchers.map((v: Voucher) => (
                        <span key={v.code} className="text-blue-700 font-semibold mr-2">{v.code} {v.discount ? `- Giảm ${formatCurrency(v.discount)}` : ""}</span>
                      ))
                      : selectedOrder.voucher?.code && (
                        <span className="text-blue-700 font-semibold">{selectedOrder.voucher.code} {selectedOrder.discount ? `- Giảm ${formatCurrency(selectedOrder.discount)}` : ""}</span>
                      )}
                    </div>
                    <div className="mb-2"><b>Tổng tiền:</b> {(() => {
                      let discount = 0;
                      if (selectedOrder.voucher && typeof selectedOrder.voucher.discount === 'number' && selectedOrder.voucher.discount > 0) {
                        discount = selectedOrder.voucher.discount;
                      } else if (typeof selectedOrder.discount === 'number' && selectedOrder.discount > 0) {
                        discount = selectedOrder.discount;
                      }
                      const totalAfterDiscount = selectedOrder.total - discount;
                      if (discount > 0) {
                        return <>
                          <span className="line-through text-gray-400 mr-1">{formatCurrency(selectedOrder.total)}</span>
                          <span className="text-red-600 font-bold">{formatCurrency(totalAfterDiscount)}</span>
                          <span className="text-green-700 text-xs font-semibold ml-2">- {formatCurrency(discount)} (voucher)</span>
                        </>;
                      }
                      return <span>{formatCurrency(selectedOrder.total)}</span>;
                    })()}
                    </div>
                  </div>
                </div>
                <div className="mb-2 font-semibold text-gray-700">Danh sách sản phẩm</div>
                <div className="overflow-x-auto">
                  <table className="w-full border text-sm mb-2 rounded-xl overflow-hidden">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="p-2 border">Ảnh</th>
                        <th className="p-2 border">Tên sản phẩm</th>
                        <th className="p-2 border">Số lượng</th>
                        <th className="p-2 border">Đơn giá</th>
                        <th className="p-2 border">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.products.map((p) => (
                        <tr key={p._id}>
                          <td className="p-2 border text-center">
                            {p.image ? (
                              <img src={p.image} alt={p.name} className="w-14 h-14 object-contain rounded bg-white border mx-auto" />
                            ) : (
                              <span className="text-gray-400">Không có ảnh</span>
                            )}
                          </td>
                          <td className="p-2 border">{p.name}</td>
                          <td className="p-2 border text-center">{p.quantity}</td>
                          <td className="p-2 border text-right">{formatCurrency(p.price)}</td>
                          <td className="p-2 border text-right">{formatCurrency(p.price * p.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/** Nút xóa đơn hàng với modal xác nhận */}
                <div className="flex justify-end mt-6">
                  <button
                    className="px-4 py-2 bg-red-500 text-white rounded shadow hover:bg-red-600 disabled:opacity-50"
                    disabled={actionLoading === selectedOrder._id + "delete"}
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    Xóa đơn hàng
                  </button>
                </div>
                <div className="flex justify-end mt-2">
                  <button
                    className="px-4 py-2 bg-blue-500 text-white rounded shadow hover:bg-blue-600"
                    onClick={async () => {
                      if (!selectedOrder) return;
                      const detailNode = document.getElementById('order-detail-pdf');
                      if (!detailNode) return;
                      const html2pdf = (await import('html2pdf.js')).default;
                      html2pdf()
                        .set({
                          margin: 10,
                          filename: `order_${selectedOrder._id.slice(-6)}.pdf`,
                          html2canvas: { scale: 2 },
                          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                        })
                        .from(detailNode)
                        .save();
                    }}
                  >
                    Xuất file PDF
                  </button>
                </div>
                {/** Modal xác nhận xóa */}
                {typeof window !== 'undefined' && showDeleteConfirm && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full relative">
                      <button className="absolute top-2 right-2 text-2xl text-gray-400 hover:text-gray-700" onClick={() => setShowDeleteConfirm(false)}>&times;</button>
                      <h3 className="text-lg font-bold mb-4 text-red-600">Xác nhận xóa đơn hàng</h3>
                      <p className="mb-6">Bạn có chắc chắn muốn xóa đơn hàng <span className="font-mono font-bold">#{selectedOrder._id.slice(-6).toUpperCase()}</span>?<br />Hành động này không thể hoàn tác.</p>
                      <div className="flex gap-3 justify-end">
                        <button className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300" onClick={() => setShowDeleteConfirm(false)}>Hủy</button>
                        <button
                          className="px-4 py-2 rounded bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
                          disabled={actionLoading === selectedOrder._id + "delete"}
                          onClick={async () => {
                            await handleAction(selectedOrder._id, "delete");
                            setShowDeleteConfirm(false);
                          }}
                        >
                          Xác nhận xóa
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
  // ...existing code...
}
