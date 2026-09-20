import mongoose from 'mongoose';

const priceInventoryManagementSchema = new mongoose.Schema(
  {
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      alias: 'shopId'
    },
    product_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      alias: 'productId'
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
      inventory_available_quantity: {
        type: Number,
        default: 0,
        min: 0,
        alias: 'availableStock'
      },
      inventory_reserved_quantity: {
        type: Number,
        default: 0,
        min: 0,
        alias: 'reservedStock'
      },
      incomingStock: {
        type: Number,
        default: 0,
        min: 0
      },
      inventory_reorder_level: {
        type: Number,
        default: 0,
        min: 0,
        alias: 'reorderLevel'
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

priceInventoryManagementSchema.index({ shop_id: 1, product_id: 1 }, { unique: true });

export const PriceInventoryManagement =
  mongoose.models.PriceInventoryManagement ||
  mongoose.model('PriceInventoryManagement', priceInventoryManagementSchema);
