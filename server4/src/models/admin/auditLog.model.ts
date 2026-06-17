import mongoose, { Schema, InferSchemaType } from 'mongoose';

// ── audit_logs (general) ──

const auditLogSchema = new Schema(
  {
    log_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    actor_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    entityType: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    },
    entityId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 220
    },
    changes: {
      type: Schema.Types.Mixed,
      default: {}
    },
    ipAddress: {
      type: String,
      default: null,
      maxlength: 80
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 500
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_logs'
  }
);

auditLogSchema.index({ actor_id: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

// ── audit_login_logs ──

const auditLoginLogSchema = new Schema(
  {
    actor_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    ip_address: {
      type: String,
      default: null,
      maxlength: 80
    },
    user_agent: {
      type: String,
      default: null,
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['success', 'failure'],
      required: true,
      index: true
    },
    attempted_at: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_login_logs'
  }
);

auditLoginLogSchema.index({ actor_id: 1, attempted_at: -1 });

// ── audit_password_changes ──

const auditPasswordChangeSchema = new Schema(
  {
    user_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    changed_at: {
      type: Date,
      default: Date.now
    },
    ip_address: {
      type: String,
      default: null,
      maxlength: 80
    },
    changed_by: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_password_changes'
  }
);

auditPasswordChangeSchema.index({ user_id: 1, changed_at: -1 });

// ── audit_status_changes ──

const auditStatusChangeSchema = new Schema(
  {
    entity_type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    entity_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 220
    },
    old_status: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    new_status: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    changed_at: {
      type: Date,
      default: Date.now
    },
    changed_by: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_status_changes'
  }
);

auditStatusChangeSchema.index({ entity_type: 1, entity_id: 1, changed_at: -1 });

// ── audit_role_changes ──

const auditRoleChangeSchema = new Schema(
  {
    user_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    assigned_role: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80
    },
    revoked_role: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80
    },
    changed_at: {
      type: Date,
      default: Date.now
    },
    changed_by: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'audit_role_changes'
  }
);

auditRoleChangeSchema.index({ user_id: 1, changed_at: -1 });

// ── Exports ──

export type AuditLog = InferSchemaType<typeof auditLogSchema>;
export type AuditLoginLog = InferSchemaType<typeof auditLoginLogSchema>;
export type AuditPasswordChange = InferSchemaType<typeof auditPasswordChangeSchema>;
export type AuditStatusChange = InferSchemaType<typeof auditStatusChangeSchema>;
export type AuditRoleChange = InferSchemaType<typeof auditRoleChangeSchema>;

export const AuditLogModel =
  (mongoose.models.AuditLog as mongoose.Model<AuditLog>) ||
  mongoose.model<AuditLog>('AuditLog', auditLogSchema);

export const AuditLoginLogModel =
  (mongoose.models.AuditLoginLog as mongoose.Model<AuditLoginLog>) ||
  mongoose.model<AuditLoginLog>('AuditLoginLog', auditLoginLogSchema);

export const AuditPasswordChangeModel =
  (mongoose.models.AuditPasswordChange as mongoose.Model<AuditPasswordChange>) ||
  mongoose.model<AuditPasswordChange>('AuditPasswordChange', auditPasswordChangeSchema);

export const AuditStatusChangeModel =
  (mongoose.models.AuditStatusChange as mongoose.Model<AuditStatusChange>) ||
  mongoose.model<AuditStatusChange>('AuditStatusChange', auditStatusChangeSchema);

export const AuditRoleChangeModel =
  (mongoose.models.AuditRoleChange as mongoose.Model<AuditRoleChange>) ||
  mongoose.model<AuditRoleChange>('AuditRoleChange', auditRoleChangeSchema);
