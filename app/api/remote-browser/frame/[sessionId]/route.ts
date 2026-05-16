import { NextResponse } from 'next/server';
import { getRemoteScreenshot } from '@/lib/remoteBrowserStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ sessionId: string }> }) {
    try {
        const { sessionId } = await params;
        const png = await getRemoteScreenshot(sessionId);
        const bytes = new Uint8Array(png);

        return new NextResponse(bytes, {
            status: 200,
            headers: {
                'Content-Type': 'image/png',
                'Cache-Control': 'no-store, max-age=0',
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể lấy frame.';
        return NextResponse.json({ error: message }, { status: 404 });
    }
}
