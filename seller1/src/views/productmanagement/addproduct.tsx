"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { subcategoriesOptions } from '@/views/sellerloginragistration/Sellertypes';
import { createProductFromDynamicPayload, getProducts, mapDynamicPayloadToProduct, updateProduct } from '@/services/productService';
import {
  NAV_STATE_KEYS,
  clearNavigationState,
  getNavigationState,
  type EditProductNavigationState
} from '@/lib/navigation-state';
import { getProductFormConfig } from '@/config/modules/productsmanagement/subcategoriesFields';
import DynamicCategoriesForm from '@/components/forms/DynamicCategoriesForm';
import { normalizeRequiredCategories, normalizeSubcategories } from '@/lib/taxonomy';

declare global {
  interface Window {
    __submitSellerProduct?: (rawPayload: any) => Promise<any>;
    __productEditMode?: boolean;
    __productEditPayload?: any;
  }
}

const toSnakeCase = (value = ''): string => {
  return value
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase()
    .trim();
};

const normalizeSubcategoriesKey = (value: any): string => {
  if (typeof value !== 'string') return '';
  return toSnakeCase(value.replace(/^seller_subcategories:/i, '').replace(/^subcategories:/i, ''));
};

const SUBCATEGORIES_PAGE_MAP: Record<string, boolean> = {
  fashion: true,
  electronics: true,
  home_decor: true,
  handmade: true,
  beauty: true,
  sports: true,
  books: true,
  multi_category: true,
  specialty_store: true,
  brand_store: true,
  franchise_store: true,
  supermarket: true,
  consumer_goods: true,
  industrial: true,
  custom_manufacturing: true,
  white_label: true,
  private_brand_production: true,
  bulk_distributor: true,
  b2b_supplier: true,
  regional_distributor: true,
  national_distributor: true,
  international_importer: true,
  international_exporter: true,
  global_trader: true,
  own_brand: true,
  rebranded_products: true,
  d2c_brand: true,
  domestic_dropshipper: true,
  international_dropshipper: true,
  multi_supplier: true,
  software: true,
  digital_content: true,
  courses: true,
  templates: true,
  ebooks: true
};

const PRODUCT_PARENT_SUBCATEGORIES_MAP: Record<string, any[]> = {
  individual_retail: (subcategoriesOptions as any).individual_retail || [],
  business_seller: (subcategoriesOptions as any).business_seller || [],
  manufacturer: (subcategoriesOptions as any).manufacturer || [],
  wholesaler: (subcategoriesOptions as any).wholesaler || [],
  import_export: (subcategoriesOptions as any).import_export || [],
  private_label: (subcategoriesOptions as any).private_label || [],
  dropshipper: (subcategoriesOptions as any).dropshipper || [],
  digital_product: (subcategoriesOptions as any).digital_product || []
};

const SUBCATEGORIES_LABEL_MAP = Object.values(subcategoriesOptions as any)
  .flat()
  .reduce((accumulator: Record<string, string>, option: any) => {
    accumulator[option.value] = option.label;
    return accumulator;
  }, {});

