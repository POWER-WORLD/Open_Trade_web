import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    product_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shopId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    images: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true
    },
    // Optional: set to the seller's userId for buyer-side attribution
    sellerUserId: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    // sellerId mirrors the shop's sellerId for denormalized buyer queries
    sellerId: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    // URL-safe slug for product deep-link pages on buyer2
    slug: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    // Visibility: 'public' items appear in buyer2 catalog; 'private' are hidden
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    attributes: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'products',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

productSchema.virtual('productId')
  .get(function () {
    return this.product_id;
  })
  .set(function (val) {
    this.product_id = val;
  });

productSchema.index({ shopId: 1, createdAt: -1 });
productSchema.index({ shopId: 1, status: 1, createdAt: -1 });

export const Product = mongoose.model('Product', productSchema);
