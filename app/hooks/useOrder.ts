import useSWR from "swr";


interface Product {
  _id: string;
  name: string;
  quantity: number;
  price: number;
}

interface OrderInfo {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  district?: string;
  ward?: string;
}

export interface Voucher {
  code?: string;
  [key: string]: string | number | undefined;
}

export interface Order {
  _id: string;
  products: Product[];
  total: number;
  finalTotal?: number;
  info?: OrderInfo;
  submittedProducts?: Product[];
  voucher?: Voucher;
  discount?: number;
  // Các trường trả về từ API
  fullName?: string;
  address?: string;
  phone?: string;
  email?: string;
  paymentMethod?: string;
  vouchers?: Array<{ code: string; description?: string; discount?: number }>;
  note?: string;
}

export function useOrder(orderId: string, token?: string) {
  return useSWR<Order>(
    orderId ? ["/api/orders/" + orderId, token] : null,
    async ([url, token]: [string, string]) => {
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to fetch order");
      const data = await res.json();
      return data.order;
    }
  );
}
