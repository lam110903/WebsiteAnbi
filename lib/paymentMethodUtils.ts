/**
 * Centralized Payment Method Utility
 * Ensures consistent payment method naming and display across the entire application
 */

/**
 * Check if a payment method is bank transfer (with various naming conventions)
 */
export const isBankTransfer = (method?: string): boolean => {
    if (!method) return false;
    const val = method.toLowerCase().trim();
    return (
        val === 'bank' ||
        val === 'chuyen-khoan' ||
        val === 'chuyenkhoan' ||
        val === 'banktransfer' ||
        val === 'bank_transfer' ||
        val === 'bank_paid' ||
        val === 'bank_pending'
    );
};

/**
 * Normalize payment method to standard format
 * Maps all variations to: 'bank', 'cod', 'momo', 'vnpay', 'zalopay'
 */
export const normalizePaymentMethod = (method?: string): string => {
    if (!method) return '';
    const val = method.toLowerCase().trim();
    
    // Bank transfer variants
    if (
        val === 'bank' ||
        val === 'chuyen-khoan' ||
        val === 'chuyenkhoan' ||
        val === 'banktransfer' ||
        val === 'bank_transfer' ||
        val === 'bank_paid' ||
        val === 'bank_pending'
    ) {
        return 'bank';
    }
    
    // COD variants
    if (val === 'cod' || val === 'cash_on_delivery' || val === 'home') {
        return 'cod';
    }
    
    // MoMo variants
    if (val === 'momo') {
        return 'momo';
    }
    
    // VNPay variants
    if (val === 'vnpay') {
        return 'vnpay';
    }
    
    // ZaloPay variants
    if (val === 'zalopay' || val === 'zalo') {
        return 'zalopay';
    }
    
    return val;
};

/**
 * Get Vietnamese label for payment method
 */
export const getPaymentMethodLabel = (method?: string): string => {
    if (!method) return '';
    
    const normalized = normalizePaymentMethod(method);
    const val = method.toLowerCase().trim();
    
    // Handle bank transfer with status suffix
    if (val === 'bank_paid') {
        return 'Chuyển khoản QR/Số TK (Đã thanh toán)';
    }
    if (val === 'bank_pending') {
        return 'Chuyển khoản QR/Số TK (Chờ thanh toán)';
    }
    
    const labelMap: Record<string, string> = {
        'bank': 'Chuyển khoản QR/Số TK',
        'cod': 'Thanh toán khi nhận hàng',
        'home': 'Thanh toán khi nhận hàng',
        'momo': 'Ví MoMo',
        'vnpay': 'VNPay',
        'zalopay': 'ZaloPay',
    };
    
    return labelMap[normalized] || (method.trim().charAt(0).toUpperCase() + method.trim().slice(1));
};

/**
 * Get payment method label with status for order display
 * If order is marked as paid, show the "Đã thanh toán" variant for bank transfers
 */
export const getPaymentMethodLabelWithStatus = (
    method?: string,
    status?: string
): string => {
    if (!method) return '';
    
    const normalized = normalizePaymentMethod(method);
    
    if (normalized === 'bank' && status) {
        const paidStatuses = ['đã thanh toán', 'đã xác nhận', 'đã giao hàng', 'hoàn thành', 'Đã thanh toán', 'Đã xác nhận', 'Đã giao hàng', 'Hoàn thành'];
        if (paidStatuses.some(s => status.toLowerCase().includes(s.toLowerCase()))) {
            return 'Chuyển khoản QR/Số TK (Đã thanh toán)';
        } else {
            return 'Chuyển khoản QR/Số TK (Chờ thanh toán)';
        }
    }
    
    return getPaymentMethodLabel(method);
};

export default {
    isBankTransfer,
    normalizePaymentMethod,
    getPaymentMethodLabel,
    getPaymentMethodLabelWithStatus,
};
