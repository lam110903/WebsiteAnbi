import mongoose, { Schema, Document } from 'mongoose';

export interface IShopImage extends Document {
  name: string;
  description?: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  category?: string;
  displayOrder?: number;
  isActive?: boolean;
  tags?: string[];
  altText?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const ShopImageSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ['Banner', 'Logo', 'Product', 'Thumbnail', 'Featured', 'Other'],
      default: 'Other',
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tags: [
      {
        type: String,
      },
    ],
    altText: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Middleware: Tự động tạo altText nếu không có
ShopImageSchema.pre('save', function (this: IShopImage) {
  if (!this.altText && this.name) {
    this.altText = this.name;
  }
});

// Index for better query performance
ShopImageSchema.index({ category: 1, displayOrder: 1 });
ShopImageSchema.index({ isActive: 1 });
ShopImageSchema.index({ createdAt: -1 });

const ShopImage = mongoose.models.ShopImage || mongoose.model<IShopImage>('ShopImage', ShopImageSchema);

export default ShopImage;
