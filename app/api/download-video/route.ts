import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { createReadStream, existsSync } from 'node:fs';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import youtubeDl, { update as updateYtDlpBinary } from 'youtube-dl-exec';

export const runtime = 'nodejs';

interface DownloadRequest {
    url: string;
    platform: string;
    mode?: 'direct' | 'proxy';
}

/**
 * Download video using Social Media Video Downloader API (RapidAPI)
 * Supports: YouTube, Facebook, TikTok, Instagram via RapidAPI; Bilibili via yt-dlp
 * 
 * Setup Instructions:
 * 1. Go to https://rapidapi.com/
 * 2. Sign up for free account
 * 3. Find "Social Media Video Downloader" API
 * 4. Get your API key
 * 5. Add to .env.local: RAPID_API_KEY=your_key_here
 */

const API_HOST = 'social-media-video-downloader.p.rapidapi.com';
const API_BASE_URL = `https://${API_HOST}`;
// TikTok requires longer timeout (120s) due to WS endpoint initialization
const RAPID_API_TIMEOUT_MS = 120000;
const TIKTOK_TIMEOUT_MS = 120000;
const DOWNLOAD_TIMEOUT_MS = 60000;
const BILIBILI_TIMEOUT_MS = 120000;
const DOWNLOAD_URL_CACHE_TTL_MS = 90 * 1000;
const MAX_RETRIES = 2;
const bundledYtDlpPath = path.join(
    process.cwd(),
    'node_modules',
    'youtube-dl-exec',
    'bin',
    process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp',
);
const ytDlpPath = process.env.YT_DLP_PATH?.trim()
    || (existsSync(bundledYtDlpPath) ? bundledYtDlpPath : process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const runYtDlp = youtubeDl.create(ytDlpPath);
let ytDlpUpdatePromise: Promise<void> | null = null;

type PlatformKey = 'tiktok' | 'facebook' | 'instagram' | 'youtube' | 'bilibili';

interface DownloadUrlCacheEntry {
    downloadUrl: string;
    expiresAt: number;
}

const downloadUrlCache = new Map<string, DownloadUrlCacheEntry>();

function buildCacheKey(platform: string, url: string): string {
    return `${platform.toLowerCase().trim()}::${url.trim()}`;
}

function getCachedDownloadUrl(platform: string, url: string): string | null {
    const key = buildCacheKey(platform, url);
    const cached = downloadUrlCache.get(key);
    if (!cached) return null;

    if (Date.now() > cached.expiresAt) {
        downloadUrlCache.delete(key);
        return null;
    }

    return cached.downloadUrl;
}

function setCachedDownloadUrl(platform: string, url: string, downloadUrl: string): void {
    const key = buildCacheKey(platform, url);
    downloadUrlCache.set(key, {
        downloadUrl,
        expiresAt: Date.now() + DOWNLOAD_URL_CACHE_TTL_MS,
    });
}

function sanitizeAxiosError(error: unknown): string {
    if (typeof error === 'object' && error !== null) {
        const maybeAxiosError = error as {
            response?: { status?: number };
            message?: string;
        };
        const status = maybeAxiosError.response?.status;
        const message = maybeAxiosError.message;
        if (message) {
            return status ? `${status} ${message}` : message;
        }
    }
    return error instanceof Error ? error.message : String(error);
}

function extractYouTubeVideoId(url: string): string {
    const watchMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
    if (watchMatch?.[1]) return watchMatch[1];

    const shortsMatch = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/);
    if (shortsMatch?.[1]) return shortsMatch[1];

    throw new Error(`Could not extract videoId from YouTube URL: ${url}`);
}

