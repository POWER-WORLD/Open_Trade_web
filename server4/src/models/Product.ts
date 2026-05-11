import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  product_id: string;
  shopId: string;
  productName: string;
  description: string;
  images: string[];
  status: string;
  attributes: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema: Schema = new Schema(
  {
    product_id: { type: String, required: true, unique: true },
    shopId: { type: String, required: true },
    productName: { type: String, required: true },
    description: { type: String, default: '' },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    attributes: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'Product' }
);

export default mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
