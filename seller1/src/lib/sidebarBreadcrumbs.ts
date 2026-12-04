import type { BreadcrumbItem } from '@/components/common/PageHeader';
import { getModulesBySpaceType, getSectionOrderBySpaceType } from '@/config/sidebarConfig';
import type { SidebarModule, SidebarSectionGroup } from '@/hooks/useSidebarModules';

const normalizeRoute = (route: string): string => {
  const trimmed = String(route || '').trim();
  if (!trimmed) return '';
  if (trimmed === '/') return '/';
  return trimmed.replace(/\/+$/, '');
};

const buildFallbackHybridSections = (): SidebarSectionGroup[] => {
  const modules = getModulesBySpaceType('hybrid_seller') as SidebarModule[];
  const sectionOrder = getSectionOrderBySpaceType('hybrid_seller');
  const moduleMap = new Map<string, SidebarModule>();

  modules.forEach((mod) => {
    if (moduleMap.has(mod.id)) {
      const existing = moduleMap.get(mod.id)!;
      const existingSubmenus = existing.submenus || [];
      const existingRoutes = new Set(existingSubmenus.map((s) => s.route));
      const newSubmenus = (mod.submenus || []).filter((s) => !existingRoutes.has(s.route));
      existing.submenus = [...existingSubmenus, ...newSubmenus];
    } else {
      moduleMap.set(mod.id, { ...mod, submenus: [...(mod.submenus || [])] });
    }
  });

  const uniqueModules = Array.from(moduleMap.values());
  return sectionOrder
    .map((sectionName) => {
      const sectionModules = uniqueModules.filter((m) => m.section === sectionName);
      if (sectionModules.length === 0) return null;
      return { title: sectionName, modules: sectionModules };
    })
    .filter((section): section is SidebarSectionGroup => section !== null);
};

const findMatchInSections = (
  normalizedPath: string,
  sections: SidebarSectionGroup[]
): BreadcrumbItem[] => {
  const targetPath = normalizedPath === '/seller' ? '/seller/dashboard' : normalizedPath;

  for (const section of sections) {
    for (const mod of section.modules) {
      const moduleRoute = normalizeRoute(mod.route);
      const submenus = mod.submenus || [];
      const matchedSubmenu = submenus.find((sub) => normalizeRoute(sub.route) === targetPath);

      const isSectionSameAsModule =
        mod.label.trim().toLowerCase() === section.title.trim().toLowerCase();

      if (matchedSubmenu) {
        const submenuRoute = normalizeRoute(matchedSubmenu.route);
        const resolvedModuleHref =
          moduleRoute === '/seller/settings' ? '/seller/settings/Profileinfo' : moduleRoute;
        const parentHref =
          resolvedModuleHref && resolvedModuleHref !== submenuRoute
            ? resolvedModuleHref
            : undefined;

        if (isSectionSameAsModule) {
          return [
            { label: mod.label, href: parentHref },
            { label: matchedSubmenu.label },
          ];
        }

        return [
          { label: section.title },
          { label: mod.label, href: parentHref },
          { label: matchedSubmenu.label },
        ];
      }

      if (moduleRoute === targetPath) {
        if (isSectionSameAsModule) {
          return [{ label: mod.label }];
        }
        return [{ label: section.title }, { label: mod.label }];
      }
    }
  }

  return [];
};

/**
 * Resolves exact hierarchical breadcrumbs (`Section > Module > Submenu`)
 * from the active sidebar configuration for a given pathname.
 */
export const resolveSidebarBreadcrumbs = (
  pathname: string,
  activeSections: SidebarSectionGroup[]
): BreadcrumbItem[] => {
  const normalizedPath = normalizeRoute(pathname);
  if (!normalizedPath) return [];

  const activeMatch = findMatchInSections(normalizedPath, activeSections);
  if (activeMatch.length > 0) {
    return activeMatch;
  }

  const hybridSections = buildFallbackHybridSections();
  return findMatchInSections(normalizedPath, hybridSections);
};
