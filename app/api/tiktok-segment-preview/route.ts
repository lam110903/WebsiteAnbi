import { NextRequest, NextResponse } from 'next/server';
import { chromium, type Browser, type Page } from 'playwright';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function normalizeTikTokUrl(raw: string): string {
    const value = raw.trim();
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) return value;
    return `https://${value}`;
}

function extractVideoId(url: string): string {
    const match = url.match(/video\/(\d+)/i) ?? url.match(/\/(\d{6,})\/?$/i);
    return match?.[1] ?? '';
}

function buildEmbedUrl(url: string): string {
    const videoId = extractVideoId(url);
    if (videoId) {
        return `https://www.tiktok.com/embed/v2/${videoId}`;
    }

    return normalizeTikTokUrl(url);
}

async function captureSegmentImage(page: Page, url: string, seconds: number): Promise<string> {
    const embedUrl = buildEmbedUrl(url);

    await page.goto(embedUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => undefined);
    await page.waitForTimeout(300);

    await page.evaluate((targetTime: number) => {
        const video = document.querySelector('video') as HTMLVideoElement | null;
        if (video) {
            video.currentTime = targetTime;
            video.pause();
            video.muted = true;
        }
    }, Math.max(0, seconds));

    await page.waitForTimeout(200);

    const video = page.locator('video').first();
    await video.waitFor({ state: 'attached', timeout: 15000 }).catch(() => undefined);

    const buffer = await video.screenshot({ type: 'png' }).catch(async () => {
        const fallback = page.locator('body').first();
        return fallback.screenshot({ type: 'png' });
    });

    return `data:image/png;base64,${buffer.toString('base64')}`;
}

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json().catch(() => ({}))) as {
            url?: string;
            segments?: number[];
        };

        const inputUrl = typeof body.url === 'string' ? body.url : '';
        const normalizedUrl = normalizeTikTokUrl(inputUrl);

        if (!normalizedUrl) {
            return NextResponse.json({ error: 'Thiếu URL TikTok.' }, { status: 400 });
        }

        const videoId = extractVideoId(normalizedUrl);
        if (!videoId) {
            return NextResponse.json({ error: 'Link TikTok không hợp lệ.' }, { status: 400 });
        }

        const requestedSegments = Array.isArray(body.segments) && body.segments.length > 0
            ? body.segments.map((value) => Number(value)).filter((value) => Number.isFinite(value) && value >= 0)
            : [0, 2, 4, 6];

        let browser: Browser | null = null;
        try {
            browser = await chromium.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-dev-shm-usage'],
            });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Playwright browser unavailable: ${message}`);
        }

        const context = await browser.newContext({
            viewport: { width: 720, height: 1280 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        });
        const page = await context.newPage();

        try {
            const segments: Array<{ id: number; title: string; timestamp: number; image: string }> = [];

            for (let index = 0; index < requestedSegments.length; index += 1) {
                const timestamp = requestedSegments[index];
                try {
                    const image = await captureSegmentImage(page, normalizedUrl, timestamp);
                    segments.push({
                        id: index,
                        title: `Phân đoạn ${index + 1}`,
                        timestamp,
                        image,
                    });
                } catch (segmentError: unknown) {
                    const errorMessage = segmentError instanceof Error ? segmentError.message : 'Không thể tạo preview phân đoạn.';
                    segments.push({
                        id: index,
                        title: `Phân đoạn ${index + 1}`,
                        timestamp,
                        image: '',
                    });
                    console.warn(`[tiktok-segment-preview] ${errorMessage}`);
                }
            }

            return NextResponse.json({ segments });
        } finally {
            if (browser) {
                await browser.close();
            }
        }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Không thể tạo preview phân đoạn.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
