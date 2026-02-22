import mongoose from 'mongoose';

const favoriteSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  productId: { type: String, required: true },
  // variant-aware key used by client: `${productId}-${version}-${color}`
  wishlistKey: { type: String },
  selectedVersion: { type: String },
  selectedVersionImage: { type: String },
  selectedColor: { type: String },
  selectedColorImage: { type: String },
  selectedColorCode: { type: String },
  // legacy fields (kept for compatibility)
  variantId: { type: String },
  variantName: { type: String },
  productImage: { type: String },
}, { timestamps: true });

export default mongoose.models.Favorite || mongoose.model('Favorite', favoriteSchema);