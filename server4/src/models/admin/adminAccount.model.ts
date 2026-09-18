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
    },
    // Canonical fields (SSOT)
    admin_email: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    admin_password_hash: {
      type: String,
      default: null
    },
    admin_full_name: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    admin_role: {
      type: String,
      enum: ['super_admin', 'admin', 'moderator', 'support'],
      default: 'admin',
      index: true
    },
    admin_permissions: {
      type: [String],
      default: []
    },
    admin_status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      index: true
    },
    admin_last_login_at: {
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

adminAccountSchema.pre('save', function () {
  const doc = this as any;
  if (doc.email && !doc.admin_email) doc.admin_email = doc.email;
  if (doc.admin_email && !doc.email) doc.email = doc.admin_email;
  if (doc.passwordHash && !doc.admin_password_hash) doc.admin_password_hash = doc.passwordHash;
  if (doc.admin_password_hash && !doc.passwordHash) doc.passwordHash = doc.admin_password_hash;
  if (doc.fullName && !doc.admin_full_name) doc.admin_full_name = doc.fullName;
  if (doc.admin_full_name && !doc.fullName) doc.fullName = doc.admin_full_name;
  if (doc.role && !doc.admin_role) doc.admin_role = doc.role;
  if (doc.admin_role && !doc.role) doc.role = doc.admin_role;
  if (doc.permissions && !doc.admin_permissions) doc.admin_permissions = doc.permissions;
  if (doc.admin_permissions && !doc.permissions) doc.permissions = doc.admin_permissions;
  if (doc.status && !doc.admin_status) doc.admin_status = doc.status;
  if (doc.admin_status && !doc.status) doc.status = doc.admin_status;
  if (doc.lastLoginAt && !doc.admin_last_login_at) doc.admin_last_login_at = doc.lastLoginAt;
  if (doc.admin_last_login_at && !doc.lastLoginAt) doc.lastLoginAt = doc.admin_last_login_at;
});

export type AdminAccount = InferSchemaType<typeof adminAccountSchema>;
export type AdminAccountDocument = mongoose.HydratedDocument<AdminAccount>;

export const AdminAccountModel =
  (mongoose.models.AdminAccount as mongoose.Model<AdminAccount>) ||
  mongoose.model<AdminAccount>('AdminAccount', adminAccountSchema);
