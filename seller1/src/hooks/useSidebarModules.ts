'use client';

import { useMemo } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  getModulesBySpaceType,
  getSectionOrderBySpaceType,
  normalizeSpaceType,
} from '@/config/sidebarConfig';

export interface SidebarSubmenu {
  label: string;
  route: string;
  isHeader?: boolean;
  feature?: string;
}

export interface SidebarModule {
  id: string;
  label: string;
  route: string;
  icon: LucideIcon;
  section: string;
  permissions?: string[];
  description?: string;
  submenus?: SidebarSubmenu[];
}

export interface SidebarSectionGroup {
  title: string;
  modules: SidebarModule[];
}

type SellerProfileLike = Record<string, unknown> | null | undefined;

export const useSidebarModules = (sellerProfile: SellerProfileLike): SidebarSectionGroup[] => {
  const modules = useMemo(() => {
    if (!sellerProfile) return [];

    const shop =
      sellerProfile.shop && typeof sellerProfile.shop === 'object'
        ? (sellerProfile.shop as Record<string, unknown>)
        : undefined;

    const spaceType =
      sellerProfile.space_type ||
      sellerProfile.spaceType ||
      sellerProfile.shop_type ||
      sellerProfile.shopType ||
      sellerProfile.seller_type ||
      sellerProfile.sellerType ||
      shop?.space_type ||
      shop?.spaceType ||
      shop?.shop_type ||
      shop?.shopType;

    const sellerSpaceType = normalizeSpaceType(spaceType);

    // 1. Gather relevant modules based on space type (core + type-specific)
    const availableModules = getModulesBySpaceType(sellerSpaceType) as SidebarModule[];
    const sectionOrder = getSectionOrderBySpaceType(sellerSpaceType);

    // 2. Deduplicate modules by ID, merging submenus for same-ID modules deduplicating by route
    const moduleMap = new Map<string, SidebarModule>();
    availableModules.forEach((module) => {
      if (moduleMap.has(module.id)) {
        const existing = moduleMap.get(module.id)!;
        if (module.submenus && module.submenus.length > 0) {
          const currentSubmenus = existing.submenus || [];
          const existingRoutes = new Set(currentSubmenus.map((s) => s.route));
          const newSubmenus = module.submenus.filter((s) => !existingRoutes.has(s.route));
          existing.submenus = [...currentSubmenus, ...newSubmenus];
        }
      } else {
        moduleMap.set(module.id, { ...module, submenus: [...(module.submenus || [])] });
      }
    });

    const uniqueModules = Array.from(moduleMap.values());

    // 3. Organize into sections based on seller type
    return sectionOrder
      .map((sectionName) => {
        const sectionModules = uniqueModules.filter((m) => m.section === sectionName);
        if (sectionModules.length === 0) return null;

        return {
          title: sectionName,
          modules: sectionModules,
        };
      })
      .filter((section): section is SidebarSectionGroup => section !== null);
  }, [sellerProfile]);

  return modules;
};