const toReadableLabel = (subcategoriesKey: string): string => {
  return subcategoriesKey
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const getSubcategoriesLabel = (value: string): string => SUBCATEGORIES_LABEL_MAP[value] || toReadableLabel(value);

const buildEditPayload = (product: any): Record<string, any> => {
  const attributes = product?.attributes && typeof product.attributes === 'object' ? product.attributes : {};

  return {
    categories: normalizeRequiredCategories(product?.categories),
    subcategories: normalizeSubcategories(product?.subcategories),
    product_name: product?.product_name || '',
    product_description: product?.product_description || '',
    product_status: product?.product_status || 'active',
    product_images: Array.isArray(product?.product_images) ? product.product_images : [],
    ...attributes
  };
};

const CATALOG_BLOCKED_KEYS = new Set([
  'price',
  'sellingPrice',
  'mrp',
  'distributorPrice',
  'quotedUnitPrice',
  'sellingPricePerLicense',
  'bundlePrice',
  'annualPlanPrice',
  'extendedLicensePrice',
  'basePrice',
  'discountedPrice',
  'listPrice',
  'salePrice',
  'costPrice',
  'taxRate',
  'taxClass',
  'discountType',
  'discountValue',
  'stock',
  'stockQuantity',
  'availableStock',
  'reservedStock',
  'incomingStock',
  'reorderLevel',
  'safetyStock',
  'minOrderQty',
  'maxOrderQty',
  'allowBackorder',
  'availableDownloads',
  'sku',
  'barcode',
  'hsnCode',
  'gtin',
  'internalReference'
]);

const sanitizeCatalogPayload = (payload: Record<string, any> = {}): Record<string, any> => {
  const nextPayload: Record<string, any> = {};

  Object.entries(payload).forEach(([key, value]) => {
    if (CATALOG_BLOCKED_KEYS.has(key)) {
      return;
    }

    nextPayload[key] = value;
  });

  if (nextPayload.attributes && typeof nextPayload.attributes === 'object' && !Array.isArray(nextPayload.attributes)) {
    const sanitizedAttributes: Record<string, any> = {};

    Object.entries(nextPayload.attributes).forEach(([key, value]) => {
      if (!CATALOG_BLOCKED_KEYS.has(key)) {
        sanitizedAttributes[key] = value;
      }
    });

    nextPayload.attributes = sanitizedAttributes;
  }

  return nextPayload;
};

const normalizeRawSubcategoriesInput = (rawSubcategories: any): string[] => {
  if (Array.isArray(rawSubcategories)) {
    return rawSubcategories
      .flatMap((item) => {
        if (typeof item === 'string') return item.split(',');
        return [];
      })
      .map((item) => normalizeSubcategoriesKey(item))
      .filter(Boolean);
  }

  if (typeof rawSubcategories === 'string') {
    return rawSubcategories
      .split(',')
      .map((item) => normalizeSubcategoriesKey(item))
      .filter(Boolean);
  }

  return [];
};

const buildLabelAliasMap = (): Record<string, string> => {
  const aliasMap: Record<string, string> = {};

  Object.values(PRODUCT_PARENT_SUBCATEGORIES_MAP)
    .flat()
    .forEach((option: any) => {
      aliasMap[normalizeSubcategoriesKey(option.value)] = option.value;
      aliasMap[normalizeSubcategoriesKey(option.label)] = option.value;
    });

  return aliasMap;
};

const LABEL_ALIAS_MAP = buildLabelAliasMap();

const expandProductSubcategories = (normalizedValues: string[]): string[] => {
  const resolved: string[] = [];

  normalizedValues.forEach((value) => {
    const canonicalValue = LABEL_ALIAS_MAP[value] || value;

    if (SUBCATEGORIES_PAGE_MAP[canonicalValue]) {
      resolved.push(canonicalValue);
      return;
    }

    if (PRODUCT_PARENT_SUBCATEGORIES_MAP[canonicalValue]) {
      PRODUCT_PARENT_SUBCATEGORIES_MAP[canonicalValue].forEach((option) => {
        resolved.push(option.value);
      });
      return;
    }

    // Preserve custom or newly added subcategories
    if (value && typeof value === 'string' && value.trim()) {
      resolved.push(value.trim());
    }
  });

  return [...new Set(resolved)];
};

const getSellerSubcategories = (currentUser: any): string[] => {
  const rawSubcategories = currentUser?.subcategories || [];
  const normalized = normalizeRawSubcategoriesInput(rawSubcategories);
  const expanded = expandProductSubcategories(normalized);

  return [...new Set(expanded)];
};

const UnavailableSubcategoriesPage: FC<{ subcategoriesKey: string }> = ({ subcategoriesKey }) => (
  <div className="p-8 bg-white rounded-lg border">
    <h1 className="text-2xl font-semibold text-gray-900">{getSubcategoriesLabel(subcategoriesKey)}</h1>
    <p className="mt-3 text-sm text-gray-600">We are working on this page.</p>
  </div>
);

const AddProductPage: FC = () => {
  const params = useParams();
  const rawRouteProductId = params?.id;
  const routeProductId = Array.isArray(rawRouteProductId) ? rawRouteProductId[0] : rawRouteProductId;
  const { currentUser, token, loading: authLoading } = useAuth() as any;
  const currentShopId = currentUser?.shop_id || '';
  const [editProduct, setEditProduct] = useState<any>(null);
  const [loadingEditProduct, setLoadingEditProduct] = useState<boolean>(Boolean(routeProductId));
  const isEditMode = Boolean(routeProductId && editProduct);
  const sellerCategories = useMemo(() => normalizeRequiredCategories(currentUser?.categories), [currentUser]);
  const sellerSubcategories = useMemo(() => getSellerSubcategories(currentUser), [currentUser]);
  const editPayload = useMemo(() => (isEditMode ? buildEditPayload(editProduct) : null), [isEditMode, editProduct]);

  useEffect(() => {
    let active = true;

    if (!routeProductId) {
      setEditProduct(null);
      setLoadingEditProduct(false);
      return () => {
        active = false;
      };
    }

    if (editProduct && String(editProduct.product_id || editProduct._id || '') === String(routeProductId)) {
      setLoadingEditProduct(false);
      return () => {
        active = false;
      };
    }

    const navState = getNavigationState<EditProductNavigationState<any>>(NAV_STATE_KEYS.EDIT_PRODUCT);
    const navProduct = navState?.product;
    if (navProduct && String(navProduct.product_id || navProduct._id || '') === String(routeProductId)) {
      setEditProduct(navProduct);
      clearNavigationState(NAV_STATE_KEYS.EDIT_PRODUCT);
      setLoadingEditProduct(false);
      return () => {
        active = false;
      };
    }

    if (!token) {
      if (!authLoading) {
        setLoadingEditProduct(false);
      }
      return () => {
        active = false;
      };
    }

    setLoadingEditProduct(true);
    getProducts({
      token,
      searchParams: currentShopId ? { shop_id: currentShopId } : {}
    })
      .then((response: any) => {
        if (!active) return;
        const list = Array.isArray(response?.products) ? response.products : [];
        const matched = list.find(
          (item: any) => String(item?.product_id || item?._id || '') === String(routeProductId)
        );
        setEditProduct(matched || null);
      })
      .catch(() => {
        if (!active) return;
        setEditProduct(null);
      })
      .finally(() => {
        if (active) setLoadingEditProduct(false);
      });

    return () => {
      active = false;
    };
  }, [routeProductId, token, authLoading, currentShopId, editProduct]);

  const subcategoriesEntries = useMemo(() => {
    return sellerSubcategories.map((subcategoriesKey) => ({
      subcategoriesKey,
      component: SUBCATEGORIES_PAGE_MAP[subcategoriesKey]
    }));
  }, [sellerSubcategories]);

  const [activeSubcategoriesKey, setActiveSubcategoriesKey] = useState<string>('');
  const formSectionRef = useRef<HTMLElement | null>(null);
  const [sidebarMaxHeight, setSidebarMaxHeight] = useState<number | null>(null);
  const hasManySubcategories = subcategoriesEntries.length > 2;

  useEffect(() => {
    if (!subcategoriesEntries.length) {
      setActiveSubcategoriesKey('');
      return;
    }

    if (!subcategoriesEntries.some((entry) => entry.subcategoriesKey === activeSubcategoriesKey)) {
      setActiveSubcategoriesKey(subcategoriesEntries[0].subcategoriesKey);
    }
  }, [subcategoriesEntries, activeSubcategoriesKey]);

  useEffect(() => {
    if (!isEditMode || !editPayload?.subcategories?.length || !subcategoriesEntries.length) return;

    const normalizedEditSubcategories = normalizeSubcategoriesKey(editPayload.subcategories[0]);
    if (subcategoriesEntries.some((entry) => entry.subcategoriesKey === normalizedEditSubcategories)) {
      setActiveSubcategoriesKey(normalizedEditSubcategories);
    }
  }, [isEditMode, editPayload, subcategoriesEntries]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    window.__submitSellerProduct = async (rawPayload: any) => {
      if (!token) {
        throw new Error('Authentication required');
      }

      const payloadWithShop = {
        ...sanitizeCatalogPayload(rawPayload),
        ...(currentShopId ? { shop_id: currentShopId } : {})
      };

      if (isEditMode && routeProductId) {
        const normalizedPayload = mapDynamicPayloadToProduct(payloadWithShop);
        const result = await updateProduct({
          token,
          product_id: routeProductId,
          payload: normalizedPayload
        });
        return result;
      }

      return createProductFromDynamicPayload({
        token,
        payload: payloadWithShop
      } as any);
    };

    window.__productEditMode = Boolean(isEditMode);
    window.__productEditPayload = editPayload;

    return () => {
      delete window.__submitSellerProduct;
      delete window.__productEditMode;
      delete window.__productEditPayload;
    };
  }, [token, isEditMode, routeProductId, editPayload, currentShopId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isEditMode || !editPayload || !activeSubcategoriesKey) return;

    const editSubcategories = normalizeSubcategoriesKey(editPayload.subcategories?.[0] || '');
    if (!editSubcategories || editSubcategories !== activeSubcategoriesKey) return;

    const formData: any = {
      ...editPayload,
      subcategories: [editSubcategories],
      categories: normalizeRequiredCategories(editPayload.categories)
    };

    const applyValue = (field: any, value: string) => {
      if (!field) return;

      if (field.type === 'checkbox') {
        field.checked = Boolean(value);
        field.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }

      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const timer = setTimeout(() => {
      const form = document.querySelector('form');
      if (!form) return;

      Object.entries(formData).forEach(([key, rawValue]) => {
        if (rawValue === undefined || rawValue === null) return;

        const field = form.querySelector(`[name="${key}"]`);
        if (!field) return;

        const value = Array.isArray(rawValue) ? rawValue.join(', ') : String(rawValue);
        applyValue(field, value);
      });

      const editor = form.querySelector('[contenteditable="true"]') as HTMLElement | null;
      if (editor && typeof formData.description === 'string') {
        editor.innerHTML = formData.description;
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [isEditMode, editPayload, activeSubcategoriesKey]);

  useEffect(() => {
    if (!hasManySubcategories || typeof window === 'undefined') {
      setSidebarMaxHeight(null);
      return undefined;
    }

    const formSection = formSectionRef.current;
    if (!formSection) {
      setSidebarMaxHeight(null);
      return undefined;
    }

    const updateSidebarHeight = () => {
      setSidebarMaxHeight(Math.ceil(formSection.getBoundingClientRect().height));
    };

    updateSidebarHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSidebarHeight);
      observer.observe(formSection);

      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSidebarHeight);
    return () => window.removeEventListener('resize', updateSidebarHeight);
  }, [hasManySubcategories, activeSubcategoriesKey]);

  const activeConfig = useMemo(() => getProductFormConfig(activeSubcategoriesKey), [activeSubcategoriesKey]);

  if (Boolean(routeProductId) && loadingEditProduct) {
    return (
      <div className="p-8 bg-white rounded-lg border">
        <h1 className="text-2xl font-semibold text-gray-900">Edit Product</h1>
        <p className="mt-3 text-sm text-gray-600">Loading product details...</p>
      </div>
    );
  }

  if (Boolean(routeProductId) && !editProduct) {
    return (
      <div className="p-8 bg-white rounded-lg border">
        <h1 className="text-2xl font-semibold text-gray-900">Edit Product</h1>
        <p className="mt-3 text-sm text-gray-600">Product data not found. Please click Update from product list again.</p>
      </div>
    );
  }

  if (!sellerSubcategories.length) {
    return (
      <div className="p-8 bg-white rounded-lg border">
        <h1 className="text-2xl font-semibold text-gray-900">Add Product</h1>
        <p className="mt-3 text-sm text-gray-600">No product subcategories found for this seller profile.</p>
      </div>
    );
  }

  if (!hasManySubcategories) {
    return (
      <div className="space-y-6">
        {subcategoriesEntries.length > 1 && (
          <div className="bg-white border rounded-lg p-8 flex gap-3">
            {subcategoriesEntries.map((entry) => (
              <button
                key={entry.subcategoriesKey}
                type="button"
                onClick={() => setActiveSubcategoriesKey(entry.subcategoriesKey)}
                className={`px-4 py-2 rounded-md text-sm font-medium border ${
                  activeSubcategoriesKey === entry.subcategoriesKey
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {getSubcategoriesLabel(entry.subcategoriesKey)}
              </button>
            ))}
          </div>
        )}

        {activeSubcategoriesKey ? (
          <DynamicCategoriesForm
            categories={sellerCategories}
            subcategories={[activeSubcategoriesKey]}
            editPayload={editPayload}
            config={activeConfig}
          />
        ) : (
          <UnavailableSubcategoriesPage subcategoriesKey={activeSubcategoriesKey} />
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 items-start">
      <aside
        className="bg-white border rounded-lg p-3 h-fit md:sticky md:top-4 flex flex-col max-w-full"
        style={sidebarMaxHeight ? { maxHeight: `${sidebarMaxHeight}px` } : undefined}
      >
        <h2 className="text-sm font-semibold text-gray-900 px-2 py-1">Subcategories</h2>
        <nav className="mt-2 flex gap-2 overflow-x-auto pb-1 md:flex-col md:flex-1 md:min-h-0 md:overflow-y-auto md:overflow-x-hidden pr-1">
          {subcategoriesEntries.map((entry) => (
            <button
              key={entry.subcategoriesKey}
              type="button"
              onClick={() => setActiveSubcategoriesKey(entry.subcategoriesKey)}
              className={`shrink-0 md:shrink text-left px-3 py-2 rounded-md text-sm border ${
                activeSubcategoriesKey === entry.subcategoriesKey
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {getSubcategoriesLabel(entry.subcategoriesKey)}
            </button>
          ))}
        </nav>
      </aside>

      <section ref={formSectionRef as any} className="space-y-6">
        {activeSubcategoriesKey ? (
          <DynamicCategoriesForm
            categories={sellerCategories}
            subcategories={[activeSubcategoriesKey]}
            editPayload={editPayload}
            config={activeConfig}
          />
        ) : (
          <UnavailableSubcategoriesPage subcategoriesKey={activeSubcategoriesKey} />
        )}
      </section>
    </div>
  );
};

export default AddProductPage;
