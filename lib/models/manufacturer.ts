import mongoose, { Schema, Document } from 'mongoose';

export interface IManufacturer extends Document {
  name: string;
  country: string;
  image?: string;
}

const ManufacturerSchema: Schema = new Schema({
  name: { type: String, required: true },
  country: { type: String, required: true },
  image: { type: String, required: false },
});

export default mongoose.models.Manufacturer || mongoose.model<IManufacturer>('Manufacturer', ManufacturerSchema);
