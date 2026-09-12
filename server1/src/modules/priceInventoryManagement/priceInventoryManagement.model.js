import mongoose from 'mongoose';

const priceInventoryManagementSchema = new mongoose.Schema(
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
    pricing: {
      currency: {
        type: String,
        default: 'INR'
      },
      listPrice: {
        type: Number,
        default: 0,
        min: 0
      },
      salePrice: {
        type: Number,
        default: 0,
        min: 0
      },
      costPrice: {
        type: Number,
        default: 0,
        min: 0
      },
      taxRate: {
        type: Number,
        default: 0,
        min: 0
      },
      discountType: {
        type: String,
        enum: ['none', 'percentage', 'flat'],
        default: 'none'
      },
      discountValue: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    inventory: {
      availableStock: {
        type: Number,
        default: 0,
        min: 0
      },
      reservedStock: {
        type: Number,
        default: 0,
        min: 0
      },
      incomingStock: {
        type: Number,
        default: 0,
        min: 0
      },
      reorderLevel: {
        type: Number,
        default: 0,
        min: 0
      },
      safetyStock: {
        type: Number,
        default: 0,
        min: 0
      },
      allowBackorder: {
        type: Boolean,
        default: false
      },
      minOrderQty: {
        type: Number,
        default: 1,
        min: 1
      },
      maxOrderQty: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'out_of_stock', 'preorder'],
      default: 'inactive',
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
    collection: 'price_inventory_management',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

priceInventoryManagementSchema.virtual('product_id')
  .get(function () {
    return this.productId;
  })
  .set(function (val) {
    this.productId = val;
  });

priceInventoryManagementSchema.index({ shopId: 1, productId: 1 }, { unique: true });

export const PriceInventoryManagement =
  mongoose.models.PriceInventoryManagement ||
  mongoose.model('PriceInventoryManagement', priceInventoryManagementSchema);