async function callRapidApi(path: string, params: Record<string, string>, platform?: string): Promise<unknown> {
    const apiKey = process.env.RAPID_API_KEY;
    if (!apiKey) throw new Error('RAPID_API_KEY not configured');

    // Use longer timeout for TikTok due to WS endpoint initialization
    const timeoutMs = platform?.toLowerCase() === 'tiktok' ? TIKTOK_TIMEOUT_MS : RAPID_API_TIMEOUT_MS;

    let lastError: Error | null = null;

    // Retry logic for TikTok with exponential backoff
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await axios.get(`${API_BASE_URL}${path}`, {
                params,
                headers: {
                    'x-rapidapi-key': apiKey,
                    'x-rapidapi-host': API_HOST,
                    'Content-Type': 'application/json',
                },
                timeout: timeoutMs,
            });

            return response.data;
        } catch (error) {
            lastError = error as Error;
            
            // Don't retry if it's an auth error
            if (lastError.message.includes('401') || lastError.message.includes('403')) {
                throw lastError;
            }

            // For TikTok timeouts, retry with exponential backoff
            if (platform?.toLowerCase() === 'tiktok' && attempt < MAX_RETRIES) {
                const delayMs = Math.pow(2, attempt) * 1000; // 1s, 2s
                console.warn(`[Download] TikTok retry ${attempt + 1}/${MAX_RETRIES} after ${delayMs}ms - ${lastError.message}`);
                await new Promise(resolve => setTimeout(resolve, delayMs));
                continue;
            }

            throw lastError;
        }
    }

    throw lastError || new Error('Failed to call RapidAPI after retries');
}

function extractUpstreamErrorMessage(data: unknown): string | null {
    if (!data || typeof data !== 'object') return null;

    const payload = data as Record<string, unknown>;
    const upstreamError = payload.error;
    if (!upstreamError) return null;

    if (typeof upstreamError === 'string' && upstreamError.trim()) {
        return upstreamError;
    }

    if (typeof upstreamError === 'object' && upstreamError !== null) {
        const obj = upstreamError as Record<string, unknown>;
        const candidates = [obj.message, obj.msg, obj.details, obj.error, obj.reason, obj.description];
        for (const candidate of candidates) {
            if (typeof candidate === 'string' && candidate.trim()) {
                return candidate;
            }
        }
    }

    return null;
}

async function fetchFacebookMetadataWithFallback(url: string): Promise<unknown> {
    const attempts: Array<{ path: string; params: Record<string, string>; label: string }> = [
        {
            path: '/facebook/v3/post/details',
            params: { url, renderableFormats: '720p,highres' },
            label: 'v3 with renderableFormats',
        },
        {
            path: '/facebook/v3/post/details',
            params: { url },
            label: 'v3 basic',
        },
        {
            path: '/facebook/v2/post/details',
            params: { url },
            label: 'v2 basic',
        },
    ];

    let lastError: string | null = null;

    for (const attempt of attempts) {
        try {
            const response = await callRapidApi(attempt.path, attempt.params, 'facebook');
            const upstreamError = extractUpstreamErrorMessage(response);

            if (upstreamError) {
                lastError = upstreamError;
                console.warn(`[Download] Facebook metadata attempt failed (${attempt.label}): ${upstreamError}`);
                continue;
            }

            return response;
        } catch (error) {
            lastError = sanitizeAxiosError(error);
            console.warn(`[Download] Facebook metadata attempt error (${attempt.label}): ${lastError}`);
        }
    }

    throw new Error(lastError || 'Upstream API returned no usable Facebook metadata');
}

async function fetchVideoMetadata(platformKey: PlatformKey, url: string): Promise<unknown> {
    switch (platformKey) {
        case 'tiktok':
            return callRapidApi('/tiktok/v3/post/details', { url }, 'tiktok');
        case 'facebook':
            return fetchFacebookMetadataWithFallback(url);
        case 'instagram':
            return callRapidApi('/instagram/v3/media/post/details', {
                url,
                renderableFormats: '720p,highres',
            }, 'instagram');
        case 'youtube': {
            const videoId = extractYouTubeVideoId(url);
            return callRapidApi('/youtube/v3/video/details', {
                videoId,
                urlAccess: 'normal',
                renderableFormats: '720p,highres',
                getTranscript: 'false',
            }, 'youtube');
        }
        default:
            throw new Error(`Platform ${platformKey} not supported. Supported: TikTok, Facebook, Instagram, YouTube, Bilibili`);
    }
}

