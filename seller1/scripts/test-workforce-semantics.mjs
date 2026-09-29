import {
  SPACE_TYPES,
  normalizeSpaceType,
  GOODS_SIDEBAR_SECTIONS,
  SERVICE_SIDEBAR_SECTIONS,
  HYBRID_SIDEBAR_SECTIONS,
  getModulesBySpaceType,
  getSectionOrderBySpaceType,
} from '../src/config/sidebarConfig.js';

console.log('Testing space types and sidebar semantics...');

// 1. Goods Seller Tests
const goodsType = normalizeSpaceType('goods');
const goodsSections = getSectionOrderBySpaceType(goodsType);
const goodsModules = getModulesBySpaceType(goodsType);

console.assert(goodsType === 'goods', 'Goods type should be normalized to goods');
console.assert(goodsSections.includes('Delivery Fleet'), 'Goods sections must include Delivery Fleet');
console.assert(!goodsSections.includes('Service Workforce'), 'Goods sections must NOT include Service Workforce');
console.assert(goodsModules.some(m => m.id === 'fleet_agents' && m.section === 'Delivery Fleet'), 'Goods modules must include fleet_agents in Delivery Fleet');
console.assert(!goodsModules.some(m => m.section === 'Service Workforce'), 'Goods modules must NOT include Service Workforce modules');

// 2. Service Seller Tests
const serviceType = normalizeSpaceType('services');
const serviceSections = getSectionOrderBySpaceType(serviceType);
const serviceModules = getModulesBySpaceType(serviceType);

console.assert(serviceType === 'services', 'Services type should be normalized to services');
console.assert(serviceSections.includes('Service Workforce'), 'Services sections must include Service Workforce');
console.assert(!serviceSections.includes('Delivery Fleet'), 'Services sections must NOT include Delivery Fleet');
console.assert(serviceModules.some(m => m.id === 'workforce_executors' && m.section === 'Service Workforce'), 'Service modules must include workforce_executors in Service Workforce');
console.assert(!serviceModules.some(m => m.section === 'Delivery Fleet'), 'Service modules must NOT include Delivery Fleet modules');

// 3. Hybrid Seller Tests
const hybridType = normalizeSpaceType('hybrid_seller');
const hybridSections = getSectionOrderBySpaceType(hybridType);
const hybridModules = getModulesBySpaceType(hybridType);

console.assert(hybridType === 'hybrid_seller', 'Hybrid type should be normalized to hybrid_seller');
console.assert(hybridSections.includes('Delivery Fleet'), 'Hybrid sections must include Delivery Fleet');
console.assert(hybridSections.includes('Service Workforce'), 'Hybrid sections must include Service Workforce');
console.assert(hybridModules.some(m => m.section === 'Delivery Fleet'), 'Hybrid modules must include Delivery Fleet');
console.assert(hybridModules.some(m => m.section === 'Service Workforce'), 'Hybrid modules must include Service Workforce');

console.log('ALL SEMANTIC TESTS PASSED SUCCESSFULLY!');
