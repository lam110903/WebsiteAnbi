import mongoose, { Schema, Document } from 'mongoose';

export interface IOrder extends Document {
  userId: string;
  date: Date;
  products: Array<{
    _id: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  submittedProducts?: Array<{
    _id: string;
    name?: string;
    quantity?: number;
    price?: number;
    image?: string;
    originalPrice?: number;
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
