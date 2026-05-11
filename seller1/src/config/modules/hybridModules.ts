// Hybrid sellers get access to both goods and services modules.
// This file helps define any specific overrides or unique combinations if needed.

import { GOODS_MODULES } from './goodsModules';
import { SERVICE_MODULES } from './serviceModules';

export const HYBRID_MODULES = [
  ...GOODS_MODULES,
  ...SERVICE_MODULES
];