import { NextRequest, NextResponse } from 'next/server';
import { getMessages, sendMessage, getAllMessagesOfUser } from '../../../lib/messageService';
import { revokeMessage } from '../../../lib/messageService';

// GET: /api/messages?user1=xxx&user2=yyy hoặc user2=all
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const user1 = searchParams.get('user1');
  const user2 = searchParams.get('user2');
  if (!user1 || !user2) {
    return NextResponse.json({ error: 'Missing user ids' }, { status: 400 });
  }
  let messages;
  if (user2 === 'all') {
    // Lấy tất cả tin nhắn liên quan đến user1
    messages = await getAllMessagesOfUser(user1);
  } else {
    messages = await getMessages(user1, user2);
  }
  return NextResponse.json({ messages });
}

// POST: /api/messages
export async function POST(req: NextRequest) {
  const { from, to, content, repliedToId } = await req.json();
  if (!from || !to || !content) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }
  const message = await sendMessage(from, to, content, repliedToId);
  return NextResponse.json({ message });
}

// PATCH: revoke a message (body: { messageId, actor })
export async function PATCH(req: NextRequest) {
  const { messageId, actor } = await req.json();
  if (!messageId || !actor) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }
  const updated = await revokeMessage(messageId, actor);
  if (!updated) {
    return NextResponse.json({ error: 'Not found or not allowed' }, { status: 404 });
  }
  return NextResponse.json({ message: updated });
}
