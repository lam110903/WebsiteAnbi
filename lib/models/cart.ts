import mongoose, { Schema, Document } from 'mongoose';

export interface ICartItem {
  _id: string;
  name: string;
  image: string;
  stock: number;
  quantity: number;
  price?: number;
  originalPrice?: number;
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
      stock: { type: Number },
      quantity: { type: Number, default: 1 },
      price: { type: Number },
      originalPrice: { type: Number },
    }
  ]
});

export default mongoose.models.Cart || mongoose.model<ICart>('Cart', CartSchema);
