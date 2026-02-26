import mongoose, { Schema, Document } from 'mongoose';
// ensure SoftwareField model is registered before referencing it in the schema
import './softwareField';

export interface ISoftware extends Document {
  name: string;
  description?: string;
  field?: mongoose.Types.ObjectId | Record<string, unknown>;
  imageData?: string;
  slug?: string;
  price?: number;
  createdAt: Date;
}

const SoftwareSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  field: { type: Schema.Types.ObjectId, ref: 'SoftwareField' },
  slug: { type: String, index: true, unique: false },
  price: { type: Number, default: 0 },
  imageData: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Software || mongoose.model<ISoftware>('Software', SoftwareSchema);
