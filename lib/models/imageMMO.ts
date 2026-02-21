import mongoose, { Schema, Document } from 'mongoose';

export interface IImageMMO extends Document {
  title?: string;
  link?: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  slotIndex?: number;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const ImageMMOSchema: Schema = new Schema(
  {
    title: { type: String, trim: true },
    link: { type: String, trim: true },
    imageUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true },
    slotIndex: { type: Number },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ImageMMOSchema.index({ slotIndex: 1, createdAt: -1 });

const ImageMMO = mongoose.models.ImageMMO || mongoose.model<IImageMMO>('ImageMMO', ImageMMOSchema);

export default ImageMMO;
