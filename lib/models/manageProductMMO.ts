import mongoose, { Schema } from 'mongoose';

const ProductMMOSchema: Schema = new Schema({
  name: { type: String, required: true },
  sellingPrice: { type: Number, required: true },
  originalPrice: { type: Number, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  images: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  userId: { type: String, default: '' },
  variants: [{
    title: { type: String, default: '' },
    name: { type: String, required: true },
    sellingPrice: { type: Number, required: true },
    originalPrice: { type: Number, required: true },
    images: { type: [String], default: [] },
    inventory: { type: Number, required: true, default: 0 }
  }],
  discountCode: { type: String, default: '' },
  discountStartDate: { type: Date, default: null },
  discountEndDate: { type: Date, default: null },
  notes: { type: String, default: '' },
  uses: { type: String, default: '' },
  inventory: { type: Number, required: true, default: 0 },
  sold: { type: Number, default: 0 },
  isOutstanding: { type: Boolean, default: false },
  isDiscounted: { type: Boolean, default: false },
  isBestSelling: { type: Boolean, default: false },
}, { timestamps: true });

export function getManageProductModel(conn: typeof mongoose) {
  const models = conn.models as Record<string, mongoose.Model<Record<string, unknown>>>;
  return (conn.models && models.ProductMMO) || conn.model('ProductMMO', ProductMMOSchema);
}
