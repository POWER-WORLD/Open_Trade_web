import { useMemo } from 'react';
import {
  getModulesBySpaceType,
  getSectionOrderBySpaceType,
  normalizeSpaceType
} from '@/config/sidebarConfig';

export const useSidebarModules = (sellerProfile) => {
  const modules = useMemo(() => {
    if (!sellerProfile) return [];

    const spaceType =
      sellerProfile.space_type ||
      sellerProfile.spaceType ||
      sellerProfile.shop_type ||
      sellerProfile.shopType ||
      sellerProfile.seller_type ||
      sellerProfile.sellerType;
    const sellerSpaceType = normalizeSpaceType(spaceType);
    
    // 1. Gather relevant modules based on space type (core + type-specific)
    let availableModules = getModulesBySpaceType(sellerSpaceType);
    const sectionOrder = getSectionOrderBySpaceType(sellerSpaceType);

    // 2. Deduplicate modules by ID, merging submenus for same-ID modules deduplicating by route
    const moduleMap = new Map();
    availableModules.forEach(module => {
      if (moduleMap.has(module.id)) {
        const existing = moduleMap.get(module.id);
        if (module.submenus && module.submenus.length > 0) {
          const currentSubmenus = existing.submenus || [];
          const existingRoutes = new Set(currentSubmenus.map((s: any) => s.route));
          const newSubmenus = module.submenus.filter((s: any) => !existingRoutes.has(s.route));
          existing.submenus = [...currentSubmenus, ...newSubmenus];
        }
      } else {
        moduleMap.set(module.id, { ...module, submenus: [...(module.submenus || [])] });
      }
    });
    const uniqueModules = Array.from(moduleMap.values());

    // 3. Organize into sections based on seller type
    const organizedSections = sectionOrder.map(sectionName => {
      const sectionModules = uniqueModules.filter(m => m.section === sectionName);
      if (sectionModules.length === 0) return null;

      return {
        title: sectionName,
        modules: sectionModules
      };
    }).filter(Boolean);

    return organizedSections;

  }, [sellerProfile]);

  return modules;
};