import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    image_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    product_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    url: {
      type: String,
      required: true
    },
    altText: {
      type: String,
      default: ''
    },
    sortOrder: {
      type: Number,
      default: 0
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'product_images'
  }
);

productImageSchema.index({ product_id: 1, sortOrder: 1 });

export const ProductImage =
  mongoose.models.ProductImage ||
  mongoose.model('ProductImage', productImageSchema);
