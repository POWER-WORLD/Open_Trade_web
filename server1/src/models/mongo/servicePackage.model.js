import mongoose from 'mongoose';

const servicePackageSchema = new mongoose.Schema(
  {
    package_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    service_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    packageName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true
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
    collection: 'service_packages'
  }
);

servicePackageSchema.index({ service_id: 1, status: 1 });

export const ServicePackage =
  mongoose.models.ServicePackage ||
  mongoose.model('ServicePackage', servicePackageSchema);
