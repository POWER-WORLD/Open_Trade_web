// Barrel exports for all admin MongoDB models (opentrade_admin_db)

export { FeatureFlagModel } from './featureFlag.model';
export type { FeatureFlag, FeatureFlagDocument } from './featureFlag.model';

export { AdminAccountModel } from './adminAccount.model';
export type { AdminAccount, AdminAccountDocument } from './adminAccount.model';

export { AdminActivityLogModel } from './adminActivityLog.model';
export type { AdminActivityLog, AdminActivityLogDocument } from './adminActivityLog.model';

export { AdminNotificationModel } from './adminNotification.model';
export type { AdminNotification, AdminNotificationDocument } from './adminNotification.model';

export { SystemLogModel } from './systemLog.model';
export type { SystemLog, SystemLogDocument } from './systemLog.model';

export {
  AuditLogModel,
  AuditLoginLogModel,
  AuditPasswordChangeModel,
  AuditStatusChangeModel,
  AuditRoleChangeModel
} from './auditLog.model';
export type {
  AuditLog,
  AuditLoginLog,
  AuditPasswordChange,
  AuditStatusChange,
  AuditRoleChange
} from './auditLog.model';

export { SecurityLogModel } from './securityLog.model';
export type { SecurityLog, SecurityLogDocument } from './securityLog.model';
