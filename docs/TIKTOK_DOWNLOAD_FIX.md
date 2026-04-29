# Khắc Phục Lỗi Timeout TikTok Video Download

## Vấn Đề

```
Không thể lấy video từ nền tảng nguồn. Chi tiết: TikTok: Timed out after 30000 ms
while waiting for the WS endpoint URL to appear in stdout!
```

## Nguyên Nhân

- **API Key chưa được cấu hình**: `RAPID_API_KEY` trong `.env.local` không được thiết lập
- **Timeout quá ngắn**: TikTok cần thời gian khởi tạo WebSocket endpoint (>30s)
- **Hạn mức API**: RapidAPI free tier có giới hạn request

## Giải Pháp

### 1️⃣ Cấu Hình RAPID_API_KEY

#### Bước 1: Đăng Ký RapidAPI

1. Truy cập [https://rapidapi.com/](https://rapidapi.com/)
2. Nhấp **Sign Up** (nếu chưa có tài khoản)
3. Đăng nhập bằng Email/GitHub/Google

#### Bước 2: Tìm Social Media Video Downloader API

1. Tìm kiếm "Social Media Video Downloader" trong search bar
2. Hoặc truy cập trực tiếp: [https://rapidapi.com/SoftwareV1/api/social-media-video-downloader](https://rapidapi.com/SoftwareV1/api/social-media-video-downloader)
3. Nhấp **Subscribe to Test** (free tier)

#### Bước 3: Sao Chép API Key

1. Nhấp **Code Snippets** hoặc **Pricing** tab
2. Tìm dòng `x-rapidapi-key: ...`
3. Sao chép key (thường bắt đầu bằng alphanumeric string dài)

#### Bước 4: Cập Nhật .env.local

```bash
# File: .env.local
RAPID_API_KEY=your_copied_api_key_here
```

**Ví dụ:**

```bash
RAPID_API_KEY=abc123def456ghi789jkl000mnopqrst
```

#### Bước 5: Khởi Động Lại Server

```bash
# Dừng server hiện tại (Ctrl+C)
npm run dev
```

### 2️⃣ Cải Tiến Backend (Đã Thực Hiện)

Các thay đổi được thực hiện để khắc phục:

✅ **Tăng timeout cho TikTok**: 120 giây (từ 30 giây)
✅ **Thêm retry logic**: Tự động thử lại nếu timeout
✅ **Exponential backoff**: Chờ 1s, 2s trước khi retry
✅ **Error handling tốt hơn**: Hướng dẫn cụ thể cho user

### 3️⃣ Kiểm Tra Hoạt Động

#### Xác Nhận API Status

```bash
# Truy cập endpoint này để kiểm tra
curl http://localhost:3000/api/download-video
```

Phản hồi thành công:

```json
{
  "status": "ready",
  "message": "Video download API is ready for all 4 platforms",
  "service": "Social Media Video Downloader (RapidAPI)",
  "supportedPlatforms": ["TikTok", "Facebook", "Instagram", "YouTube"]
}
```

#### Test TikTok Download

1. Mở trang: `http://localhost:3000/tien-ich/download-videos`
2. Dán link TikTok
3. Nhấp **Download**

### 4️⃣ Giải Pháp Thay Thế (Nếu RapidAPI Không Hoạt Động)

#### Option A: Sử Dụng yt-dlp (Local)

Nếu muốn download local mà không dùng RapidAPI:

```typescript
// app/api/download-video-ytdlp/route.ts
import { spawn } from "child_process";
import { createWriteStream } from "fs";
import { join } from "path";

export async function POST(request: Request) {
  const { url } = await request.json();
  const tempFile = join("/tmp", `video_${Date.now()}.mp4`);

  return new Promise((resolve) => {
    const proc = spawn("yt-dlp", [
      "-f",
      "best[ext=mp4]",
      "--socket-timeout",
      "30",
      "-o",
      tempFile,
      url,
    ]);

    proc.on("close", (code) => {
      if (code === 0) {
        const fileStream = createReadStream(tempFile);
        resolve(
          new Response(fileStream, {
            headers: {
              "Content-Type": "video/mp4",
              "Content-Disposition": 'attachment; filename="video.mp4"',
            },
          }),
        );
      } else {
        resolve(new Response("Download failed", { status: 500 }));
      }
    });
  });
}
```

**Cài đặt yt-dlp:**

```bash
# Windows (nếu có pip)
pip install yt-dlp

# macOS
brew install yt-dlp

# Linux
apt-get install yt-dlp
```

#### Option B: Docker Image với yt-dlp

```dockerfile
FROM node:18-alpine
RUN apk add --no-cache python3 ffmpeg
RUN pip install yt-dlp
# ... rest of Dockerfile
```

## Troubleshooting

### ❌ Lỗi: "RAPID_API_KEY not configured"

**Giải pháp:**

- Kiểm tra `.env.local` có chứa `RAPID_API_KEY` không
- Không để giá trị trống hoặc `your_rapidapi_key_here`
- Khởi động lại server (`npm run dev`)

### ❌ Lỗi: "403 Forbidden"

**Giải pháp:**

- API key không hợp lệ
- Free tier đã hết quota (100 requests/month)
- Thử logout/login lại RapidAPI

### ❌ Lỗi: "429 Too Many Requests"

**Giải pháp:**

- Đã vượt giới hạn rate limit
- Chờ vài phút rồi thử lại
- Hoặc upgrade RapidAPI subscription

### ❌ Lỗi: "Timed out" sau khi cấu hình

**Giải pháp:**

- Video quá lớn
- Kết nối internet chậm
- RapidAPI server bận
- Thử lại sau vài phút

### ❌ TikTok video vẫn không download

**Giải pháp:**

- Kiểm tra video không phải video riêng tư
- Kiểm tra video không bị khóa theo vùng
- Sử dụng link được chia sẻ công khai
- Thử video TikTok khác

## Kiểm Tra Quota RapidAPI

1. Đăng nhập RapidAPI
2. Vào **Dashboard** → **My Subscriptions**
3. Tìm "Social Media Video Downloader"
4. Xem **Requests Used** và **Limit**
5. Nếu đã hết, upgrade plan hoặc đợi tháng sau

## Server Logs

Khi debug, xem console logs server:

```
[Download] Fetching download URL for tiktok: https://...
[Download] TikTok retry 1/2 after 1000ms - timeout...
[Download] Selected preferred quality from contents[0].videos
[Download] Streaming video from: https://...
```

## Thông Tin Thêm

- **RapidAPI Plans**: Free (100/month) → Pro ($4.99/month) → Premium ($19.99/month)
- **API Docs**: https://rapidapi.com/SoftwareV1/api/social-media-video-downloader
- **Support**: GitHub Issues hoặc RapidAPI support

---

**Cập nhật: April 26, 2026**
**Các cải tiến:**

- Timeout TikTok: 30s → 120s
- Thêm retry logic với exponential backoff
- Error handling chi tiết hơn
