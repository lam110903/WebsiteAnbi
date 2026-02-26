"use client";
import React, { useEffect, useState, useMemo } from "react";
import HardwareOrderDetailModal from "@/app/admin/components/hardware/detail";
import useFirebaseAuth from "@/app/hooks/useFirebaseAuth";
import { format } from "date-fns";
import { generateOrderPDF } from "@/lib/pdfExportService";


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

// Normalize various status representations to the statusConfig key
function getStatusKey(status: unknown): string {
  if (status === undefined || status === null) return "";
  const s = String(status).toString().trim();
  const low = s.toLowerCase();
  if (statusConfig[low]) return low;
  for (const [k, v] of Object.entries(statusConfig)) {
    if ((v.label || "").toString().toLowerCase() === low) return k;
  }
  return low;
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
  const [hasVoucherFilter, setHasVoucherFilter] = useState<boolean>(false);
  const [voucherFilter, setVoucherFilter] = useState<string>("");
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
        const url = "/api/orders?all=true";
        console.log('[Admin][Hardware] fetch orders (forced all=true), url=', url);
        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        console.log('[Admin][Hardware] fetch response status=', res.status);
        if (res.status === 401 || res.status === 403) {
          console.warn('Admin orders fetch not allowed:', res.status);
          // Try fallback to user-only endpoint so the user still sees their orders
          try {
            const resUser = await fetch("/api/orders", {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (resUser.ok) {
              const dataUser = await resUser.json();
              setOrders(dataUser.orders || []);
              setMessage("");
            } else {
              console.error('Fallback /api/orders failed:', resUser.status);
              setMessage('Không thể tải đơn hàng (không có quyền truy cập admin).');
              setOrders([]);
            }
          } catch (e) {
            console.error('Fallback fetch /api/orders failed', e);
            setOrders([]);
            setMessage('Không thể tải đơn hàng.');
          }
        } else if (!res.ok) {
          const text = await res.text().catch(() => '');
          console.error('orders?all=true error:', res.status, text);
          setOrders([]);
        } else {
          const data = await res.json();
          console.log('[Admin][Hardware] orders payload:', data);
          setOrders(data.orders || []);
          setMessage('');
        }
      } catch (e) {
        console.error('orders?all=true fetch error:', e);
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
        // Refetch all orders from server to ensure state is up-to-date
        if (user) {
          const token = await user.getIdToken();
          const resOrders = await fetch("/api/orders?all=true", {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (resOrders.status === 401 || resOrders.status === 403) {
            // fallback to user endpoint
            try {
              const resUser = await fetch("/api/orders", { headers: { Authorization: `Bearer ${token}` } });
              if (resUser.ok) {
                const dataUser = await resUser.json();
                setOrders(dataUser.orders || []);
              } else {
                console.error('Refetch fallback /api/orders failed', resUser.status);
                setOrders([]);
              }
            } catch (e) {
              console.error('Refetch fallback error', e);
              setOrders([]);
            }
          } else if (resOrders.ok) {
            const data = await resOrders.json();
            setOrders(data.orders || []);
          } else {
            console.error('Refetch /api/orders?all=true failed', resOrders.status);
            setOrders([]);
          }
        }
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
    const orderStatus = getStatusKey(order.status);
    const statusMatch = statusFilter ? orderStatus === statusFilter.toLowerCase() : true;
    const hasVoucher = (order.vouchers && order.vouchers.length > 0) || Boolean(order.voucher?.code);
    const voucherMatch = hasVoucherFilter ? hasVoucher : true;
    const voucherFilterLower = voucherFilter.trim().toLowerCase();
    const voucherCodeMatch = voucherFilterLower
      ? ((order.vouchers && order.vouchers.some(v => v.code && v.code.toLowerCase().includes(voucherFilterLower))) || (order.voucher?.code && order.voucher.code.toLowerCase().includes(voucherFilterLower)))
      : true;
    return match && statusMatch && voucherMatch && voucherCodeMatch;
  });

  // Phân trang
  const totalPages = Math.ceil(filteredOrders.length / pageSize);
  const paginatedOrders: Order[] = filteredOrders.slice((page - 1) * pageSize, page * pageSize);

  // Reset về trang 1 khi tìm kiếm hoặc lọc
  useEffect(() => { setPage(1); }, [search, statusFilter, hasVoucherFilter, voucherFilter]);

  // Tính số lượng theo từng trạng thái để hiển thị trong dropdown
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(o => {
      const s = getStatusKey(o.status);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [orders]);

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
            <option key={key} value={key}>{val.label} ({statusCounts[key] || 0})</option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={hasVoucherFilter} onChange={e => setHasVoucherFilter(e.target.checked)} />
          <span className="text-sm">Chỉ đơn hàng có voucher</span>
        </label>
        <input
          type="text"
          className="border px-2 py-1 rounded w-48"
          placeholder="Lọc theo mã voucher"
          value={voucherFilter}
          onChange={e => setVoucherFilter(e.target.value)}
        />
      </div>
      {message && <div className="mb-3 text-sm text-red-600">{message}</div>}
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
                {paginatedOrders.map((order: Order) => {
                  const statusKey = getStatusKey(order.status);
                  const voucherCodes = order.vouchers && order.vouchers.length > 0
                    ? order.vouchers.map((v: Voucher) => v.code)
                    : order.voucher?.code ? [order.voucher.code] : [];
                  return (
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
                      <td className={`p-2 border font-bold ${statusConfig[statusKey]?.color || ''}`}>
                        {statusConfig[statusKey]?.label || order.status || statusKey}
                      </td>
                      {/* Voucher */}
                      <td className="p-2 border">
                        {voucherCodes.length > 0 ? (
                          <div className="text-blue-700 font-semibold">{voucherCodes.join(', ')}</div>
                        ) : (
                          <div className="text-gray-500">-</div>
                        )}
                      </td>
                      {/* Thao tác */}
                      <td className="p-2 border space-x-1">
                        {/* Debug trạng thái: nếu cần debug hãy log ngoài render */}
                        <button className="px-2 py-1 bg-gray-200 text-black rounded border hover:bg-gray-300" onClick={(e) => { e.stopPropagation(); setSelectedOrder(order); setShowDetail(true); }}>Xem chi tiết</button>
                        {/* Chỉ hiện nút thao tác tiếp theo, dừng khi đã hủy hoặc đã giao hàng */}
                        {(() => {
                          const status = statusKey;
                          if (status === "cancelled" || status === "delivered" || status === "paid") return null;
                          return <>
                            <button key="confirmed" disabled={actionLoading === order._id + "confirmed" || status === "confirmed"} className="px-2 py-1 bg-blue-500 text-white rounded" onClick={() => handleAction(order._id, "confirmed")}>Xác nhận</button>
                            <button key="shipping" disabled={actionLoading === order._id + "shipping" || status === "shipping"} className="px-2 py-1 bg-purple-500 text-white rounded" onClick={() => handleAction(order._id, "shipping")}>Vận chuyển</button>
                            <button key="delivered" disabled={actionLoading === order._id + "delivered" || status === "delivered"} className="px-2 py-1 bg-indigo-500 text-white rounded mr-1" onClick={() => handleAction(order._id, "delivered")}>Đã giao hàng</button>
                            <button key="paid" disabled={actionLoading === order._id + "paid" || status === "paid"} className="px-2 py-1 bg-green-500 text-white rounded" onClick={() => handleAction(order._id, "paid")}>Đã thanh toán</button>
                            <button key="cancelled" disabled={actionLoading === order._id + "cancelled" || status === "cancelled"} className="px-2 py-1 bg-red-500 text-white rounded" onClick={() => handleAction(order._id, "cancelled")}>Hủy</button>
                          </>;
                        })()}
                        <button disabled={actionLoading === order._id + "delete"} className="px-2 py-1 bg-gray-400 text-white rounded" onClick={() => { setSelectedOrder(order); setShowDetail(true); setShowDeleteConfirm(true); }}>Xóa</button>
                      </td>
                    </tr>
                  );
                })}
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
          {/* Modal chi tiết đơn hàng */}
          <HardwareOrderDetailModal
            show={showDetail}
            order={selectedOrder}
            onClose={() => setShowDetail(false)}
            onDelete={async () => {
              if (!selectedOrder) return;
              await handleAction(selectedOrder._id, "delete");
              setShowDeleteConfirm(false);
            }}
            onExportPDF={() => {
              if (!selectedOrder) return;
              generateOrderPDF(selectedOrder);
            }}
            showDeleteConfirm={showDeleteConfirm}
            setShowDeleteConfirm={setShowDeleteConfirm}
            actionLoading={actionLoading}
            statusConfig={statusConfig}
            formatCurrency={formatCurrency}
            format={format}
          />
        </>
      )}
    </div>
  );
  // ...existing code...
}
