export const ACCOUNT_STATUS_PERMISSIONS = {
  pending: {
    allowedModules: ['dashboard', 'account', 'settings'],
    restrictedActions: ['create_product', 'create_service', 'accept_orders']
  },
  approved: {
    allowedModules: ['*'], // All modules allowed based on subscription
    restrictedActions: []
  },
  rejected: {
    allowedModules: ['account', 'settings'], // Only access to see rejection reason or contact support
    restrictedActions: ['*']
  },
  suspended: {
    allowedModules: ['dashboard', 'account', 'settings', 'financial'], // Can see dashboard and payments/disputes
    restrictedActions: ['create_product', 'create_service', 'accept_orders', 'edit_catalog']
  }
};