# Debugging Version/Color Image Display

## Các thay đổi đã thực hiện:

### 1. **Frontend - Product Detail Page** (`app/product/linh-kien/[id]/page.tsx`)
- ✅ Thêm `console.log` khi calling `handleVersionSelect()` 
- ✅ Thêm `console.log` khi calling `handleColorSelect()`
- ✅ Thêm `console.log` khi calling `addToCart()`
- ✅ Thêm `console.log` trong MUA NGAY button onClick
- ✅ Cập nhật API call để gửi `versions` và `colors` objects
- ✅ Cập nhật CartItem interface để include `price` field

### 2. **Frontend - Cart Page** (`app/cart/page.tsx`)
- ✅ Thêm debug log khi fetch cart từ API
- ✅ Cập nhật CartItem interface để have `versions`, `colors`, `subImages` fields

### 3. **Frontend - Cart Confirm Page** (`app/cart/confirm/page.tsx`)
- ✅ Cập nhật CartItem interface để have `versions`, `colors`, `subImages` fields

### 4. **Frontend - Cart Pay Page** (`app/cart/pay/page.tsx`)
- ✅ Cập nhật CartItem interface để have `versions`, `colors`, `subImages` fields

### 5. **Database Schema** (`lib/models/cart.ts`)
- ✅ Cập nhật CartSchema để lưu `versions` và `colors` objects
- ✅ Cập nhật ICartItem interface

### 6. **Backend API** (`app/api/cart/route.ts`)
- ✅ Thêm debug logs (console.log) để track dữ liệu
- ✅ Thêm explicit object construction để ensure `versions`, `colors`, `selectedVersionImage`, `selectedColorImage` được lưu

## Cách test:

### Step 1: Kiểm tra Browser Console
1. Mở product detail page
2. Mở Developer Tools (F12) → Console tab
3. Chọn một phiên bản (version) - sẽ thấy: `📌 handleVersionSelect: { versionName: '...', versionImage: '...' }`
4. Chọn một màu sắc (color) - sẽ thấy: `🎨 handleColorSelect: { colorValue: '...', colorImage: '...' }`
5. Click "Thêm vào giỏ" - sẽ thấy: `🛒 addToCart called with: { selectedVersion: '...', ..., selectedVersionImage: '...' }`

### Step 2: Kiểm tra Server Logs
1. Nhìn terminal/console nơi server Next.js chạy
2. Sẽ thấy logs:
   ```
   🛒 API POST /cart received product: { _id: '...', versions: [...], colors: [...], selectedVersionImage: '...', ... }
   📦 Adding new item to cart: { _id: '...', versions: [...], colors: [...], selectedVersionImage: '...', ... }
   ✅ Cart after save: [{ _id: '...', selectedColorImage: '...', ... }]
   ```

### Step 3: Kiểm tra Cart Page
1. Sau khi add product vào cart, vào trang cart
2. Kiểm tra:
   - Văn bản phiên bản và màu sắc có hiển thị không? ✓
   - Ảnh của phiên bản/màu sắc có hiển thị không? (đây là phần cần debug)
3. Kiểm tra browser console: `📦 Cart loaded from API:` - xem nếu `selectedVersionImage` và `selectedColorImage` có trong data

### Step 4: Kiểm tra localStorage
1. Mở DevTools → Application → Local Storage
2. Kiểm tra `cart` key - có `selectedVersionImage` và `selectedColorImage` không?
3. Kiểm tra `selectedCartProducts` key - có `versions` và `colors` objects không?

## Nếu images vẫn không show:

### Khả năng 1: Image URLs không hợp lệ
- Kiểm tra console xem có error về image loading không
- Verify URLs của images từ database là valid (có thể copy paste vào browser)

### Khả năng 2: Image cú pháp Next/Image
- Xem lại cách gọi `<Image>` component có chính xác không
- Kiểm tra fallback image `/images/default.png` có tồn tại không

### Khả năng 3: Dữ liệu không flow qua properly
- Nếu console logs không có `selectedVersionImage`, thì tìm chỗ data mất
- Kiểm tra xem `versions`/`colors` array có image properties không

## Priority Checks:
1. ✅ Frontend console logs - để xem images được set hay không
2. ✅ Server logs - để xem API nhận được data như nào
3. ✅ Network tab trong DevTools - để xem API response
4. ✅ localStorage - để xem data được store hay không
5. ✅ Image tag rendering - để xem `<Image>` component render ra gì

## Chỉ cần test:
1. Vào product detail page
2. Chọn một phiên bản có image
3. Nhấn "Thêm vào giỏ" hoặc "MUA NGAY"
4. Kiểm tra console logs ở step 1
5. Kiểm tra server logs ở step 2
6. Vào cart page và xem ảnh
