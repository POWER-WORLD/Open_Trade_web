import mongoose from 'mongoose';

const skuManagementSchema = new mongoose.Schema(
  {
    shopId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    productId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    skuCode: {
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
    hsnCode: {
      type: String,
      default: '',
      trim: true
    },
    gtin: {
      type: String,
      default: '',
      trim: true
    },
    internalReference: {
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
    updatedBy: {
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

skuManagementSchema.index({ shopId: 1, productId: 1 }, { unique: true });
skuManagementSchema.index({ shopId: 1, skuCode: 1 }, { unique: true });

export const SkuManagement = mongoose.models.SkuManagement || mongoose.model('SkuManagement', skuManagementSchema);
