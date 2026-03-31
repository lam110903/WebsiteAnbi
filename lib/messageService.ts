import connectDB from '@/app/lib/mongodb';
import Message, { IMessage } from '@/lib/models/message';
import bus from '@/lib/messageBus';
import { Types } from 'mongoose';

interface LeanMessage {
  _id?: Types.ObjectId;
  from: string;
  to: string;
  content: string;
  timestamp: number;
  read?: boolean;
  repliedTo?: { id?: Types.ObjectId; from?: string; content?: string; timestamp?: number } | null;
  revoked?: boolean;
  revokedAt?: number | null;
}

export async function getAllMessagesOfUser(uid: string) {
  await connectDB();
  const msgs = await Message.find({ $or: [{ from: uid }, { to: uid }] }).sort({ timestamp: 1 }).lean() as unknown as LeanMessage[];
  return msgs.map(m => ({ id: (m as LeanMessage)._id?.toString?.() || undefined, from: m.from, to: m.to, content: m.content, timestamp: m.timestamp, read: !!m.read, repliedTo: (m as LeanMessage).repliedTo || undefined, revoked: (m as LeanMessage).revoked || false, revokedAt: (m as LeanMessage).revokedAt || undefined }));
}

export async function getMessages(user1: string, user2: string) {
  await connectDB();
  const msgs = await Message.find({
    $or: [
      { from: user1, to: user2 },
      { from: user2, to: user1 },
    ],
  }).sort({ timestamp: 1 }).lean() as unknown as IMessage[];
  // Mark messages sent to user1 from user2 as read
  try {
    await Message.updateMany({ from: user2, to: user1, read: { $ne: true } }, { $set: { read: true } });
  } catch {
    // ignore
  }
  const lm = msgs as unknown as LeanMessage[];
  return lm.map(m => ({ id: m._id?.toString?.() || undefined, from: m.from, to: m.to, content: m.content, timestamp: m.timestamp, read: !!m.read, repliedTo: m.repliedTo || undefined, revoked: m.revoked || false, revokedAt: m.revokedAt || undefined }));
}

export async function sendMessage(from: string, to: string, content: string, repliedToId?: string) {
  await connectDB();
  const timestamp = Date.now();
  let repliedTo: LeanMessage['repliedTo'] | undefined = undefined;
  if (repliedToId) {
    try {
      const target = await Message.findById(repliedToId).lean() as unknown as LeanMessage | null;
      if (target) {
        repliedTo = { id: target._id, from: target.from, content: target.content, timestamp: target.timestamp };
      }
    } catch {
      // ignore
    }
  }
  const doc = await Message.create({ from, to, content, timestamp, read: false, repliedTo });
  const docObj = doc as unknown as LeanMessage & { _id?: Types.ObjectId };
  const result = { id: docObj._id?.toString?.(), from: docObj.from, to: docObj.to, content: docObj.content, timestamp: docObj.timestamp, read: docObj.read || false, repliedTo: docObj.repliedTo || undefined, revoked: docObj.revoked || false, revokedAt: docObj.revokedAt || undefined };
  // publish to bus for realtime listeners
  try {
    bus.emit('message', result);
  } catch {
    // ignore
  }
  return result;
}

export async function revokeMessage(messageId: string, actorUid: string) {
  await connectDB();
  // find message
  const msg = await Message.findById(messageId);
  if (!msg) return null;
  // only sender can revoke
  if (msg.from !== actorUid) return null;
  msg.revoked = true;
  msg.revokedAt = Date.now();
  await msg.save();

  const result = { id: msg._id?.toString?.(), from: msg.from, to: msg.to, content: msg.content, timestamp: msg.timestamp, read: !!msg.read, repliedTo: msg.repliedTo || undefined, revoked: !!msg.revoked, revokedAt: msg.revokedAt };

  // notify both parties by emitting two events targeted to each uid so SSE filters will deliver
  try {
    bus.emit('message', { ...result, to: msg.to });
  } catch {}
  try {
    bus.emit('message', { ...result, to: msg.from });
  } catch {}

  return result;
}

export async function getAllParticipants() {
  await connectDB();
  // distinct from and to fields
  const froms: string[] = await Message.distinct('from');
  const tos: string[] = await Message.distinct('to');
  const set = new Set<string>();
  froms.forEach(f => f && set.add(f));
  tos.forEach(t => t && set.add(t));
  return Array.from(set);
}
