export const FEATURE_TOGGLES = {
  bulk_upload: {
    label: 'Bulk Upload',
    minTier: 'premium',
    module: 'products'
  },
  advanced_analytics: {
    label: 'Advanced Analytics',
    minTier: 'premium',
    module: 'analytics'
  },
  api_access: {
    label: 'API Access',
    minTier: 'enterprise',
    module: 'settings'
  },
  custom_branding: {
    label: 'Custom Branding',
    minTier: 'premium',
    module: 'settings'
  },
  staff_management: {
    label: 'Staff Management',
    minTier: 'enterprise',
    module: 'account'
  },
  warehouse_management: {
    label: 'Warehouse Management',
    minTier: 'enterprise',
    module: 'inventory'
  }
};