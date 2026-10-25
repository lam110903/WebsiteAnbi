import mongoose, { Schema, Document } from 'mongoose';

export interface IProductMMO extends Document {
  name: string;
  sellingPrice: number;
  originalPrice: number;
  category: string;
  description: string;
  images: string[];
  tags: string[];
  videoUrl?: string;
  variants?: Array<{
    _id?: string;
    title?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    inventory: number;
    isOutOfStock?: boolean;
  }>;
  discountCode?: string;
  discountStartDate?: string | Date;
  discountEndDate?: string | Date;
  notes?: string;
  uses?: string;
  inventory: number;
  sold: number;
  views: number;
  isOutstanding: boolean;
  isDiscounted: boolean;
  isBestSelling: boolean;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  userId?: string;
}

const ProductMMOSchema: Schema = new Schema({
  name: { type: String, required: true },
  sellingPrice: { type: Number, required: true },
  originalPrice: { type: Number, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  images: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  videoUrl: { type: String, default: '' },
  userId: { type: String, default: '' },
  variants: [{
    title: { type: String, default: '' },
    name: { type: String, required: true },
    sellingPrice: { type: Number, required: true },
    originalPrice: { type: Number, required: true },
    images: { type: [String], default: [] },
    inventory: { type: Number, required: true, default: 0 },
    isOutOfStock: { type: Boolean, default: false }
  }],
  discountCode: { type: String, default: '' },
  discountStartDate: { type: Date, default: null },
  discountEndDate: { type: Date, default: null },
  notes: { type: String, default: '' },
  uses: { type: String, default: '' },
  inventory: { type: Number, required: true, default: 0 },
  sold: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  isOutstanding: { type: Boolean, default: false },
  isDiscounted: { type: Boolean, default: false },
  isBestSelling: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Validate: if discount code exists, dates must also exist
ProductMMOSchema.pre('save', function(this: IProductMMO) {
  if (this.discountCode && (!this.discountStartDate || !this.discountEndDate)) {
    throw new Error('Mã giảm giá bắt buộc phải có ngày bắt đầu và ngày kết thúc');
  }
});

export default mongoose.models.ProductMMO || mongoose.model<IProductMMO>('ProductMMO', ProductMMOSchema);
