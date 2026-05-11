import { CORE_MODULES } from './modules/coreModules';
import { GOODS_MODULES } from './modules/goodsModules';
import { SERVICE_MODULES } from './modules/serviceModules';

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
// For Goods Sellers
export const GOODS_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
  'Marketing',
  'Performance',
  'Financial',
  'Communication',
  'Reputation',
  'Account'
];

// For Service Providers
export const SERVICE_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
  'Marketing',
  'Performance',
  'Financial',
  'Communication',
  'Reputation',
  'Account'
];

// For Hybrid Sellers (organized differently)
export const HYBRID_SIDEBAR_SECTIONS = [
  'Dashboard',
  'Sales Management',
  'Catalog',
  'Operations',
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
  SERVICES: SERVICE_MODULES
};

export const getModulesBySpaceType = (spaceType) => {
  const normalizedSpaceType = normalizeSpaceType(spaceType);

  if (normalizedSpaceType === SPACE_TYPES.GOODS) {
    return [...CORE_MODULES, ...GOODS_MODULES];
  }

  if (normalizedSpaceType === SPACE_TYPES.SERVICES) {
    return [...CORE_MODULES, ...SERVICE_MODULES];
  }

  if (normalizedSpaceType === SPACE_TYPES.HYBRID) {
    return [...CORE_MODULES, ...GOODS_MODULES, ...SERVICE_MODULES];
  }

  return [...CORE_MODULES];
};

export const getSectionOrderBySpaceType = (spaceType) => {
  const normalizedSpaceType = normalizeSpaceType(spaceType);

  if (normalizedSpaceType === SPACE_TYPES.GOODS) return GOODS_SIDEBAR_SECTIONS;
  if (normalizedSpaceType === SPACE_TYPES.SERVICES) return SERVICE_SIDEBAR_SECTIONS;
  return HYBRID_SIDEBAR_SECTIONS;
};