# Hướng Dẫn Xuất PDF Đơn Hàng

## Tính Năng
Chức năng xuất PDF cho đơn hàng sản phẩm phần cứng với đầy đủ thông tin:
- Thông tin khách hàng (tên, SĐT, email, địa chỉ)
- Danh sách sản phẩm trong đơn hàng
- Thông tin thanh toán (phương thức, trạng thái)
- Voucher và mức giảm giá
- Tổng tiền thanh toán

## Cấu Trúc
- **`lib/pdfExportService.ts`**: Utility function tạo PDF
  - `generateOrderPDF(order)`: Hàm chính tạo và tải PDF

- **`app/admin/orders/hardware/page.tsx`**: Component cha
  - `onExportPDF()`: Handler kích hoạt xuất PDF

- **`app/admin/components/hardware/detail.tsx`**: Component modal chi tiết
  - Nút "Xuất file PDF" gọi handler `onExportPDF`

## Cách Sử Dụng

### 1. Mở Modal Chi Tiết Đơn Hàng
Nhấp vào bất kỳ đơn hàng nào trong danh sách để mở modal chi tiết.

### 2. Nhấp Nút "Xuất file PDF"
Nút này nằm ở dưới cùng của modal.

### 3. File PDF Sẽ Được Tải Xuống
File PDF sẽ tự động tải xuống với tên: `don-hang-[LAST-6-CHARS-OF-ORDER-ID].pdf`

Ví dụ: `don-hang-ABC123.pdf`

## Những Gì Được Bao Gồm Trong PDF

### Header
- Tiêu đề "CHI TIẾT ĐƠN HÀNG"
- Mã đơn hàng (6 ký tự cuối)

### Thông Tin Khách Hàng
- **Khách hàng**: Tên khách hàng
- **SĐT**: Số điện thoại
- **Email**: Địa chỉ email
- **Ngày đặt**: Ngày và giờ đặt hàng
- **Địa chỉ**: Địa chỉ giao hàng đầy đủ
- **Ghi chú**: Ghi chú đơn hàng (nếu có)

### Danh Sách Sản Phẩm
Bảng chi tiết:
| Tên sản phẩm | Số lượng | Đơn giá | Thành tiền |
|---|---|---|---|
| (Tên sản phẩm) | (Qty) | (Giá) | (Total) |

### Thông Tin Thanh Toán
- **Phương thức thanh toán**: COD, Chuyển khoản, VNPay, v.v.
- **Trạng thái**: Chờ xử lý, Đã xác nhận, Đang vận chuyển, v.v.
- **Voucher**: Mã voucher và mức giảm giá

### Tổng Tiền
- Tổng tiền gốc (nếu có giảm giá)
- Mức giảm giá
- **Tổng thanh toán cuối cùng** (in đậm, màu xanh)

### Footer
- Lời cảm ơn
- Ngày xuất PDF

## Yêu Cầu Kỹ Thuật
- **Thư viện**: `html2pdf.js` + `jspdf`
- **Browser**: Hỗ trợ tất cả các trình duyệt hiện đại
- **Định dạng**: A4 (Dọc), 10mm margin

## Tính Năng
✅ Tự động định dạng tiền tệ (VND)
✅ Hỗ trợ tiếng Việt
✅ Xử lý nhiều voucher
✅ Tính tích hợp mức giảm giá
✅ Responsive layout
✅ Tải file tự động

## Customization (Nếu Cần)

### Thay Đổi Tên File
Sửa dòng trong `lib/pdfExportService.ts`:
```ts
filename: `don-hang-${order._id.slice(-6).toUpperCase()}.pdf`,
```

### Thay Đổi Định Dạng Giấy
Sửa `options.jsPDF`:
```ts
jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4' }
```

### Thay Đổi Margin
Sửa `options.margin`:
```ts
margin: 15, // Thay đổi giá trị
```

## Troubleshooting

### PDF Không Tải Được
- Kiểm tra console (F12) xem có lỗi gì
- Đảm bảo `html2pdf.js` và `jspdf` đã được cài đặt
- Thử làm mới trang (F5)

### Font Không Đúng
- Hệ thống PDF mặc định sử dụng Arial
- Font tiếng Việt sẽ hiển thị bình thường trên PDF

### Hình Ảnh Không Hiển Thị
- Hiện tại PDF chỉ hiển thị tên sản phẩm mà không có ảnh
- Nếu cần hình ảnh, sửa code trong `pdfExportService.ts`

## Phát Triển Thêm

### Nếu Muốn Thêm Hình Ảnh Sản Phẩm
```ts
// Thêm cột ảnh vào bảng products
<td><img src="${p.image}" style="width: 50px; height: 50px;" /></td>
```

### Nếu Muốn Thêm QR Code
```ts
// Cần cài: npm install qrcode
import QRCode from 'qrcode';
const qrCode = await QRCode.toDataURL(order._id);
// Thêm vào HTML
```

### Nếu Muốn Thêm Chữ Ký Digital
```ts
// Thêm ảnh chữ ký vào footer
<img src="/signature.png" style="width: 100px;" />
```
