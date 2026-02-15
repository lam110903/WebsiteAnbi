import mongoose, { Schema, Document } from 'mongoose';

export interface IOrder extends Document {
  userId: string;
  date: Date;
  products: Array<{
    _id: string;
    name: string;
    quantity: number;
    price: number;
    image?: string;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    versions?: Array<{ version: string; image?: string }>;
    colors?: Array<{ color: string; image?: string; colorCode?: string }>;
  }>;
  submittedProducts?: Array<{
    _id: string;
    name?: string;
    quantity?: number;
    price?: number;
    image?: string;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    versions?: Array<{ version: string; image?: string }>;
    colors?: Array<{ color: string; image?: string; colorCode?: string }>;
  }>;
  total: number;
  status: string;
  paymentMethod?: string;
}

const OrderSchema: Schema = new Schema({
    orderCode: { type: Number, required: true, unique: true },
  userId: { type: String, required: true },
  date: { type: Date, default: Date.now },
  products: [
    {
      _id: String,
      name: String,
      quantity: Number,
      price: Number,
      image: String,
      originalPrice: Number,
      selectedVersion: String,
      selectedColor: String,
      selectedVersionImage: String,
      selectedColorImage: String,
      selectedColorCode: String,
      versions: [{ version: String, image: String }],
      colors: [{ color: String, image: String, colorCode: String }],
    }
  ],
  submittedProducts: [
    {
      _id: String,
      name: String,
      quantity: Number,
      price: Number,
      image: String,
      originalPrice: Number,
      selectedVersion: String,
      selectedColor: String,
      selectedVersionImage: String,
      selectedColorImage: String,
      selectedColorCode: String,
      versions: [{ version: String, image: String }],
      colors: [{ color: String, image: String, colorCode: String }],
    }
  ],
  total: Number,
  finalTotal: Number,
  info: {
    name: String,
    phone: String,
    city: String,
    district: String,
    ward: String,
    address: String,
    delivery: String,
    email: String,
    note: String,
  },
  voucher: {
    id: String,
    code: String,
    title: String,
    discount: Number,
  },
  discount: Number,
  status: { type: String, default: 'pending' },
  paymentMethod: { type: String, default: '' }
});

export default mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
