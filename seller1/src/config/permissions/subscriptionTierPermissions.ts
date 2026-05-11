export const SUBSCRIPTION_TIER_PERMISSIONS = {
  free: {
    allowedModules: ['dashboard', 'products', 'services', 'orders', 'bookings', 'account', 'settings'],
    maxProducts: 10,
    maxServices: 5,
    features: []
  },
  basic: {
    allowedModules: ['dashboard', 'products', 'services', 'orders', 'bookings', 'account', 'settings', 'financial', 'reviews', 'communication'],
    maxProducts: 50,
    maxServices: 20,
    features: ['basic_analytics']
  },
  premium: {
    allowedModules: ['*'], // Access to almost everything
    maxProducts: 500,
    maxServices: 100,
    features: ['advanced_analytics', 'promotions', 'bulk_upload']
  },
  enterprise: {
    allowedModules: ['*'],
    maxProducts: 10000,
    maxServices: 1000,
    features: ['advanced_analytics', 'promotions', 'bulk_upload', 'api_access', 'staff_management', 'warehouse_management']
  }
};