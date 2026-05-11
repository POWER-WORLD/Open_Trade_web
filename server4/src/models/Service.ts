import mongoose, { Schema, Document } from 'mongoose';

export interface IService extends Document {
  service_id: string;
  shopId: string;
  serviceName: string;
  description: string;
  category: string;
  subcategory: string;
  price: number;
  location: any;
  images: string[];
  status: string;
  attributes: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema: Schema = new Schema(
  {
    service_id: { type: String, required: true, unique: true },
    shopId: { type: String, required: true },
    serviceName: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, required: true },
    subcategory: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    location: { type: Schema.Types.Mixed, default: '' },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    attributes: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'Service' }
);

export default mongoose.models.Service || mongoose.model<IService>('Service', ServiceSchema);
