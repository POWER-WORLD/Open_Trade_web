import mongoose, { Schema, InferSchemaType } from 'mongoose';

const wishlistProductSchema = new Schema(
  {
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    product_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    shop_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'wishlist_products'
  }
);

wishlistProductSchema.index({ buyer_id: 1, product_id: 1 }, { unique: true });

const wishlistServiceSchema = new Schema(
  {
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    service_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    provider_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'wishlist_services'
  }
);

wishlistServiceSchema.index({ buyer_id: 1, service_id: 1 }, { unique: true });

export type WishlistProduct = InferSchemaType<typeof wishlistProductSchema>;
export type WishlistService = InferSchemaType<typeof wishlistServiceSchema>;

export const WishlistProductModel =
  (mongoose.models.WishlistProduct as mongoose.Model<WishlistProduct>) ||
  mongoose.model<WishlistProduct>('WishlistProduct', wishlistProductSchema);

export const WishlistServiceModel =
  (mongoose.models.WishlistService as mongoose.Model<WishlistService>) ||
  mongoose.model<WishlistService>('WishlistService', wishlistServiceSchema);
