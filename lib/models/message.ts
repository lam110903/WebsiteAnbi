import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage extends Document {
  from: string;
  to: string;
  content: string;
  timestamp: number;
  read?: boolean;
}

const MessageSchema: Schema = new Schema(
  {
    from: { type: String, required: true, index: true },
    to: { type: String, required: true, index: true },
    content: { type: String, required: true },
    timestamp: { type: Number, required: true },
    read: { type: Boolean, default: false, index: true },
    revoked: { type: Boolean, default: false, index: true },
    revokedAt: { type: Number },
    repliedTo: {
      id: { type: Schema.Types.ObjectId, ref: 'Message' },
      from: { type: String },
      content: { type: String },
      timestamp: { type: Number },
    },
  },
  { timestamps: true }
);

export default mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);
