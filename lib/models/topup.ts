import mongoose from 'mongoose';

const TopupSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  orderCode: { type: String, required: true, unique: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
  payosData: { type: Object },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.Topup || mongoose.model('Topup', TopupSchema);
