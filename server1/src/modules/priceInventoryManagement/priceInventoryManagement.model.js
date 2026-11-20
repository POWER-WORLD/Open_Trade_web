import mongoose from 'mongoose';

const priceInventoryManagementSchema = new mongoose.Schema(
  {
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    shopId: {
      type: String,
      default: null,
      trim: true
    },
    product_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    productId: {
      type: String,
      default: null,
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
      inventory_available_quantity: {
        type: Number,
        default: 0,
        min: 0
      },
      inventory_reserved_quantity: {
        type: Number,
        default: 0,
        min: 0
      },
      incomingStock: {
        type: Number,
        default: 0,
        min: 0
      },
      inventory_reorder_level: {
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
    updated_by: {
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

priceInventoryManagementSchema.pre('validate', function (next) {
  if (!this.shopId && this.shop_id) this.shopId = this.shop_id;
  if (!this.productId && this.product_id) this.productId = this.product_id;
  if (!this.shop_id && this.shopId) this.shop_id = this.shopId;
  if (!this.product_id && this.productId) this.product_id = this.productId;
  next();
});

priceInventoryManagementSchema.index({ shop_id: 1, product_id: 1 }, { unique: true });

export const PriceInventoryManagement =
  mongoose.models.PriceInventoryManagement ||
  mongoose.model('PriceInventoryManagement', priceInventoryManagementSchema);
