import mongoose, { Schema, InferSchemaType } from 'mongoose';

const adminAccountSchema = new Schema(
  {
    admin_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 180
    },
    passwordHash: {
      type: String,
      required: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    role: {
      type: String,
      enum: ['super_admin', 'admin', 'moderator', 'support'],
      default: 'admin',
      index: true
    },
    permissions: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'admin_accounts'
  }
);

export type AdminAccount = InferSchemaType<typeof adminAccountSchema>;
export type AdminAccountDocument = mongoose.HydratedDocument<AdminAccount>;

export const AdminAccountModel =
  (mongoose.models.AdminAccount as mongoose.Model<AdminAccount>) ||
  mongoose.model<AdminAccount>('AdminAccount', adminAccountSchema);
