import { NextRequest, NextResponse } from 'next/server';
import { createRemoteSession } from '@/lib/remoteBrowserStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json().catch(() => ({}))) as {
            url?: string;
            viewport?: { width: number; height: number };
        };

        if (!body.url) {
            return NextResponse.json({ error: 'Thiếu URL.' }, { status: 400 });
        }

        const data = await createRemoteSession(body.url, body.viewport);
        return NextResponse.json(data);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể tạo remote session.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
