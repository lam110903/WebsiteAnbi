# Video Download Feature Setup Guide

## Current Status

The UI supports Facebook, TikTok, Instagram, YouTube, and Bilibili. Facebook, TikTok,
Instagram, and YouTube require the configured RapidAPI service; Bilibili uses yt-dlp.

## Frontend Implementation ✅

- Video link input form
- Platform detection (Facebook, TikTok, Instagram, YouTube, Bilibili)
- Paste from clipboard functionality
- Error handling and user feedback
- Responsive design

## Backend Implementation Required ⚠️

To make the video download feature work, you need to set up one of these solutions:

### Bilibili

Bilibili downloads use the existing `youtube-dl-exec` dependency and do not require
`RAPID_API_KEY`. The server must have a working `yt-dlp` binary and FFmpeg available.
The Docker image installs yt-dlp, and the application uses its `ffmpeg-static`
dependency for stream merging. Bilibili downloads are streamed through the API, so
the server must allow the download to run for up to two minutes and have temporary
disk space for videos up to 500 MB. Vercel and other serverless hosts may not support
this long-running, disk-backed flow. If Bilibili responds with HTTP 412, the API
updates yt-dlp once and retries; set `YT_DLP_PATH` to a current yt-dlp executable if
the bundled version cannot update or the host blocks updates.

### Option 1: Using yt-dlp (Recommended)

1. Install yt-dlp on your server:

   ```bash
   pip install yt-dlp
   # or on macOS with Homebrew:
   brew install yt-dlp
   ```

2. Install Node.js package to run yt-dlp:

   ```bash
   npm install child_process
   ```

3. Update `/app/api/download-video/route.ts`:

   ```typescript
   import { spawn } from "child_process";
   import { createWriteStream, unlinkSync } from "fs";
   import { join } from "path";

   export async function POST(request: NextRequest) {
     const { url, platform } = await request.json();

     const tempFile = join("/tmp", `video_${Date.now()}.mp4`);

     return new Promise((resolve) => {
       const proc = spawn("yt-dlp", [
         "-f",
         "best[ext=mp4]",
         "--no-warnings",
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
                 "Content-Disposition": `attachment; filename="video.mp4"`,
               },
             }),
           );
           // Clean up after sending
           setTimeout(() => unlinkSync(tempFile), 5000);
         } else {
           resolve(
             NextResponse.json({ message: "Download failed" }, { status: 500 }),
           );
         }
       });
     });
   }
   ```

### Option 2: Using Third-Party API Service

Use services like:

- **RapidAPI**: https://rapidapi.com/search/video-download
- **API4Video**: Video download API
- **Custom webhook service**: Build your own video download service

Example with API service:

```typescript
const response = await fetch("https://api.example.com/download", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.VIDEO_API_KEY}` },
  body: JSON.stringify({ url, platform }),
});
```

### Option 3: Using FFmpeg + Manual Download

1. Install FFmpeg:

   ```bash
   # Ubuntu/Debian
   sudo apt-get install ffmpeg
   # macOS
   brew install ffmpeg
   # Windows
   choco install ffmpeg
   ```

2. Combine with a video stream parser

## Platform-Specific Notes

### Facebook

- Requires video link from facebook.com or fb.watch
- May require authentication for private videos
- Best quality: HD format

### TikTok

- Support varies by region
- Some services may have restrictions
- May require header spoofing

### Instagram

- Only works with public videos/reels
- Private content cannot be downloaded
- May have rate limiting

### YouTube

- Most reliable platform
- Supports multiple quality options
- Can extract metadata

## Environment Variables

Add to your `.env.local`:

```
VIDEO_API_KEY=your_api_key_here
VIDEO_DOWNLOAD_TEMP_DIR=/tmp
VIDEO_MAX_SIZE=500  # MB
```

## Security Considerations

1. ✅ Validate URLs before processing
2. ✅ Set download size limits
3. ✅ Add rate limiting per IP
4. ✅ Store only temporary files
5. ✅ Add user authentication if needed
6. ✅ Log all download requests
7. ⚠️ Add watermark/notice for compliance

## Testing

Test the current setup:

```bash
curl -X POST http://localhost:3000/api/download-video \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.youtube.com/watch?v=...", "platform":"YouTube"}'
```

## Deployment Notes

- **Vercel**: yt-dlp may not work (use API service instead)
- **Docker**: Include yt-dlp in Dockerfile
- **AWS Lambda**: Use Lambda layers or API gateway
- **Self-hosted**: Full control over installation

## Common Issues

1. **"yt-dlp not found"**: Install yt-dlp or add to PATH
2. **"403 Forbidden"**: Some platforms require headers/cookies
3. **"Timeout"**: Large files need longer timeout
4. **"No audio track"**: Use `best` instead of `best[ext=mp4]`

## Next Steps

1. Choose your implementation method
2. Install dependencies
3. Update `/app/api/download-video/route.ts`
4. Test with sample URLs
5. Add error handling for edge cases
6. Consider adding queue system for large downloads

## Support

The frontend is production-ready. Set up the backend based on your infrastructure and requirements.
