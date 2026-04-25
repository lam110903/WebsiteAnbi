# Video Download Feature - Deployment Guide

## Overview

This app now includes a **full-featured video download** capability supporting Facebook, TikTok, Instagram, YouTube, and 1000+ other platforms. The feature requires `yt-dlp`, which is included in the Docker setup.

## Local Development

### Prerequisites

- Docker Desktop installed
- `MONGODB_URI` and `NEXTAUTH_SECRET` environment variables

### Run Locally with Docker

```bash
# Build and run
docker-compose up --build

# The app will be available at http://localhost:3000
```

### Run Locally without Docker

```bash
# Install dependencies
npm install

# Install yt-dlp (Windows)
pip install yt-dlp

# Or install yt-dlp (Mac/Linux)
brew install yt-dlp
# or
sudo apt-get install yt-dlp

# Start dev server
npm run dev
```

---

## Production Deployment

### Option 1: Railway (Recommended)

**Pros:**

- Easy GitHub integration
- Auto-deploy on push
- Good free tier
- ~$5/month for small apps

**Steps:**

1. **Push to GitHub:**

   ```bash
   git add .
   git commit -m "Add video download feature with Docker"
   git push origin main
   ```

2. **Go to [Railway.app](https://railway.app)**
   - Click "New Project"
   - Select "Deploy from GitHub"
   - Choose your repository
   - Select the branch

3. **Configure Environment Variables:**
   - In Railway dashboard, go to Variables
   - Add from your `.env.local`:
     ```
     MONGODB_URI=your_mongodb_url
     NEXTAUTH_URL=https://your-app.railway.app
     NEXTAUTH_SECRET=your_secret_key
     NODE_ENV=production
     ```

4. **Connect Database (if MongoDB Atlas):**
   - Allow Railway IP in MongoDB Atlas network access
   - Get your MongoDB URI from Atlas

5. **Deploy:**
   - Railway will automatically build and deploy using Dockerfile
   - Your app will be live at `https://your-app.railway.app`

6. **Test Video Download:**
   ```bash
   curl https://your-app.railway.app/api/download-video
   # Should return status and available tools
   ```

---

### Option 2: Render

**Pros:**

- Free tier available
- Simple deployment
- Good documentation

**Steps:**

1. **Create [Render.com](https://render.com) account**

2. **Connect GitHub**
   - Dashboard → Connect to GitHub
   - Select your repository

3. **Create Web Service**
   - Select the repo
   - Name: `video-downloader` (or your choice)
   - Region: Singapore (closest to Vietnam)
   - Runtime: Docker
   - Build: `docker build -t myapp .`
   - Start: `npm start`

4. **Add Environment Variables:**
   - MONGODB_URI
   - NEXTAUTH_URL (will be shown after deployment)
   - NEXTAUTH_SECRET
   - NODE_ENV=production

5. **Deploy**
   - Click "Deploy"
   - Wait 5-10 minutes for build
   - Your URL will be `https://your-app.onrender.com`

---

### Option 3: AWS EC2 (VPS)

**Pros:**

- Full control
- Scalable
- More complex

**Steps:**

1. **Launch Ubuntu 22.04 LTS instance**

2. **SSH into instance:**

   ```bash
   ssh -i your-key.pem ubuntu@your-instance-ip
   ```

3. **Install Docker:**

   ```bash
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   sudo usermod -aG docker ubuntu
   ```

4. **Clone your repo:**

   ```bash
   git clone https://github.com/yourusername/your-repo.git
   cd your-repo
   ```

5. **Create `.env` file with your variables:**

   ```bash
   nano .env
   # Paste your env variables
   ```

6. **Run with Docker:**

   ```bash
   docker build -t my-app .
   docker run -d \
     -p 80:3000 \
     --env-file .env \
     --name my-app \
     my-app
   ```

7. **Setup Nginx (reverse proxy):**
   ```bash
   sudo apt-get install nginx
   sudo systemctl start nginx
   # Configure nginx to proxy to localhost:3000
   ```

---

## Testing the Feature

### Check API Status

```bash
curl https://your-domain.com/api/download-video
```

Response:

```json
{
  "status": "Video download ready (using: yt-dlp)",
  "availableTools": ["yt-dlp"],
  "message": "Video download API is ready",
  "supportedPlatforms": [
    "Facebook",
    "TikTok",
    "Instagram",
    "YouTube",
    "and 1000+ more"
  ]
}
```

### Download a Video

```bash
curl -X POST https://your-domain.com/api/download-video \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.facebook.com/reel/your-reel-id",
    "platform": "Facebook"
  }' \
  --output video.mp4
```

---

## Troubleshooting

### "yt-dlp command not found"

- **Local:** Run `pip install yt-dlp`
- **Docker:** Rebuild image: `docker-compose up --build`
- **Production:** Check Dockerfile is correct and rebuild

### Download Timeout

- Increase timeout in `route.ts` (currently 5 minutes)
- Check internet connection on server

### Disk Space Issues

- Videos are saved to `/tmp` and auto-cleaned
- Monitor server disk usage: `df -h`

### Still not working?

Check logs:

```bash
# Docker
docker-compose logs -f app

# Railway
# Check Deployment → Logs

# Render
# Check Logs tab in dashboard
```

---

## Cost Comparison

| Platform    | Starter Price      | Notes                                    |
| ----------- | ------------------ | ---------------------------------------- |
| **Railway** | ~$5/month          | Generous free tier, easy scaling         |
| **Render**  | Free + $7/mo       | Free tier has limitations, auto-pause    |
| **AWS EC2** | ~$3/month          | More control, steeper learning curve     |
| **Vercel**  | Free (with limits) | No system commands - won't work for this |

**Recommendation for Vietnam:** Railway (best value + performance)

---

## Next Steps

1. Choose a deployment platform
2. Set up environment variables
3. Deploy
4. Test with sample video URL
5. Add to your production UI

Happy deploying! 🚀
