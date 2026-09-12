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
