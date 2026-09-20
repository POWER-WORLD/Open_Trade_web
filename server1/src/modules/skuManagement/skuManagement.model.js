import mongoose from 'mongoose';

const skuManagementSchema = new mongoose.Schema(
  {
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    product_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    sku_code: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    barcode: {
      type: String,
      default: '',
      trim: true
    },
    hsn_code: {
      type: String,
      default: '',
      trim: true
    },
    gtin: {
      type: String,
      default: '',
      trim: true
    },
    internal_reference: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true
    },
    updated_by: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'sku_management'
  }
);

skuManagementSchema.index({ shop_id: 1, product_id: 1 }, { unique: true });
skuManagementSchema.index({ shop_id: 1, sku_code: 1 }, { unique: true });

export const SkuManagement = mongoose.models.SkuManagement || mongoose.model('SkuManagement', skuManagementSchema);
