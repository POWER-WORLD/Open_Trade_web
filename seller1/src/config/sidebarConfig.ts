import { CORE_MODULES } from './modules/coreModules';
import { GOODS_MODULES } from './modules/goodsModules';
import { SERVICE_MODULES } from './modules/serviceModules';
import { DELIVERY_FLEET_MODULES, DELIVERY_FLEET_MODULE } from './modules/deliveryFleetModule';
import { SERVICE_WORKFORCE_MODULES, SERVICE_WORKFORCE_MODULE } from './modules/serviceWorkforceModule';

export { DELIVERY_FLEET_MODULE, SERVICE_WORKFORCE_MODULE, DELIVERY_FLEET_MODULES, SERVICE_WORKFORCE_MODULES };

export const SPACE_TYPES = {
  GOODS: 'goods',
  SERVICES: 'services',
  HYBRID: 'hybrid_seller'
};

const SPACE_TYPE_ALIASES = {
  goods: SPACE_TYPES.GOODS,
  good: SPACE_TYPES.GOODS,
  goods_seller: SPACE_TYPES.GOODS,
  product: SPACE_TYPES.GOODS,
  products: SPACE_TYPES.GOODS,
  services: SPACE_TYPES.SERVICES,
  service: SPACE_TYPES.SERVICES,
  service_seller: SPACE_TYPES.SERVICES,
  service_provider: SPACE_TYPES.SERVICES,
  hybrid: SPACE_TYPES.HYBRID,
  hybrid_seller: SPACE_TYPES.HYBRID
};

export const normalizeSpaceType = (spaceType) => {
  if (!spaceType) return SPACE_TYPES.GOODS;
  const normalized = String(spaceType).trim().toLowerCase();
  return SPACE_TYPE_ALIASES[normalized] || normalized;
};

// Define sidebar sections in display order
// For Goods Sellers: Shows "Delivery Fleet" section only
export const GOODS_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
  'Delivery Fleet',
  'Marketing',
  'Performance',
  'Financial',
  'Communication',
  'Reputation',
  'Account'
];

// For Service Providers: Shows "Service Workforce" section only
export const SERVICE_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
  'Service Workforce',
  'Marketing',
  'Performance',
  'Financial',
  'Communication',
  'Reputation',
  'Account'
];

// For Hybrid Sellers: Shows BOTH "Delivery Fleet" and "Service Workforce" sections
export const HYBRID_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
  'Delivery Fleet',
  'Service Workforce',
  'Marketing',
  'Performance',
  'Financial',
  'Communication',
  'Reputation',
  'Account'
];

export const MODULE_REGISTRY = {
  CORE: CORE_MODULES,
  GOODS: GOODS_MODULES,
  SERVICES: SERVICE_MODULES,
  DELIVERY_FLEET: DELIVERY_FLEET_MODULES,
  SERVICE_WORKFORCE: SERVICE_WORKFORCE_MODULES
};

export const getModulesBySpaceType = (spaceType) => {
  const normalizedSpaceType = normalizeSpaceType(spaceType);

  if (normalizedSpaceType === SPACE_TYPES.GOODS) {
    // Goods sellers: core + goods-specific + delivery fleet modules
    return [...CORE_MODULES, ...GOODS_MODULES, ...DELIVERY_FLEET_MODULES];
  }

  if (normalizedSpaceType === SPACE_TYPES.SERVICES) {
    // Service sellers: core + service-specific + service workforce modules
    return [...CORE_MODULES, ...SERVICE_MODULES, ...SERVICE_WORKFORCE_MODULES];
  }

  if (normalizedSpaceType === SPACE_TYPES.HYBRID) {
    // Hybrid sellers: core + both goods and services + both fleet & workforce sections
    return [...CORE_MODULES, ...GOODS_MODULES, ...SERVICE_MODULES, ...DELIVERY_FLEET_MODULES, ...SERVICE_WORKFORCE_MODULES];
  }

  return [...CORE_MODULES];
};

export const getSectionOrderBySpaceType = (spaceType) => {
  const normalizedSpaceType = normalizeSpaceType(spaceType);

  if (normalizedSpaceType === SPACE_TYPES.GOODS) return GOODS_SIDEBAR_SECTIONS;
  if (normalizedSpaceType === SPACE_TYPES.SERVICES) return SERVICE_SIDEBAR_SECTIONS;
  return HYBRID_SIDEBAR_SECTIONS;
};