function normalizePlatform(platform: string): PlatformKey {
    const platformLower = platform.toLowerCase().trim();
    if (platformLower.includes('tiktok')) return 'tiktok';
    if (platformLower.includes('facebook')) return 'facebook';
    if (platformLower.includes('instagram')) return 'instagram';
    if (platformLower.includes('youtube')) return 'youtube';
    if (platformLower.includes('bilibili')) return 'bilibili';
    throw new Error(`Platform ${platform} not supported. Supported: TikTok, Facebook, Instagram, YouTube, Bilibili`);
}

function isBilibiliUrl(url: string): boolean {
    const { hostname, protocol } = new URL(url);
    const host = hostname.toLowerCase();
    const isSupportedHost =
        host === 'bilibili.com'
        || host.endsWith('.bilibili.com')
        || host === 'bilibili.tv'
        || host.endsWith('.bilibili.tv')
        || host === 'b23.tv'
        || host.endsWith('.b23.tv');

    return isSupportedHost && (protocol === 'https:' || protocol === 'http:');
}

function updateYtDlp(): Promise<void> {
    if (!ytDlpUpdatePromise) {
        ytDlpUpdatePromise = updateYtDlpBinary(ytDlpPath)
            .then(() => undefined)
            .finally(() => {
                ytDlpUpdatePromise = null;
            });
    }

    return ytDlpUpdatePromise;
}

