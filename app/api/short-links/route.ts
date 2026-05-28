import crypto from 'crypto';
import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ShortLink, { type IShortLink } from '@/lib/models/shortLink';

const SHORT_LINK_BASE_URL = 'https://www.anbi.vn';

function normalizeUrl(raw: string): string {
    const value = raw.trim();
    if (!value) return '';

    if (/^https?:\/\//i.test(value)) {
        return value;
    }

    return `https://${value}`;
}

function isValidHttpUrl(value: string): boolean {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function createCode(length = 5): string {
    return crypto.randomBytes(length).toString('base64url').replace(/[-_]/g, '').slice(0, length).toLowerCase();
}

function buildShortUrl(code: string): string {
    return `${SHORT_LINK_BASE_URL}/s/${code}`;
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const normalizedUrl = normalizeUrl(String(body?.url || ''));

        if (!isValidHttpUrl(normalizedUrl)) {
            return NextResponse.json({ error: 'Link không hợp lệ' }, { status: 400 });
        }

        await connectDB();

        const existing = await ShortLink.findOne({ longUrl: normalizedUrl }).lean();
        if (existing) {
            const shortUrl = buildShortUrl(existing.code);
            return NextResponse.json({
                code: existing.code,
                longUrl: existing.longUrl,
                shortUrl,
                createdAt: existing.createdAt,
            });
        }

        let record: IShortLink | null = null;

        for (let attempt = 0; attempt < 5; attempt += 1) {
            const code = createCode();

            try {
                record = (await ShortLink.create({
                    code,
                    longUrl: normalizedUrl,
                    clicks: 0,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                })) as IShortLink;
                break;
            } catch (error) {
                const isDuplicate = typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
                if (!isDuplicate) {
                    throw error;
                }
            }
        }

        if (!record) {
            return NextResponse.json({ error: 'Không thể tạo mã rút gọn' }, { status: 500 });
        }

        const shortUrl = buildShortUrl(record.code);
        return NextResponse.json({
            code: record.code,
            longUrl: record.longUrl,
            shortUrl,
            createdAt: record.createdAt,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi không xác định';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}