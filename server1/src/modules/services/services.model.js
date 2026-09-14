import mongoose from 'mongoose';

const servicesSchema = new mongoose.Schema(
  {
    service_id: {
      type: String,
      required: true,
      trim: true
    },
    shopId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    serviceName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    subcategory: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    location: {
      type: mongoose.Schema.Types.Mixed,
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
    // URL-safe slug for service deep-link pages on buyer2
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
    collection: 'services',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

servicesSchema.virtual('serviceId')
  .get(function () {
    return this.service_id;
  })
  .set(function (val) {
    this.service_id = val;
  });

servicesSchema.index({ shopId: 1, createdAt: -1 });
servicesSchema.index({ shopId: 1, category: 1, subcategory: 1 });
servicesSchema.index({ service_id: 1 }, { unique: true, sparse: true });

export const Service = mongoose.model('Service', servicesSchema);