async function downloadBilibiliVideo(url: string, fileName: string): Promise<Response> {
    if (!isBilibiliUrl(url)) {
        throw new Error('Vui lòng nhập URL từ bilibili.com, bilibili.tv hoặc b23.tv.');
    }

    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'bilibili-download-'));

    try {
        const outputTemplate = path.join(tempDir, 'video.%(ext)s');
        const options = {
            format: 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b',
            mergeOutputFormat: 'mp4',
            noPlaylist: true,
            noWarnings: true,
            quiet: true,
            ignoreConfig: true,
            maxFilesize: '500M',
            output: outputTemplate,
            ...(ffmpegPath ? { ffmpegLocation: ffmpegPath } : {}),
        };
        const runDownload = () => runYtDlp(url, options, { timeout: BILIBILI_TIMEOUT_MS });

        try {
            await runDownload();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            if (!errorMessage.includes('412')) throw error;

            console.warn('[Download] Bilibili returned HTTP 412; updating yt-dlp and retrying once.');
            try {
                await updateYtDlp();
            } catch (updateError) {
                const updateMessage = updateError instanceof Error ? updateError.message : String(updateError);
                throw new Error(`Bilibili returned HTTP 412 and yt-dlp could not be updated: ${updateMessage}`);
            }
            await runDownload();
        }

        const outputFiles = await readdir(tempDir);
        const videoFile = outputFiles.find((file) => file.toLowerCase().endsWith('.mp4'));
        if (!videoFile) {
            throw new Error('yt-dlp did not produce an MP4 video file.');
        }

        const videoPath = path.join(tempDir, videoFile);
        const fileSize = (await stat(videoPath)).size;
        const fileStream = createReadStream(videoPath);
        fileStream.once('close', () => {
            void rm(tempDir, { recursive: true, force: true }).catch((error: unknown) => {
                console.error('[Download] Failed to remove temporary Bilibili files:', error);
            });
        });
        const iterator = fileStream[Symbol.asyncIterator]();
        const responseBody = new ReadableStream<Uint8Array>({
            async pull(controller) {
                try {
                    const { value, done } = await iterator.next();
                    if (done) {
                        controller.close();
                    } else {
                        controller.enqueue(new Uint8Array(value));
                    }
                } catch (error) {
                    controller.error(error);
                }
            },
            cancel() {
                fileStream.destroy();
            },
        });

        return new Response(responseBody, {
            headers: {
                'Content-Type': 'video/mp4',
                'Content-Disposition': `attachment; filename="${fileName}"`,
                'Content-Length': String(fileSize),
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    } catch (error) {
        await rm(tempDir, { recursive: true, force: true });
        throw error;
    }
}

// Prefer medium quality for faster downloads while keeping acceptable quality.
function qualityRank(label: string | undefined): number {
    if (!label) return 10;
    const normalized = label.toLowerCase();

    if (normalized.includes('360')) return 1;
    if (normalized.includes('480')) return 2;
    if (normalized.includes('540')) return 3;
    if (normalized.includes('720') || normalized.includes('native_hd')) return 4;
    if (normalized.includes('1080') || normalized.includes('full_hd')) return 6;
    if (normalized.includes('1440') || normalized.includes('2k')) return 8;
    if (normalized.includes('2160') || normalized.includes('4k')) return 9;
    if (normalized.includes('highres')) return 7;
    return 5;
}

type StreamCandidate = {
    label?: string;
    url?: string;
    hasAudio?: boolean;
    audio?: unknown;
    format?: string;
    mimeType?: string;
    quality?: string;
    acodec?: string;
    codec?: string;
    container?: string;
    type?: string;
    adaptive?: boolean;
    isAdaptive?: boolean;
    dash?: boolean;
    isDash?: boolean;
};

function hasNoAudioHint(item: StreamCandidate): boolean {
    if (item.hasAudio === false) return true;

    const acodec = (item.acodec || '').toLowerCase();
    if (acodec === 'none') return true;

    const hints = [
        item.label,
        item.format,
        item.mimeType,
        item.quality,
        item.codec,
        item.container,
        item.type,
    ]
        .filter((v): v is string => typeof v === 'string')
        .join(' ')
        .toLowerCase();

    if (item.adaptive === true || item.isAdaptive === true || item.dash === true || item.isDash === true) {
        return true;
    }

    return (
        hints.includes('no audio')
        || hints.includes('no_audio')
        || hints.includes('video-only')
        || hints.includes('video only')
        || hints.includes('audio: none')
        || hints.includes('dash')
        || hints.includes('adaptive')
        || hints.includes('separate audio')
    );
}

function hasAudioHint(item: StreamCandidate): boolean {
    if (item.hasAudio === true) return true;
    if (hasNoAudioHint(item)) return false;

    const hints = [item.label, item.format, item.mimeType, item.quality]
        .filter((v): v is string => typeof v === 'string')
        .join(' ')
        .toLowerCase();

    if (!hints) return false;

    return hints.includes('audio') || hints.includes('render') || hints.includes('mux') || hints.includes('progressive');
}

function pickPreferredVideoUrl(videos: StreamCandidate[]): string | null {
    const valid = videos.filter((v) => typeof v?.url === 'string' && v.url.length > 0);
    if (valid.length === 0) return null;

    // Prefer streams that likely contain audio first, then rank by quality.
    const audioFirst = valid.filter((item) => hasAudioHint(item));
    const pool = audioFirst.length > 0 ? audioFirst : valid;
    const sorted = [...pool].sort((a, b) => qualityRank(a.label) - qualityRank(b.label));
    const preferred = sorted.find((v) => qualityRank(v.label) <= 4) ?? sorted[0];
    return preferred.url ?? null;
}

function pickPreferredRenderableUrl(items: StreamCandidate[]): string | null {
    const valid = items.filter((v) => typeof v?.url === 'string' && v.url.length > 0);
    if (valid.length === 0) return null;

    // Prefer streams that explicitly expose audio or are marked renderable/muxed.
    const audioCandidates = valid.filter((item) => hasAudioHint(item));

    const pool = audioCandidates.length > 0 ? audioCandidates : valid;
    const sorted = [...pool].sort((a, b) => qualityRank(a.label) - qualityRank(b.label));
    const preferred = sorted.find((v) => qualityRank(v.label) <= 6) ?? sorted[0];
    return preferred.url ?? null;
}

function pickFacebookNativeUrl(record: Record<string, unknown>): string | null {
    const knownUrlKeys = [
        'browser_native_hd_url',
        'browser_native_sd_url',
        'playable_url_quality_hd',
        'playable_url',
        'hd_url',
        'sd_url',
        'source',
    ];

    for (const key of knownUrlKeys) {
        const value = record[key];
        if (typeof value === 'string' && /^https?:\/\//i.test(value)) {
            return value;
        }
    }

    return null;
}

// Platform-specific video URL extraction functions
function extractVideoUrlFromResponse(data: unknown, platform: string): string {
    const apiData = data as Record<string, unknown>;
    const upstreamError = extractUpstreamErrorMessage(data);
    if (upstreamError) {
        throw new Error(`Upstream API error for ${platform}: ${upstreamError}`);
    }

    // Handle response with error/contents/metadata structure (Facebook format)
    if (Array.isArray(apiData.contents) && apiData.contents.length > 0) {
        console.log(`[Download] Found 'contents' array with ${apiData.contents.length} items`);
        
        for (let i = 0; i < apiData.contents.length; i++) {
            const content = apiData.contents[i] as Record<string, unknown>;
            const facebookNativeUrl = pickFacebookNativeUrl(content);
            if (facebookNativeUrl) {
                console.log(`[Download] Selected native Facebook URL from contents[${i}]`);
                return facebookNativeUrl;
            }

            // Prefer renderable/muxed streams first because they usually include audio.
            if (Array.isArray(content.renderableVideos) && content.renderableVideos.length > 0) {
                const preferredRenderable = pickPreferredRenderableUrl(content.renderableVideos as StreamCandidate[]);
                if (preferredRenderable) {
                    const selected = (content.renderableVideos as Array<{ label?: string; url?: string }>).find((v) => v.url === preferredRenderable);
                    console.log(`[Download] Selected renderable video from contents[${i}].renderableVideos (quality: ${selected?.label || 'unknown'})`);
                    return preferredRenderable;
                }
            }
            
            // Check for videos array (Facebook format)
            if (Array.isArray(content.videos) && content.videos.length > 0) {
                console.log(`[Download] Found videos array in contents[${i}]`);

                const preferredUrl = pickPreferredVideoUrl(content.videos as StreamCandidate[]);
                if (preferredUrl) {
                    const preferredVideo = (content.videos as Array<{ label?: string; url?: string; hasAudio?: boolean; audio?: unknown }>).find((v) => v.url === preferredUrl);
                    console.log(`[Download] Selected preferred quality from contents[${i}].videos (quality: ${preferredVideo?.label || 'unknown'})`);
                    return preferredUrl;
                }
            }
            
            // Check for direct video field
            if (content.video) {
                if (Array.isArray(content.video) && content.video.length > 0) {
                    const videoObj = content.video[content.video.length - 1] as { url?: string };
                    if (videoObj?.url) {
                        console.log(`[Download] Found video URL in contents[${i}].video array`);
                        return videoObj.url;
                    }
                } else if (typeof content.video === 'string') {
                    console.log(`[Download] Found video URL in contents[${i}].video string`);
                    return content.video;
                }
            }
            
            // Check for other URL fields
            if (typeof content.videoUrl === 'string') {
                console.log(`[Download] Found video URL in contents[${i}].videoUrl`);
                return content.videoUrl;
            }
            if (typeof content.url === 'string') {
                console.log(`[Download] Found video URL in contents[${i}].url`);
                return content.url;
            }
        }
    }

    // Handle response with data field
    if (apiData.data) {
        const responseData = apiData.data as Record<string, unknown> | Array<Record<string, unknown>>;
        
        if (Array.isArray(responseData)) {
            console.log(`[Download] data is array with ${responseData.length} items`);
            for (let i = 0; i < responseData.length; i++) {
                const item = responseData[i] as { url?: string };
                if (typeof item?.url === 'string') {
                    console.log(`[Download] Found video URL in data[${i}].url`);
                    return item.url;
                }
            }
        } else {
            const facebookNativeUrl = pickFacebookNativeUrl(responseData);
            if (facebookNativeUrl) {
                console.log('[Download] Found video URL in data native Facebook fields');
                return facebookNativeUrl;
            }

            if (Array.isArray(responseData.renderableVideos) && responseData.renderableVideos.length > 0) {
                const preferredRenderable = pickPreferredRenderableUrl(responseData.renderableVideos as StreamCandidate[]);
                if (preferredRenderable) {
                    console.log('[Download] Found video URL in data.renderableVideos');
                    return preferredRenderable;
                }
            }

            if (responseData.video) {
                if (Array.isArray(responseData.video) && responseData.video.length > 0) {
                    const videoObj = responseData.video[responseData.video.length - 1] as { url?: string };
                    if (videoObj?.url) {
                        console.log('[Download] Found video URL in data.video array');
                        return videoObj.url;
                    }
                } else if (typeof responseData.video === 'string') {
                    console.log('[Download] Found video URL in data.video string');
                    return responseData.video;
                }
            }

            if (typeof responseData.playAddr === 'string') {
                console.log('[Download] Found video URL in data.playAddr');
                return responseData.playAddr;
            }
            if (typeof responseData.downloadAddr === 'string') {
                console.log('[Download] Found video URL in data.downloadAddr');
                return responseData.downloadAddr;
            }

            if (typeof responseData.videoUrl === 'string') {
                console.log('[Download] Found video URL in data.videoUrl');
                return responseData.videoUrl;
            }

            if (typeof responseData.downloadUrl === 'string') {
                console.log('[Download] Found video URL in data.downloadUrl');
                return responseData.downloadUrl;
            }
        }
    }

    // Top-level video array
    if (Array.isArray(apiData.video) && apiData.video.length > 0) {
        const videoObj = apiData.video[apiData.video.length - 1] as { url?: string };
        if (videoObj?.url) {
            console.log('[Download] Found video URL in top-level video array');
            return videoObj.url;
        }
    }

    if (Array.isArray(apiData.renderableVideos) && apiData.renderableVideos.length > 0) {
        const preferredRenderable = pickPreferredRenderableUrl(apiData.renderableVideos);
        if (preferredRenderable) {
            console.log('[Download] Found video URL in top-level renderableVideos');
            return preferredRenderable;
        }
    }

    // Top-level direct URL fields
    if (typeof apiData.url === 'string') {
        console.log('[Download] Found video URL in data.url');
        return apiData.url;
    }
    if (typeof apiData.videoUrl === 'string') {
        console.log('[Download] Found video URL in data.videoUrl');
        return apiData.videoUrl;
    }

    console.error('[Download] Could not find video URL in response:', {
        platform,
        responseKeys: Object.keys(apiData),
        dataKeys: apiData.data && typeof apiData.data === 'object' ? Object.keys(apiData.data as Record<string, unknown>) : 'no data field',
        contentsLength: Array.isArray(apiData.contents) ? apiData.contents.length : 'not array',
        metadataKeys: apiData.metadata && typeof apiData.metadata === 'object' ? Object.keys(apiData.metadata as Record<string, unknown>) : 'no metadata field',
    });

    throw new Error(`Cannot extract video URL from ${platform} response`);
}

// Get video download URL based on platform
async function getVideoDownloadUrl(url: string, platform: string): Promise<string> {
    console.log(`[Download] Fetching download URL for ${platform}: ${url}`);
    const cachedUrl = getCachedDownloadUrl(platform, url);
    if (cachedUrl) {
        console.log(`[Download] Cache hit for ${platform}`);
        return cachedUrl;
    }

    try {
        const platformKey = normalizePlatform(platform);
        const responseData = await fetchVideoMetadata(platformKey, url);
        const downloadUrl = extractVideoUrlFromResponse(responseData, platform);
        setCachedDownloadUrl(platform, url, downloadUrl);
        return downloadUrl;
    } catch (error) {
        const errorMsg = sanitizeAxiosError(error);
        console.error(`[Download] Failed to get video for ${platform}:`, errorMsg);
        throw error;
    }
}

async function proxyVideoResponse(downloadUrl: string, fileName: string): Promise<Response> {
    console.log('[Download] Streaming video from:', downloadUrl.substring(0, 100) + '...');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);

    try {
        const upstream = await fetch(downloadUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
            signal: controller.signal,
            redirect: 'follow',
        });

        if (!upstream.ok || !upstream.body) {
            throw new Error(`Failed to download video: ${upstream.status} ${upstream.statusText}`);
        }

        const contentLength = upstream.headers.get('content-length');
        const contentType = upstream.headers.get('content-type') || 'video/mp4';

        return new Response(upstream.body, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Content-Disposition': `attachment; filename="${fileName}"`,
                ...(contentLength ? { 'Content-Length': contentLength } : {}),
                'Cache-Control': 'no-cache, no-store, must-revalidate',
            },
        });
    } finally {
        clearTimeout(timeoutId);
    }
}


