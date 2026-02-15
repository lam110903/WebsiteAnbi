import mongoose, { Schema, Document } from 'mongoose';

export interface ICartItem {
  _id: string;
  name: string;
  image: string;
  subImages?: string[];
  stock: number;
  quantity: number;
  price?: number;
  originalPrice?: number;
  selectedVersion?: string;
  selectedColor?: string;
  selectedVersionImage?: string;
  selectedColorImage?: string;
  selectedColorCode?: string;
  versions?: (string | { name: string; image?: string; _id?: string })[];
  colors?: (string | { color: string; image?: string; colorCode?: string })[];
}

export interface ICart extends Document {
  userId: string;
  items: ICartItem[];
}

const CartSchema: Schema = new Schema({
  userId: { type: String, required: true, unique: true },
  items: [
    {
      _id: { type: String, required: true },
      name: { type: String, required: true },
      image: { type: String },
      subImages: [{ type: String }],
      stock: { type: Number },
      quantity: { type: Number, default: 1 },
      price: { type: Number },
      originalPrice: { type: Number },
      selectedVersion: { type: String },
      selectedColor: { type: String },
      selectedVersionImage: { type: String },
      selectedColorImage: { type: String },
      selectedColorCode: { type: String },
      versions: [{
        _id: { type: String },
        name: { type: String },
        image: { type: String },
        type: Schema.Types.Mixed
      }],
      colors: [{
        color: { type: String },
        image: { type: String },
        colorCode: { type: String },
        type: Schema.Types.Mixed
      }]
    }
  ]
});

export default mongoose.models.Cart || mongoose.model<ICart>('Cart', CartSchema);
