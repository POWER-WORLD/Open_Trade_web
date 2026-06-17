import mongoose from 'mongoose';

const productVariantSchema = new mongoose.Schema(
  {
    variant_id: {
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
    skuCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    barcode: {
      type: String,
      default: '',
      trim: true
    },
    attributes: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    is_deleted: {
      type: Boolean,
      default: false
    },
    deleted_at: {
      type: Date,
      default: null
    },
    deleted_by: {
      type: String,
      default: null
    },
    created_by: {
      type: String,
      default: null
    },
    updated_by: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'product_variants'
  }
);

productVariantSchema.index({ product_id: 1, skuCode: 1 });

export const ProductVariant =
  mongoose.models.ProductVariant ||
  mongoose.model('ProductVariant', productVariantSchema);
