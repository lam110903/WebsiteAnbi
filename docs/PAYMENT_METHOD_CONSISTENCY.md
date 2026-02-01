# Payment Method Consistency Fix - Project Report

## Summary
I've conducted a comprehensive audit of the entire project to ensure payment methods are displayed correctly across all sections. A centralized payment method utility has been created to standardize handling across the codebase.

## Issues Found

### 1. **Payment Method Field Missing from Schema**
- The Order model (`lib/models/order.ts`) did not include `paymentMethod` in the schema definition
- This field was being used in API and UI but not properly defined in the MongoDB schema

### 2. **Inconsistent Payment Method Labels**
Multiple files had duplicated/different payment method mappings:
- `app/user/orders/[id]/page.tsx` - Order detail page
- `lib/pdfExportService.ts` - PDF export service
- `lib/emailService.ts` - Email notifications
- `app/cart/pay/page.tsx` - Payment selection page

### 3. **Payment Method Not Normalized**
- Different variations of payment methods were being stored (e.g., 'bank', 'chuyen-khoan', 'banktransfer', 'bank_transfer')
- This caused inconsistent display and matching issues

### 4. **Payment Method in API Routes**
- `app/api/orders/route.ts` - Create and list orders
- `app/api/orders/[id]/route.ts` - Get and update order details
- Payment method wasn't being normalized during storage or retrieval

## Solutions Implemented

### 1. **Created Centralized Payment Method Utility**
**File:** `lib/paymentMethodUtils.ts`

This utility provides:
- `normalizePaymentMethod(method?: string): string` - Converts any payment method variant to standard format
- `getPaymentMethodLabel(method?: string): string` - Gets Vietnamese label for display
- `getPaymentMethodLabelWithStatus(method?: string, status?: string): string` - Returns status-aware labels (e.g., "Chuyển khoản QR/Số TK (Đã thanh toán)")
- `isBankTransfer(method?: string): boolean` - Checks if method is bank transfer

Standard payment method values:
- `'bank'` - All bank transfer variants
- `'cod'` - Cash on delivery
- `'momo'` - MoMo wallet
- `'vnpay'` - VNPay
- `'zalopay'` - ZaloPay

### 2. **Updated Order Model**
**File:** `lib/models/order.ts`

- Added `paymentMethod: string` field to schema
- Added `paymentMethod?: string` to `IOrder` interface

### 3. **Updated All Display Pages**
**Files Modified:**
- `app/user/orders/[id]/page.tsx` - Uses centralized utility for payment labels
- `lib/pdfExportService.ts` - Imports and uses `getPaymentMethodLabel`
- `lib/emailService.ts` - Imports and uses `getPaymentMethodLabel` for formatted emails

### 4. **Updated API Routes**
**Files Modified:**
- `app/api/orders/route.ts` - Normalizes payment method when creating and listing orders
- `app/api/orders/[id]/route.ts` - Normalizes payment method in GET and PATCH operations

### 5. **Normalization Flow**
```
User Input (pay/page.tsx)
    ↓
Normalize (API POST) → Stored in DB
    ↓
Retrieve (API GET) → Normalize
    ↓
Display (UI) → Get Label from Utility
    ↓
Email/PDF → Format with Utility
```

## Payment Method Display Matrix

| Internal Value | Vietnamese Display | Use Cases |
|---|---|---|
| `bank` | Chuyển khoản QR/Số TK | When status is pending |
| `bank_paid` | Chuyển khoản QR/Số TK (Đã thanh toán) | When status is paid/confirmed/shipped/delivered |
| `cod` | Thanh toán khi nhận hàng | Cash on delivery |
| `momo` | Ví MoMo | MoMo wallet payment |
| `vnpay` | VNPay | VNPay payment |
| `zalopay` | ZaloPay | ZaloPay payment |

## Accepted Input Variations

The utility normalizes these variations to standard values:

**Bank Transfer:**
- `bank`, `chuyen-khoan`, `chuyenkhoan`, `banktransfer`, `bank_transfer`, `bank_paid`, `bank_pending`

**COD:**
- `cod`, `cash_on_delivery`, `home`

**MoMo:**
- `momo`

**VNPay:**
- `vnpay`

**ZaloPay:**
- `zalopay`, `zalo`

## Testing Recommendations

1. **Test Order Creation**
   - Create orders with different payment methods
   - Verify DB stores normalized values

2. **Test Order Display**
   - View order details page
   - Check order list in admin panel
   - Verify correct Vietnamese labels display

3. **Test Email & PDF**
   - Generate PDF exports
   - Send order confirmation emails
   - Verify correct payment method labels appear

4. **Test Edge Cases**
   - Bank transfer with pending status → Shows "(Chờ thanh toán)"
   - Bank transfer with paid status → Shows "(Đã thanh toán)"
   - Invalid payment methods → Shows as fallback text

## Files Modified Summary

| File | Changes |
|---|---|
| `lib/models/order.ts` | Added paymentMethod field to schema and interface |
| `lib/paymentMethodUtils.ts` | **NEW** - Centralized payment method utilities |
| `app/user/orders/[id]/page.tsx` | Updated to use centralized utility |
| `lib/pdfExportService.ts` | Updated to use centralized utility |
| `lib/emailService.ts` | Updated to use centralized utility |
| `app/api/orders/route.ts` | Normalize payment method on create/list |
| `app/api/orders/[id]/route.ts` | Normalize payment method on get/update |

## Best Practices Going Forward

1. **Always use the utility functions** - Never hardcode payment method labels
2. **Normalize on input** - When receiving payment method data
3. **Normalize on storage** - Before saving to database
4. **Use labels for display** - Use `getPaymentMethodLabel()` for UI
5. **Consider status** - Use `getPaymentMethodLabelWithStatus()` when showing order details

## Import Usage Example

```typescript
import { 
  normalizePaymentMethod, 
  getPaymentMethodLabel,
  getPaymentMethodLabelWithStatus 
} from '@/lib/paymentMethodUtils';

// When creating order
const normalizedMethod = normalizePaymentMethod(userInput);

// When displaying
const label = getPaymentMethodLabel(order.paymentMethod);

// When displaying with status
const labelWithStatus = getPaymentMethodLabelWithStatus(
  order.paymentMethod, 
  order.status
);
```

---
**Status:** ✅ Complete - All payment method handling is now centralized and consistent across the application.
