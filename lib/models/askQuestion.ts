import mongoose, { Schema, Document, ObjectId } from 'mongoose';

export interface IAskQuestion extends Document {
  name: string;
  content: string;
  createdAt: string;
  email?: string;
  photoURL?: string;
  productId: string;
  productName?: string;
  replies?: IReply[];
  adminReply?: {
    content: string;
    createdAt: string;
  };
  adminReplies?: Array<{
    content: string;
    createdAt: string;
  }>;
}

export interface IReply {
  _id?: ObjectId;
  name: string;
  content: string;
  createdAt: string;
  email?: string;
  photoURL?: string;
  parentId?: ObjectId; // Cho phép phản hồi lồng nhau
  replies?: IReply[];
}

const ReplySchema = new Schema<IReply>({
  name: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: String, required: true },
  email: String,
  photoURL: String,
  parentId: { type: Schema.Types.ObjectId, ref: 'Reply', default: null },
  replies: { type: [Object], default: [] },
});

const AskQuestionSchema = new Schema<IAskQuestion>({
  name: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: String, required: true },
  email: String,
  photoURL: String,
  productId: { type: String, required: true },
  productName: String,
  replies: [ReplySchema],
  adminReply: {
    content: { type: String },
    createdAt: { type: String }
  },
  adminReplies: [
    {
      content: { type: String },
      createdAt: { type: String }
    }
  ],
});

export default mongoose.models.AskQuestion || mongoose.model<IAskQuestion>('AskQuestion', AskQuestionSchema);
