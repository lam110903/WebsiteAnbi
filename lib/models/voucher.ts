import mongoose, { Schema } from 'mongoose';

const VoucherSchema = new Schema({
  code: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  discountType: { type: String, enum: ['percent', 'amount'], required: true },
  discountValue: { type: Number, required: true },
  startDate: { type: String, required: true },
  startTime: { type: String, required: true },
  endDate: { type: String, required: true },
  endTime: { type: String, required: true },
  orderTypes: [{ type: String }],
  selectedProducts: [{ type: String }],
  isActive: { type: Boolean, default: true },
  maxAccounts: { type: Number },
  usedAccounts: [{ type: String }],
  isPublic: { type: Boolean, default: true },
  allOrders: { type: Boolean, default: false },
  minOrderValue: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.Voucher || mongoose.model('Voucher', VoucherSchema);
