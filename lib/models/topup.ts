import mongoose from 'mongoose';

const TopupSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  orderCode: { type: String },
  serial: { type: String },
  code: { type: String },
  type: { type: String }, // e.g. 'viettel-card', 'payos', etc.
  amount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
  payosData: { type: Object },
  paypalOrderId: { type: String },
  paypalData: { type: Object },
  email: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.Topup || mongoose.model('Topup', TopupSchema);
