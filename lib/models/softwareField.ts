import mongoose, { Schema, Document } from 'mongoose';

export interface ISoftwareField extends Document {
  name: string;
  description?: string;
  createdAt: Date;
}

const SoftwareFieldSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.SoftwareField || mongoose.model<ISoftwareField>('SoftwareField', SoftwareFieldSchema);
