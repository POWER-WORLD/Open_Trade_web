import mongoose, { Schema, Document } from 'mongoose';

export interface ISellerShop extends Document {
  sellerId: string;
  shopId: string;
  spaceName: string;
  spaceType: string;
  categories: string[];
  subcategories: string[];
  shopLogoUrl?: string;
  coverBannerImageUrl?: string;
  shopImages: string[];
  shopDescription?: string;
  establishedYear?: number;
  businessEmail?: string;
  businessPhone?: string;
  customerSupportNumber?: string;
  locationType?: string;
  storeAddress?: Record<string, any>;
  operatingHours?: Record<string, any>;
  holidayMode: boolean;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const SellerShopSchema: Schema = new Schema(
  {
    sellerId: { type: String, required: true, unique: true },
    shopId: { type: String, required: true, unique: true },
    spaceName: { type: String, required: true },
    spaceType: { type: String, required: true },
    categories: { type: [String], default: [] },
    subcategories: { type: [String], default: [] },
    shopLogoUrl: { type: String },
    coverBannerImageUrl: { type: String },
    shopImages: { type: [String], default: [] },
    shopDescription: { type: String },
    establishedYear: { type: Number },
    businessEmail: { type: String },
    businessPhone: { type: String },
    customerSupportNumber: { type: String },
    locationType: { type: String, enum: ['online_only', 'physical_store', 'both'] },
    storeAddress: { type: Schema.Types.Mixed },
    operatingHours: { type: Schema.Types.Mixed },
    holidayMode: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive', 'suspended', 'archived', 'draft'], default: 'active' },
  },
  { timestamps: true, collection: 'SellerShop' }
);

export default mongoose.models.SellerShop || mongoose.model<ISellerShop>('SellerShop', SellerShopSchema);
