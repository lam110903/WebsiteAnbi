import mongoose, { Schema, Document } from 'mongoose';
import './product.ts'; // Import Product model

export interface IPromotion extends Document {
  name: string;
  price: number;
  image: string;
  productIds: string[]; // Array of product IDs
  active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const PromotionSchema: Schema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  image: { type: String, required: true },
  productIds: [
    {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    }
  ],
  active: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.models.Promotion || mongoose.model<IPromotion>('Promotion', PromotionSchema);
