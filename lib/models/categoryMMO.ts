import mongoose, { Schema, Document } from 'mongoose';

export interface ICategoryMMO extends Document {
  name: string;
  slug: string;
  description: string;
  image?: string;
  icon?: string;
  color?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const CategoryMMOSchema: Schema = new Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, unique: true, lowercase: true, sparse: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  icon: { type: String, default: '' },
  color: { type: String, default: '#3B82F6' },
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
}, { timestamps: true });

// Auto-generate slug from name
CategoryMMOSchema.pre('save', function(this: ICategoryMMO) {
  if (!this.slug && this.name) {
    this.slug = String(this.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
});

export default mongoose.models.CategoryMMO || mongoose.model<ICategoryMMO>('CategoryMMO', CategoryMMOSchema);
