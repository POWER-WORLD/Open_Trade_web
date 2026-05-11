import { useMemo } from 'react';
import {
  getModulesBySpaceType,
  getSectionOrderBySpaceType,
  normalizeSpaceType
} from '@/config/sidebarConfig';

export const useSidebarModules = (sellerProfile) => {
  const modules = useMemo(() => {
    if (!sellerProfile) return [];

    const { space_type } = sellerProfile;
    const sellerSpaceType = normalizeSpaceType(space_type);
    
    // 1. Gather relevant modules based on space type (core + type-specific)
    let availableModules = getModulesBySpaceType(sellerSpaceType);
    const sectionOrder = getSectionOrderBySpaceType(sellerSpaceType);

    // 2. Deduplicate modules by ID, merging submenus for same-ID modules
    //    e.g. core 'reviews' (Shop) + goods 'reviews' (Products) → merged submenus
    const moduleMap = new Map();
    availableModules.forEach(module => {
      if (moduleMap.has(module.id)) {
        const existing = moduleMap.get(module.id);
        if (module.submenus && module.submenus.length > 0) {
          existing.submenus = [...(existing.submenus || []), ...module.submenus];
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