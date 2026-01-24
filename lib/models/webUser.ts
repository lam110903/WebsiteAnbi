import mongoose, { Schema, Document } from 'mongoose';

export interface IWebUser extends Document {
  uid: string;
  email?: string;
  balance: number;
  totalRecharged: number;
  group: string;
  points: number;
  coins?: number; // Alias for points
}

const WebUserSchema: Schema = new Schema({
  uid: { type: String, required: true, unique: true },
  email: { type: String, default: '' },
  balance: { type: Number, default: 0 },
  totalRecharged: { type: Number, default: 0 },
  group: { type: String, default: 'Member' },
  points: { type: Number, default: 0 },
  photoURL: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.models.WebUser || mongoose.model<IWebUser>('WebUser', WebUserSchema);
