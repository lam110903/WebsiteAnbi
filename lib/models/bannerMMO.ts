import mongoose, { Schema, Document } from 'mongoose';

export interface IBannerMMO extends Document {
  title?: string;
  link?: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  displayOrder?: number;
  isActive?: boolean;
  altText?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const BannerMMOSchema: Schema = new Schema(
  {
    title: {
      type: String,
      trim: true,
    },
    link: {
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
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    altText: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

BannerMMOSchema.index({ displayOrder: 1, createdAt: -1 });

const BannerMMO = mongoose.models.BannerMMO || mongoose.model<IBannerMMO>('BannerMMO', BannerMMOSchema);

export default BannerMMO;
