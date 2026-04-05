/**
 * Converts various video/media URL formats to embeddable URLs
 * Supports: YouTube, TikTok, Facebook, Instagram, Google Drive
 * @param url - Video URL
 * @returns embeddable video URL or empty string if invalid
 */
export function convertVideoUrl(url: string): string {
  if (!url || !url.trim()) return '';

  const trimmed = url.trim();

  // YouTube & Youtu.be
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
    if (trimmed.includes('youtube.com/embed/')) return trimmed;
    
    let videoId = '';
    const watchMatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtube\.com\/.*[?&]v=)([a-zA-Z0-9_-]{11})/);
    if (watchMatch && watchMatch[1]) videoId = watchMatch[1];
    
    const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch && shortMatch[1]) videoId = shortMatch[1];
    
    if (!videoId && /^[a-zA-Z0-9_-]{11}$/.test(trimmed)) videoId = trimmed;
    
    if (videoId) return `https://www.youtube.com/embed/${videoId}`;
  }

  // TikTok
  if (trimmed.includes('tiktok.com') || trimmed.includes('vm.tiktok.com') || trimmed.includes('vt.tiktok.com')) {
    // Extract video ID from TikTok URL
    // Format: https://www.tiktok.com/@username/video/123456789
    // Format: https://vm.tiktok.com/ZM8xxx/ or https://vt.tiktok.com/ZM8xxx/
    const videoMatch = trimmed.match(/\/video\/(\d+)/);
    if (videoMatch && videoMatch[1]) {
      return `https://www.tiktok.com/embed/v2/${videoMatch[1]}`;
    }
    // Return original for short links
    return trimmed;
  }

  // Facebook (videos)
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.watch')) {
    // Facebook videos can be embedded directly in many cases
    // Format: https://www.facebook.com/watch/?v=VIDEO_ID or fb.watch/VIDEO_ID
    return trimmed;
  }

  // Instagram
  if (trimmed.includes('instagram.com')) {
    // Extract post ID from Instagram URL
    // Format: https://www.instagram.com/p/POST_ID/ or /reel/POST_ID/
    const postMatch = trimmed.match(/(?:\/p\/|\/reel\/)([A-Za-z0-9_-]+)/);
    if (postMatch && postMatch[1]) {
      return `https://www.instagram.com/p/${postMatch[1]}/embed`;
    }
    return trimmed;
  }

  // Google Drive
  if (trimmed.includes('drive.google.com')) {
    // Extract file ID
    // Format: https://drive.google.com/file/d/FILE_ID/view
    const fileMatch = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (fileMatch && fileMatch[1]) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }
    return trimmed;
  }

  // For other video URLs, return as-is
  return trimmed;
}
