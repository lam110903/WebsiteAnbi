# Cloudinary Setup Guide

## Issue

The forum image upload is failing because Cloudinary credentials are not properly configured. The error shows up when trying to upload images for forum posts.

## Solution: Configure Cloudinary

### Step 1: Create a Free Cloudinary Account

1. Go to [cloudinary.com](https://cloudinary.com/users/register/free)
2. Sign up for a free account
3. Verify your email
4. Log into your Cloudinary Dashboard

### Step 2: Get Your Credentials

1. In Cloudinary Dashboard, go to **Settings** (gear icon)
2. Find the **API Keys** tab
3. You'll see:
   - **Cloud Name**: Your unique identifier (e.g., `d12345abc`)
   - **API Key**: Your public API key
   - **API Secret**: Your secret key (keep this private!)

### Step 3: Add to Environment Variables

1. Open `.env.local` in your project root
2. Add these variables (replace with your actual values):

```env
# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name_here
CLOUDINARY_API_KEY=your_api_key_here
CLOUDINARY_API_SECRET=your_api_secret_here
```

**Important:**
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` can be public (used in frontend)
- `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` must NOT be public (API only)
- Never commit `.env.local` to Git

### Step 4: Restart Development Server

1. Stop the current dev server (Ctrl+C)
2. Restart it:
```bash
npm run dev
```

### Step 5: Test Upload

1. Navigate to the forum: `http://localhost:3000/forum`
2. Login with your Google account
3. Try creating a post with an image
4. You should now be able to upload images successfully

## Verification

### Check if Configuration is Loading

1. Open browser DevTools (F12)
2. Go to **Console** tab
3. Look for any messages like:
   - `[API/FORUM/UPLOAD] Cloudinary credentials not fully configured` (means something is missing)
   - Or no message (means it's configured properly)

### Monitor Upload Requests

1. In DevTools, go to **Network** tab
2. Try uploading an image
3. Find the `/api/forum/upload-images` request
4. Check the Response:
   - Success: `{ "success": true, "data": { "urls": [...] } }`
   - Error: `{ "error": "...", "details": "..." }`

### Check Uploaded Files

1. Go to Cloudinary Dashboard
2. Click on **Media Library**
3. Look for `forum-posts` folder
4. Your uploaded images should appear there

## Troubleshooting

### Error: "Cloudinary is not configured"

**Solution:** 
- Double-check that all three environment variables are set in `.env.local`
- Ensure there are no typos
- Restart dev server after adding env vars

### Error: "Invalid API Key/Secret"

**Solution:**
- Copy credentials again from Cloudinary Dashboard
- Make sure you copied the exact values (no extra spaces)
- Go to **Settings > API Keys** again to verify

### Error: "Upload stream error"

**Solution:**
- Check file size (max 5MB per image)
- Verify file is a valid image format (PNG, JPG, GIF, WebP)
- Check your Cloudinary account isn't rate-limited
- Try uploading a smaller file first

### Images Upload but Don't Appear in Post

**Solution:**
- Check browser Console for fetch errors
- Verify Cloudinary URLs are loading (check Network tab in DevTools)
- Make sure Firestore is storing the URLs correctly

## Security Best Practices

### ✅ Do:
- Keep API Secret in `.env.local` only (server-side)
- Use Cloud Name in `NEXT_PUBLIC_*` (it's safe to expose)
- Regularly rotate your API Keys if compromised
- Use Upload Presets for unsigned uploads (advanced)

### ❌ Don't:
- Commit `.env.local` to Git
- Share your API Secret publicly
- Use API Secret in frontend code
- Commit credentials to version control

## Cloudinary Free Plan Limits

- **Storage:** 25 GB
- **Monthly Transformations:** 100,000
- **API Calls:** Unlimited
- **Bandwidth:** 25 GB/month

Perfect for a forum MVP! Upgrade if you need more.

## Using Signed vs Unsigned Uploads

### Current Implementation (Server-Side - Signed)

```typescript
// SERVER ONLY - uses API Secret
cloudinary.uploader.upload_stream({...})
```

**Advantages:**
- More secure (API secret stays on server)
- Can set custom transformations
- More control over uploads

**Current Flow:**
1. User selects image in browser
2. Sends FormData to `/api/forum/upload-images`
3. Server signs request with API Secret
4. Server uploads to Cloudinary
5. Server returns URL to client

### Alternative (Client-Side - Unsigned - Not Used Here)

If you wanted direct client uploads (not recommended for this):
- Use Upload Widget or SDK
- Create Unsigned Upload Preset in Cloudinary
- But less control and less secure

We're using the right approach (server-side) for maximum control and security.

## What Happens After Upload

1. **Upload to Cloudinary**: Image stored in `cloud_name/forum-posts/` folder
2. **Return Secure URL**: Client receives `https://res.cloudinary.com/.../image.jpg`
3. **Save to Firestore**: URL stored in `forumPosts` collection
4. **Display in Forum**: Image URL rendered in post

## Performance Optimization (Optional)

Cloudinary provides automatic optimizations. Current settings:

```typescript
{
  folder: 'forum-posts',
  resource_type: 'auto',
  quality: 'auto:good',        // Auto quality
  fetch_format: 'auto',        // Auto format (WebP, etc)
}
```

This automatically:
- Converts to optimal format for browser
- Reduces file size by 20-40%
- Serves images from CDN (global)

## Next Steps

After confirming uploads work:

1. **Test Firestore**: Verify posts are saved with image URLs
2. **Test Display**: Check images appear in post list
3. **Test Edit/Delete**: Ensure only author can modify posts
4. **Add Real-time Updates**: Consider WebSocket updates for new posts

## Support

If you're still having issues:

1. **Check server logs**: Run dev server and watch for `[API/FORUM/UPLOAD]` messages
2. **Check network**: DevTools Network tab shows exact error response
3. **Verify credentials**: Triple-check in Cloudinary Dashboard
4. **Test with curl**: You can test the upload endpoint directly

```bash
# Test with curl (replace with your cloud name)
curl -F "files=@/path/to/image.png" \
  http://localhost:3000/api/forum/upload-images
```

---

**Status:** Ready after Cloudinary config ✅
