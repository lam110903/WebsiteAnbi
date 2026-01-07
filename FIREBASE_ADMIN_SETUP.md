# Hướng dẫn khắc phục lỗi Firebase Admin (admin-restricted-operation)

## Nguyên nhân

Lỗi `Firebase: Error (auth/admin-restricted-operation)` xảy ra khi:

1. **Firebase Admin SDK chưa được cấu hình đúng** - Thiếu service account key
2. **Thiếu quyền IAM** - Service account không có đủ quyền để tạo custom tokens
3. **Biến môi trường chưa được thiết lập** - `FIREBASE_SERVICE_ACCOUNT` chưa được thêm vào `.env.local`

## Giải pháp nhanh

### Tạm thời: Sử dụng đăng nhập Google

Trong khi chưa cấu hình Firebase Admin, người dùng có thể sử dụng "Đăng nhập bằng Google" thay vì Email/OTP.

### Vĩnh viễn: Cấu hình Firebase Admin SDK

#### Bước 1: Tạo Service Account Key

1. Truy cập [Firebase Console](https://console.firebase.google.com/)
2. Chọn project của bạn
3. Vào **Project Settings** (⚙️) → **Service Accounts**
4. Nhấn **Generate New Private Key**
5. Lưu file JSON đã tải xuống

#### Bước 2: Thêm vào biến môi trường

**Cách 1: Sử dụng toàn bộ nội dung JSON**

```env
# .env.local
FIREBASE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"your-project","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"...","client_id":"...","auth_uri":"...","token_uri":"...","auth_provider_x509_cert_url":"...","client_x509_cert_url":"..."}'
```

**Cách 2: Encode base64 (khuyến nghị)**

```bash
# Trên Windows PowerShell
$json = Get-Content service-account-key.json -Raw
$bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
$base64 = [Convert]::ToBase64String($bytes)
echo $base64
```

Sau đó thêm vào `.env.local`:

```env
FIREBASE_SERVICE_ACCOUNT=eyJ0eXBlIjoic2VydmljZV9hY2NvdW50IiwicHJvamVjdF...
```

#### Bước 3: Restart dev server

```bash
npm run dev
```

## Cấp quyền IAM (nếu vẫn lỗi)

Nếu sau khi thêm service account vẫn gặp lỗi, cần cấp quyền:

1. Truy cập [Google Cloud Console IAM](https://console.cloud.google.com/iam-admin/iam)
2. Tìm service account email (có dạng `firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com`)
3. Nhấn **Edit** (✏️)
4. Thêm role: **Firebase Authentication Admin** hoặc **Service Account Token Creator**
5. Lưu lại

## Kiểm tra cấu hình

Chạy API test:

```bash
curl -X POST http://localhost:3000/api/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@gmail.com"}'
```

Nếu thành công, bạn sẽ thấy console log:
```
DEV OTP for test@gmail.com: 123456
```

Sau đó verify:

```bash
curl -X POST http://localhost:3000/api/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@gmail.com","code":"123456"}'
```

Kết quả mong đợi:
```json
{"success":true,"token":"eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."}
```

## Lưu ý bảo mật

- **KHÔNG** commit file service account key vào Git
- Thêm `*.json` vào `.gitignore`
- Sử dụng environment variables cho production
- Xoay (rotate) keys định kỳ

## Alternative: Sử dụng chỉ Google Login

Nếu không muốn cấu hình Firebase Admin, bạn có thể:

1. Tắt tính năng Email/OTP trong LoginModal
2. Chỉ giữ lại "Đăng nhập bằng Google"
3. Xoá hoặc ẩn nút "Đăng nhập bằng Email & OTP"

```tsx
// Trong LoginModal.tsx
{/* Tạm thời ẩn Email/OTP */}
{false && (
  <button onClick={() => setOtpOpen(true)}>
    Đăng nhập bằng Email & OTP
  </button>
)}
```

## Hỗ trợ

Nếu vẫn gặp vấn đề, kiểm tra:
- Console logs trong browser DevTools
- Terminal logs của Next.js server
- Firebase Console → Authentication → Sign-in methods (đảm bảo Email/Password được bật)