export async function POST(request: NextRequest) {
    try {
        const body: DownloadRequest = await request.json();
        const { url, platform, mode = 'direct' } = body;

        // Validation
        if (!url) {
            return NextResponse.json(
                { message: 'URL video không được cung cấp' },
                { status: 400 }
            );
        }

        if (!platform) {
            return NextResponse.json(
                { message: 'Nền tảng không được xác định' },
                { status: 400 }
            );
        }

        // Validate URL format
        try {
            new URL(url);
        } catch {
            return NextResponse.json(
                { message: 'URL không hợp lệ' },
                { status: 400 }
            );
        }

        console.log(`[Download] Starting download for ${platform}: ${url}`);

        const platformKey = normalizePlatform(platform);
        const timestamp = new Date().toISOString().slice(0, 10);
        const fileName = `video_${platformKey}_${timestamp}.mp4`;

        if (platformKey === 'bilibili') {
            if (mode !== 'proxy') {
                return NextResponse.json(
                    { message: 'Bilibili cần tải qua proxy; hãy gửi yêu cầu với mode="proxy".' },
                    { status: 400 },
                );
            }

            return await downloadBilibiliVideo(url, fileName);
        }

        // Get download URL from external service
        const downloadUrl = await getVideoDownloadUrl(url, platform);

        if (mode === 'direct') {
            console.log('[Download] Returning direct URL mode for faster client-side download');
            return NextResponse.json({
                success: true,
                mode: 'direct',
                downloadUrl,
                fileName,
            });
        }

        console.log(`[Download] Got download URL, proxy streaming video`);
        return await proxyVideoResponse(downloadUrl, fileName);

    } catch (error) {
        console.error('[Download] Error:', error);

        const errorDetails = error && typeof error === 'object'
            ? error as { code?: unknown; path?: unknown; message?: unknown }
            : null;
        const errorMessage = error instanceof Error && error.message.trim()
            ? error.message
            : errorDetails?.code === 'ENOENT'
                ? `yt-dlp executable not found at ${String(errorDetails.path || ytDlpPath)}`
                : 'Lỗi không xác định';

        // Provide helpful error messages
        let userMessage = `Lỗi khi tải video: ${errorMessage}`;
        let statusCode = 500;

        if (errorMessage.includes('RAPID_API_KEY')) {
            userMessage = 'Máy chủ chưa được cấu hình. Vui lòng:\n1. Đăng ký tại https://rapidapi.com/\n2. Tìm "Social Media Video Downloader" API\n3. Sao chép API key vào .env.local (RAPID_API_KEY)\n4. Khởi động lại server';
            statusCode = 503;
        } else if (errorMessage.includes('not supported')) {
            userMessage = 'Platform không được hỗ trợ. Vui lòng dùng: TikTok, Facebook, Instagram, YouTube hoặc Bilibili.';
            statusCode = 400;
        } else if (errorMessage.includes('yt-dlp executable not found')) {
            userMessage = 'Máy chủ chưa tìm thấy yt-dlp. Hãy cài yt-dlp hoặc đặt biến môi trường YT_DLP_PATH trỏ đến file thực thi.';
            statusCode = 503;
        } else if (errorMessage.includes('Vui lòng nhập URL từ')) {
            userMessage = errorMessage;
            statusCode = 400;
        } else if (errorMessage.includes('yt-dlp did not produce')) {
            userMessage = 'Không thể trích xuất video Bilibili. Video có thể riêng tư, không khả dụng hoặc cần đăng nhập.';
            statusCode = 400;
        } else if (errorMessage.includes('412')) {
            userMessage = 'Bilibili từ chối yêu cầu lấy thông tin video (HTTP 412). Máy chủ đã thử cập nhật yt-dlp nhưng vẫn không thành công. Hãy cập nhật yt-dlp thủ công, thử lại sau hoặc kiểm tra giới hạn truy cập theo IP/tài khoản của Bilibili.';
            statusCode = 503;
        } else if (errorMessage.includes('failed to extract media') || errorMessage.includes('unavailable')) {
            userMessage = 'Không thể lấy video. Video có thể:\n- Đã bị xóa hoặc đã hết hạn\n- Là video riêng tư\n- Bị giới hạn theo vùng\n- API không hỗ trợ loại video này\n\nVui lòng thử với video khác.';
            statusCode = 400;
        } else if (errorMessage.includes('private') || errorMessage.includes('deleted') || errorMessage.includes('empty contents')) {
            userMessage = 'Không thể tải video. Video có thể:\n- Là video riêng tư\n- Đã bị xóa\n- Link không hợp lệ\n\nVui lòng kiểm tra lại URL.';
            statusCode = 400;
        } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
            userMessage = 'API key không hợp lệ hoặc đã hết quota. Vui lòng:\n1. Kiểm tra RapidAPI dashboard\n2. Đảm bảo API key được dán vào .env.local\n3. Kiểm tra xem free tier có còn hạn không';
            statusCode = 403;
        } else if (errorMessage.includes('404') || errorMessage.includes('Not Found')) {
            userMessage = 'Không thể lấy video. Link có thể không hợp lệ hoặc video không tồn tại.';
            statusCode = 404;
        } else if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
            userMessage = 'Quá hạn thời gian. Video quá lớn hoặc máy chủ RapidAPI bận. Vui lòng:\n1. Thử lại sau vài phút\n2. Thử với video khác\n3. Kiểm tra kết nối internet';
            statusCode = 504;
        } else if (errorMessage.includes('Cannot extract video URL')) {
            userMessage = 'Không thể trích xuất video từ response. API format có thể đã thay đổi hoặc video không khả dụng.';
            statusCode = 400;
        } else if (errorMessage.includes('Upstream API error for')) {
            userMessage = `Không thể lấy video từ nền tảng nguồn. Chi tiết: ${errorMessage.replace('Upstream API error for ', '')}`;
            statusCode = 400;
        } else if (errorMessage.includes('Failed to download video')) {
            userMessage = 'Lỗi khi tải video. Vui lòng thử lại.';
            statusCode = 400;
        } else if (errorMessage.includes('Could not extract videoId')) {
            userMessage = 'Link YouTube không hợp lệ. Vui lòng dùng link có format:\n- youtube.com/watch?v=VIDEO_ID\n- youtube.com/shorts/VIDEO_ID\n- youtu.be/VIDEO_ID';
            statusCode = 400;
        }

        return NextResponse.json(
            { message: userMessage },
            { status: statusCode }
        );
    }
}

