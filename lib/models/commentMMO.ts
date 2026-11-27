import mongoose, { Schema, Document } from 'mongoose';

export interface ICommentMMO extends Document {
  productId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  content: string;
  rating?: number;
  isPurchased?: boolean;
  replies?: IReply[];
  isEdited?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IReply {
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  isEdited?: boolean;
  createdAt: Date;
}

const ReplySchema: Schema = new Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userAvatar: { type: String },
    content: { type: String, required: true },
    isEdited: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const CommentMMOSchema: Schema = new Schema(
  {
    productId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userAvatar: { type: String },
    content: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5 },
    isPurchased: { type: Boolean, default: false },
    isEdited: { type: Boolean, default: false },
    replies: [ReplySchema],
  },
  { timestamps: true }
);

CommentMMOSchema.index({ createdAt: -1 });
CommentMMOSchema.index({ userId: 1 });
CommentMMOSchema.index({ productId: 1 });

const CommentMMO = mongoose.models.CommentMMO || mongoose.model<ICommentMMO>('CommentMMO', CommentMMOSchema);

export default CommentMMO;
