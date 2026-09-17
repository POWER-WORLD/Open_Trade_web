import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    // Canonical fields (SSOT)
    product_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    product_name: {
      type: String,
      required: true,
      trim: true
    },
    product_slug: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    product_description: {
      type: String,
      default: ''
    },
    product_price: {
      type: Number,
      default: 0,
      min: 0
    },
    product_discount_price: {
      type: Number,
      default: 0,
      min: 0
    },
    product_category_id: {
      type: String,
      default: 'general',
      trim: true,
      index: true
    },
    product_subcategory_id: {
      type: String,
      default: 'general',
      trim: true,
      index: true
    },
    product_brand_id: {
      type: String,
      default: '',
      trim: true
    },
    product_status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true
    },
    product_visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    product_stock_quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    product_images: {
      type: [String],
      default: []
    },

    // Legacy schema compatibility fields
    shopId: { type: String, trim: true },
    sellerId: { type: String, trim: true },
    sellerUserId: { type: String, default: null, trim: true },
    productName: { type: String, trim: true },
    description: { type: String, default: '' },
    slug: { type: String, default: null, trim: true },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'products',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

productSchema.pre('save', function (next) {
  if (!this.product_status) {
    this.product_status = 'active';
  }
  if (!this.product_visibility) {
    this.product_visibility = 'public';
  }
  next();
});

productSchema.index({ shop_id: 1, createdAt: -1 });
productSchema.index({ shop_id: 1, product_status: 1, createdAt: -1 });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