// GET endpoint for checking API status
export async function GET() {
    try {
        const apiKey = process.env.RAPID_API_KEY;
        const isConfigured = !!apiKey;

        console.log('[Download] GET request - API Key configured:', isConfigured);
        if (apiKey) {
            console.log('[Download] API Key preview:', apiKey.substring(0, 15) + '...');
        }

        return NextResponse.json({
            status: isConfigured ? 'ready' : 'not_configured',
            message: isConfigured
                ? 'RapidAPI downloads are ready; Bilibili uses yt-dlp'
                : 'RAPID_API_KEY not configured; Bilibili uses yt-dlp',
            service: 'Social Media Video Downloader (RapidAPI)',
            supportedPlatforms: ['TikTok', 'Facebook', 'Instagram', 'YouTube', 'Bilibili'],
            apiEndpoints: {
                tiktok: `${API_BASE_URL}/tiktok/v3/post/details`,
                facebook: `${API_BASE_URL}/facebook/v3/post/details`,
                instagram: `${API_BASE_URL}/instagram/v3/media/post/details`,
                youtube: `${API_BASE_URL}/youtube/v3/video/details`,
                bilibili: 'yt-dlp',
            },
            apiKeyStatus: {
                configured: isConfigured,
                preview: isConfigured ? apiKey.substring(0, 15) + '...' : null,
            },
            setupInstructions: isConfigured ? null : {
                step1: 'Go to https://rapidapi.com/',
                step2: 'Sign up for free account',
                step3: 'Find "Social Media Video Downloader" API',
                step4: 'Get your API key',
                step5: 'Add to .env.local: RAPID_API_KEY=your_key_here',
                step6: 'Restart development server (npm run dev)',
                step7: 'Test with: curl http://localhost:3000/api/download-video',
            },
            testRequest: {
                method: 'POST',
                url: '/api/download-video',
                body: {
                    platform: 'TikTok',
                    url: 'https://www.tiktok.com/@username/video/1234567890',
                },
            },
        });
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { status: 'error', message: errorMsg },
            { status: 500 }
        );
    }
}
