import mongoose, { Schema, Document } from 'mongoose';

export interface IShortLink extends Document {
    code: string;
    longUrl: string;
    clicks: number;
    createdAt: string;
    updatedAt: string;
    lastAccessedAt?: string;
}

const ShortLinkSchema = new Schema<IShortLink>(
    {
        code: { type: String, required: true, unique: true, index: true, trim: true },
        longUrl: { type: String, required: true },
        clicks: { type: Number, default: 0 },
        createdAt: { type: String, required: true },
        updatedAt: { type: String, required: true },
        lastAccessedAt: { type: String },
    },
    {
        versionKey: false,
    }
);

export default mongoose.models.ShortLink || mongoose.model<IShortLink>('ShortLink', ShortLinkSchema);