import { NextRequest, NextResponse } from 'next/server';
import { remoteClick, remoteNavigate, remotePressKey, remoteType } from '@/lib/remoteBrowserStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ActionBody =
    | { type: 'click'; x: number; y: number }
    | { type: 'type'; text: string }
    | { type: 'key'; key: string }
    | { type: 'navigate'; url: string };

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
    try {
        const { sessionId } = await params;
        const body = (await request.json()) as ActionBody;

        if (!body?.type) {
            return NextResponse.json({ error: 'Thiếu type action.' }, { status: 400 });
        }

        if (body.type === 'click') {
            await remoteClick(sessionId, Number(body.x), Number(body.y));
            return NextResponse.json({ ok: true });
        }

        if (body.type === 'type') {
            await remoteType(sessionId, body.text || '');
            return NextResponse.json({ ok: true });
        }

        if (body.type === 'key') {
            await remotePressKey(sessionId, body.key);
            return NextResponse.json({ ok: true });
        }

        if (body.type === 'navigate') {
            await remoteNavigate(sessionId, body.url);
            return NextResponse.json({ ok: true });
        }

        return NextResponse.json({ error: 'Action không hợp lệ.' }, { status: 400 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Không thể thực thi action.';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
