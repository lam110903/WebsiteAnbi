
import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  productId: string;
  productName?: string;
  rating: number;
  comment: string;
  images: string[];
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt?: Date;
}

const ReviewSchema: Schema = new Schema({
  // productId is optional now — allow saving by productName when productId is not present
  productId: { type: String, required: false },
  productName: { type: String },
  rating: { type: Number, required: true },
  comment: { type: String, required: true },
  images: { type: [String], default: [] },
  email: { type: String, required: true },
  displayName: { type: String },
  photoURL: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema);
