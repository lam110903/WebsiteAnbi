import { getPaymentMethodLabel } from './paymentMethodUtils';

interface OrderForPDF {
    _id: string;
    userId: string;
    date: string;
    products: Array<{
        _id: string;
        name: string;
        quantity: number;
        price: number;
        image?: string;
        selectedVersion?: string;
        selectedColor?: string;
        selectedColorCode?: string;
        selectedVersionImage?: string;
        selectedColorImage?: string;
    }>;
    total: number;
    status: string;
    fullName?: string;
    address?: string;
    phone?: string;
    email?: string;
    paymentMethod?: string;
    vouchers?: Array<{ code: string; discount?: number }>;
    voucher?: { code: string; discount?: number };
    discount?: number;
    info?: {
        name?: string;
        phone?: string;
        city?: string;
        district?: string;
        ward?: string;
        address?: string;
        email?: string;
        note?: string;
    };
}

const getStatusText = (status: string): string => {
    const statusMap: Record<string, string> = {
        pending: 'Chờ xử lý',
        confirmed: 'Đã xác nhận',
        shipping: 'Đang vận chuyển',
        delivered: 'Đã giao hàng',
        paid: 'Đã thanh toán',
        cancelled: 'Đã hủy',
    };
    return statusMap[status?.toLowerCase()] || status;
};

const getPaymentMethodText = (method?: string): string => {
    // Use centralized utility for consistent payment method display
    return getPaymentMethodLabel(method) || 'COD';
};

const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

export const generateOrderPDF = async (order: OrderForPDF): Promise<void> => {
    // Dynamically import html2pdf.js to avoid evaluating browser-only code during server build
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const { default: html2pdf } = await import('html2pdf.js');

    const element = document.createElement('div');
    element.style.padding = '20px';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.backgroundColor = '#ffffff';
    element.style.color = '#000000';

    // Calculate discount
    let discount = 0;
    if (order.voucher && typeof order.voucher.discount === 'number' && order.voucher.discount > 0) {
        discount = order.voucher.discount;
    } else if (typeof order.discount === 'number' && order.discount > 0) {
        discount = order.discount;
    }
    const totalAfterDiscount = order.total - discount;

    // Header
    const header = `
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000;">
            <h1 style="margin: 0; font-size: 28px; color: #1e40af;">CHI TIẾT ĐƠN HÀNG</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; color: #666;">#${order._id.slice(-6).toUpperCase()}</p>
        </div>
    `;

    // Order Info
    const orderDate = new Date(order.date);
    const formattedDate = orderDate.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });

    const customerInfo = `
        <div style="margin-bottom: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd; width: 50%;">
                        <strong>Khách hàng:</strong> ${order.fullName || order.info?.name || order.userId}
                    </td>
                    <td style="padding: 8px; border: 1px solid #ddd; width: 50%;">
                        <strong>SĐT:</strong> ${order.phone || order.info?.phone || 'N/A'}
                    </td>
                </tr>
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd;">
                        <strong>Email:</strong> ${order.email || order.info?.email || 'N/A'}
                    </td>
                    <td style="padding: 8px; border: 1px solid #ddd;">
                        <strong>Ngày đặt:</strong> ${formattedDate}
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="padding: 8px; border: 1px solid #ddd;">
                        <strong>Địa chỉ:</strong> ${
                            order.address ||
                            (order.info
                                ? [order.info.address, order.info.ward, order.info.district, order.info.city]
                                      .filter(Boolean)
                                      .join(', ')
                                : 'N/A')
                        }
                    </td>
                </tr>
                ${order.info?.note ? `
                <tr>
                    <td colspan="2" style="padding: 8px; border: 1px solid #ddd;">
                        <strong>Ghi chú:</strong> ${order.info.note}
                    </td>
                </tr>
                ` : ''}
            </table>
        </div>
    `;

    // Products Table
    const productsHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="margin-top: 0; margin-bottom: 10px; font-size: 16px;">Danh sách sản phẩm</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px;">
                <thead>
                    <tr style="background-color: #f0f0f0;">
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Tên sản phẩm</th>
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Phiên bản</th>
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Màu sắc</th>
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Số lượng</th>
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Đơn giá</th>
                        <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Thành tiền</th>
                    </tr>
                </thead>
                <tbody>
                    ${order.products
                        .map(
                            (p) => `
                        <tr>
                            <td style="padding: 10px; border: 1px solid #ddd;">${p.name}</td>
                            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${p.selectedVersion || '-'}</td>
                            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${p.selectedColorCode || p.selectedColor || '-'}</td>
                            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${p.quantity}</td>
                            <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">${formatCurrency(p.price)}</td>
                            <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">${formatCurrency(p.price * p.quantity)}</td>
                        </tr>
                    `
                        )
                        .join('')}
                </tbody>
            </table>
        </div>
    `;

    // Summary
    const voucherText =
        order.vouchers && order.vouchers.length > 0
            ? order.vouchers.map((v) => `${v.code} - Giảm ${formatCurrency(v.discount || 0)}`).join(', ')
            : order.voucher?.code
              ? `${order.voucher.code}${order.discount ? ` - Giảm ${formatCurrency(order.discount)}` : ''}`
              : 'Không có';

    const summary = `
        <div style="margin-bottom: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd; width: 50%;">
                        <strong>Phương thức thanh toán:</strong> ${getPaymentMethodText(order.paymentMethod)}
                    </td>
                    <td style="padding: 8px; border: 1px solid #ddd; width: 50%;">
                        <strong>Trạng thái:</strong> ${getStatusText(order.status)}
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="padding: 8px; border: 1px solid #ddd;">
                        <strong>Voucher:</strong> ${voucherText}
                    </td>
                </tr>
            </table>
        </div>
    `;

    // Total
    const total = `
        <div style="text-align: right; margin-top: 30px; padding-top: 20px; border-top: 2px solid #000;">
            ${
                discount > 0
                    ? `
                <p style="margin: 5px 0; font-size: 14px;">
                    <strong>Tổng tiền:</strong> <span style="text-decoration: line-through; color: #999;">${formatCurrency(order.total)}</span>
                </p>
                <p style="margin: 5px 0; font-size: 14px;">
                    <strong>Giảm giá:</strong> <span style="color: #22c55e;">-${formatCurrency(discount)}</span>
                </p>
                `
                    : ''
            }
            <p style="margin: 10px 0 0 0; font-size: 18px; font-weight: bold; color: #1e40af;">
                <strong>Tổng thanh toán: ${formatCurrency(totalAfterDiscount)}</strong>
            </p>
        </div>
    `;

    // Footer
    const footer = `
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; font-size: 12px; color: #666;">
            <p style="margin: 5px 0;">Cảm ơn bạn đã mua sắm tại cửa hàng của chúng tôi!</p>
            <p style="margin: 5px 0;">Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}</p>
        </div>
    `;

    element.innerHTML = header + customerInfo + productsHTML + summary + total + footer;

    const options = {
        margin: 10,
        filename: `don-hang-${order._id.slice(-6).toUpperCase()}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { orientation: 'portrait' as const, unit: 'mm', format: 'a4' },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] as const },
    };

    html2pdf().set(options).from(element).save();
};
