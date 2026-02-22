import mongoose from 'mongoose';

const favoriteMMOSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  productId: { type: String, required: true },
  productType: { type: String, default: 'mmo' },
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

export default mongoose.models.FavoriteMMO || mongoose.model('FavoriteMMO', favoriteMMOSchema);
