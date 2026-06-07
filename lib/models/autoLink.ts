import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAutoLink extends Document {
  userId: string;
  affiliateLink: string;
  planType: 'starter' | 'pro' | 'max';
  platforms: string[];
  amount: number;
  service: string;
  status: 'Đang tiến hành' | 'completed' | 'failed';
  adminProgress?: string;
  affiliateMetrics?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

const AutoLinkSchema = new Schema<IAutoLink>(
  {
    userId: { type: String, required: true, index: true },
    affiliateLink: { type: String, required: true, trim: true },
    planType: { type: String, required: true, enum: ['starter', 'pro', 'max'] },
    platforms: { type: [String], default: [] },
    amount: { type: Number, default: 0 },
    service: { type: String, default: 'auto-link' },
    status: { type: String, enum: ['Đang tiến hành', 'completed', 'failed'], default: 'Đang tiến hành' },
    adminProgress: { type: String, default: '' },
    affiliateMetrics: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const AutoLink: Model<IAutoLink> =
  mongoose.models.AutoLink || mongoose.model<IAutoLink>('AutoLink', AutoLinkSchema);

export default AutoLink;
