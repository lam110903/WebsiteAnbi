import mongoose, { Schema } from 'mongoose';

const VoucherMMOSchema = new Schema({
  code: { type: String, required: true, unique: true },
  title: { type: String, default: '' },
  productIds: [{ type: String }],
  discountType: { type: String, enum: ['percent', 'fixed'], required: true },
  discountValue: { type: Number, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.models.VoucherMMO || mongoose.model('VoucherMMO', VoucherMMOSchema);
