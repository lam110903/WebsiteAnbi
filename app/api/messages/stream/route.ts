import { NextResponse, NextRequest } from 'next/server';
import bus from '@/lib/messageBus';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const uid = url.searchParams.get('uid');
  if (!uid) {
    return NextResponse.json({ success: false, error: 'Missing uid' }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // send a comment to keep connection alive
      controller.enqueue(encoder.encode(': connected\n\n'));

      const onMessage = (msg: { from: string; to: string; content: string; timestamp: number; read?: boolean }) => {
        try {
          // only send messages where recipient is this uid
          if (msg.to === uid) {
            const payload = `data: ${JSON.stringify(msg)}\n\n`;
            controller.enqueue(encoder.encode(payload));
          }
        } catch (e) {
          // ignore
        }
      };

      bus.on('message', onMessage);

      // cleanup on client close
      const abort = () => {
        try { bus.off('message', onMessage); } catch {}
        controller.close();
      };

      // Next.js provides signal via req.signal
      if (req.signal) {
        req.signal.addEventListener('abort', abort);
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
