import mongoose, { Schema, Document } from 'mongoose';

export interface IWebUser extends Document {
  uid: string;
  email?: string;
  balance: number;
  totalRecharged: number;
  group: string;
  points: number;
  trustLevel?: number;
  coins?: number; // Alias for points
  displayName?: string;
  nickname?: string;
  introduction?: string;
  skills?: string[];
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  photoURL?: string;
}

const WebUserSchema: Schema = new Schema({
  uid: { type: String, required: true, unique: true },
  email: { type: String, default: '' },
  balance: { type: Number, default: 0 },
  totalRecharged: { type: Number, default: 0 },
  group: { type: String, default: 'Member' },
  points: { type: Number, default: 0 },
  trustLevel: { type: Number, default: 100, min: 0, max: 100 },
  photoURL: { type: String, default: '' },
  displayName: { type: String, default: '' },
  nickname: { type: String, default: '' },
  introduction: { type: String, default: '' },
  skills: [{ type: String }],
  phoneNumber: { type: String, default: '' },
  dateOfBirth: { type: String, default: '' },
  gender: { type: String, default: '' },
  address: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.models.WebUser || mongoose.model<IWebUser>('WebUser', WebUserSchema);
