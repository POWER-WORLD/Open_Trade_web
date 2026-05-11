"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { subcategoriesOptions } from '@/pages/sellerloginragistration/Sellertypes';
import { createProductFromDynamicPayload, mapDynamicPayloadToProduct, updateProduct } from '@/services/productService';
import AddFashionProductPage from '@/components/productmanagement/addproductpages/AddFashionProductPage';
import AddElectronicsProductPage from '@/components/productmanagement/addproductpages/AddElectronicsProductPage';
import AddHomeDecorProductPage from '@/components/productmanagement/addproductpages/AddHomeDecorProductPage';
import AddBeautyProductPage from '@/components/productmanagement/addproductpages/AddBeautyProductPage';
import AddHandmadeProductPage from '@/components/productmanagement/addproductpages/AddHandmadeProductPage';
import AddSportsProductPage from '@/components/productmanagement/addproductpages/AddSportsProductPage';
import AddMultiCategoryProductPage from '@/components/productmanagement/addproductpages/AddMultiCategoryProductPage';
import AddSpecialtyStoreProductPage from '@/components/productmanagement/addproductpages/AddSpecialtyStoreProductPage';
import AddBrandStoreProductPage from '@/components/productmanagement/addproductpages/AddBrandStoreProductPage';
import AddFranchiseStoreProductPage from '@/components/productmanagement/addproductpages/AddFranchiseStoreProductPage';
import AddSupermarketProductPage from '@/components/productmanagement/addproductpages/AddSupermarketProductPage';
import AddConsumerGoodsManufacturingProductPage from '@/components/productmanagement/addproductpages/AddConsumerGoodsManufacturingProductPage';
import AddIndustrialManufacturingProductPage from '@/components/productmanagement/addproductpages/AddIndustrialManufacturingProductPage';
import AddCustomManufacturingProductPage from '@/components/productmanagement/addproductpages/AddCustomManufacturingProductPage';
import AddWhiteLabelProductPage from '@/components/productmanagement/addproductpages/AddWhiteLabelProductPage';
import AddPrivateBrandProductionProductPage from '@/components/productmanagement/addproductpages/AddPrivateBrandProductionProductPage';
import AddBulkDistributorProductPage from '@/components/productmanagement/addproductpages/AddBulkDistributorProductPage';
import AddB2BSupplierProductPage from '@/components/productmanagement/addproductpages/AddB2BSupplierProductPage';
import AddRegionalDistributorProductPage from '@/components/productmanagement/addproductpages/AddRegionalDistributorProductPage';
import AddNationalDistributorProductPage from '@/components/productmanagement/addproductpages/AddNationalDistributorProductPage';
import AddInternationalImporterProductPage from '@/components/productmanagement/addproductpages/AddInternationalImporterProductPage';
import AddInternationalExporterProductPage from '@/components/productmanagement/addproductpages/AddInternationalExporterProductPage';
import AddGlobalTraderProductPage from '@/components/productmanagement/addproductpages/AddGlobalTraderProductPage';
import AddOwnBrandProductPage from '@/components/productmanagement/addproductpages/AddOwnBrandProductPage';
import AddRebrandedProductsPage from '@/components/productmanagement/addproductpages/AddRebrandedProductsPage';
import AddD2CBrandProductPage from '@/components/productmanagement/addproductpages/AddD2CBrandProductPage';
import AddDomesticDropshipperProductPage from '@/components/productmanagement/addproductpages/AddDomesticDropshipperProductPage';
import AddInternationalDropshipperProductPage from '@/components/productmanagement/addproductpages/AddInternationalDropshipperProductPage';
import AddMultiSupplierDropshippingProductPage from '@/components/productmanagement/addproductpages/AddMultiSupplierDropshippingProductPage';
import AddSoftwareProductPage from '@/components/productmanagement/addproductpages/AddSoftwareProductPage';
import AddDigitalContentProductPage from '@/components/productmanagement/addproductpages/AddDigitalContentProductPage';
import AddCoursesProductPage from '@/components/productmanagement/addproductpages/AddCoursesProductPage';
import AddTemplatesProductPage from '@/components/productmanagement/addproductpages/AddTemplatesProductPage';
import AddEbooksProductPage from '@/components/productmanagement/addproductpages/AddEbooksProductPage';
import AddBooksProductPage from '@/components/productmanagement/addproductpages/AddBooksProductPage';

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

const normalizeSubcategory = (value: any): string => {
  if (typeof value !== 'string') return '';
  return toSnakeCase(value.replace(/^seller_subcategory:/i, '').replace(/^subcategory:/i, ''));
};

const SUBCATEGORY_PAGE_MAP: Record<string, any> = {
  fashion: AddFashionProductPage,
  electronics: AddElectronicsProductPage,
  home_decor: AddHomeDecorProductPage,
  handmade: AddHandmadeProductPage,
  beauty: AddBeautyProductPage,
  sports: AddSportsProductPage,
  books: AddBooksProductPage,
  multi_category: AddMultiCategoryProductPage,
  specialty_store: AddSpecialtyStoreProductPage,
  brand_store: AddBrandStoreProductPage,
  franchise_store: AddFranchiseStoreProductPage,
  supermarket: AddSupermarketProductPage,
  consumer_goods: AddConsumerGoodsManufacturingProductPage,
  industrial: AddIndustrialManufacturingProductPage,
  custom_manufacturing: AddCustomManufacturingProductPage,
  white_label: AddWhiteLabelProductPage,
  private_brand_production: AddPrivateBrandProductionProductPage,
  bulk_distributor: AddBulkDistributorProductPage,
  b2b_supplier: AddB2BSupplierProductPage,
  regional_distributor: AddRegionalDistributorProductPage,
  national_distributor: AddNationalDistributorProductPage,
  international_importer: AddInternationalImporterProductPage,
  international_exporter: AddInternationalExporterProductPage,
  global_trader: AddGlobalTraderProductPage,
  own_brand: AddOwnBrandProductPage,
  rebranded_products: AddRebrandedProductsPage,
  d2c_brand: AddD2CBrandProductPage,
  domestic_dropshipper: AddDomesticDropshipperProductPage,
  international_dropshipper: AddInternationalDropshipperProductPage,
  multi_supplier: AddMultiSupplierDropshippingProductPage,
  software: AddSoftwareProductPage,
  digital_content: AddDigitalContentProductPage,
  courses: AddCoursesProductPage,
  templates: AddTemplatesProductPage,
  ebooks: AddEbooksProductPage
};

const PRODUCT_PARENT_SUBCATEGORY_MAP: Record<string, any[]> = {
  individual_retail: (subcategoriesOptions as any).individual_retail || [],
  business_seller: (subcategoriesOptions as any).business_seller || [],
  manufacturer: (subcategoriesOptions as any).manufacturer || [],
  wholesaler: (subcategoriesOptions as any).wholesaler || [],
  import_export: (subcategoriesOptions as any).import_export || [],
  private_label: (subcategoriesOptions as any).private_label || [],
  dropshipper: (subcategoriesOptions as any).dropshipper || [],
  digital_product: (subcategoriesOptions as any).digital_product || []
};

const PRODUCT_CHILD_SUBCATEGORY_VALUES = Object.values(PRODUCT_PARENT_SUBCATEGORY_MAP)
  .flat()
  .map((option: any) => option.value);

const SUBCATEGORY_LABEL_MAP = Object.values(subcategoriesOptions as any)
  .flat()
  .reduce((accumulator: Record<string, string>, option: any) => {
    accumulator[option.value] = option.label;
    return accumulator;
  }, {});

const toReadableLabel = (subcategory: string): string => {
  return subcategory
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const getSubcategoryLabel = (value: string): string => SUBCATEGORY_LABEL_MAP[value] || toReadableLabel(value);

const buildEditPayload = (product: any): Record<string, any> => {
  const attributes = product?.attributes && typeof product.attributes === 'object' ? product.attributes : {};
  const resolvedCategory = product?.category || attributes?.sellerType || attributes?.category || '';
  const resolvedSubcategory = product?.subcategory || attributes?.sellerSubType || attributes?.subcategory || '';
  const resolvedImages = Array.isArray(product?.images)
    ? product.images
    : Array.isArray(product?.imageUrls)
      ? product.imageUrls
      : [];

  return {
    sellerType: resolvedCategory,
    sellerSubType: resolvedSubcategory,
    category: resolvedCategory,
    subcategory: resolvedSubcategory,
    productName: product?.productName || '',
    description: product?.description || '',
    status: product?.status || 'active',
    images: resolvedImages,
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

const normalizeRawSubcategoryInput = (rawSubcategories: any): string[] => {
  if (Array.isArray(rawSubcategories)) {
    return rawSubcategories
      .flatMap((item) => {
        if (typeof item === 'string') return item.split(',');
        return [];
      })
      .map((item) => normalizeSubcategory(item))
      .filter(Boolean);
  }

  if (typeof rawSubcategories === 'string') {
    return rawSubcategories
      .split(',')
      .map((item) => normalizeSubcategory(item))
      .filter(Boolean);
  }

  return [];
};

const buildLabelAliasMap = (): Record<string, string> => {
  const aliasMap: Record<string, string> = {};

  Object.values(PRODUCT_PARENT_SUBCATEGORY_MAP)
    .flat()
    .forEach((option: any) => {
      aliasMap[normalizeSubcategory(option.value)] = option.value;
      aliasMap[normalizeSubcategory(option.label)] = option.value;
    });

  return aliasMap;
};

const LABEL_ALIAS_MAP = buildLabelAliasMap();

const expandProductSubcategories = (normalizedValues: string[]): string[] => {
  const resolved: string[] = [];

  normalizedValues.forEach((value) => {
    const canonicalValue = LABEL_ALIAS_MAP[value] || value;

    if (SUBCATEGORY_PAGE_MAP[canonicalValue]) {
      resolved.push(canonicalValue);
      return;
    }

    if (PRODUCT_PARENT_SUBCATEGORY_MAP[canonicalValue]) {
      PRODUCT_PARENT_SUBCATEGORY_MAP[canonicalValue].forEach((option) => {
        resolved.push(option.value);
      });
    }
  });

  return [...new Set(resolved.filter((value) => PRODUCT_CHILD_SUBCATEGORY_VALUES.includes(value)))];
};

const getSellerSubcategories = (currentUser: any): string[] => {
  const rawSubcategories = currentUser?.subcategories || [];
  const normalized = normalizeRawSubcategoryInput(rawSubcategories);
  const expanded = expandProductSubcategories(normalized);

  return [...new Set(expanded)];
};

const UnavailableSubcategoryPage: FC<{ subcategory: string }> = ({ subcategory }) => (
  <div className="p-8 bg-white rounded-lg border">
    <h1 className="text-2xl font-semibold text-gray-900">{getSubcategoryLabel(subcategory)}</h1>
    <p className="mt-3 text-sm text-gray-600">We are working on this page.</p>
  </div>
);

const AddProductPage: FC = () => {
  const { id: routeProductId } = useParams();
  const location = useLocation();
  const { currentUser, token } = useAuth() as any;
  const currentShopId = currentUser?.shop_id || currentUser?.shopId || '';
  const editProduct = (location as any).state?.product;
  const isEditMode = Boolean(routeProductId && editProduct);
  const sellerSubcategories = useMemo(() => getSellerSubcategories(currentUser), [currentUser]);
  const editPayload = useMemo(() => (isEditMode ? buildEditPayload(editProduct) : null), [isEditMode, editProduct]);

  const subcategoryEntries = useMemo(() => {
    return sellerSubcategories.map((subcategory) => ({
      subcategory,
      component: SUBCATEGORY_PAGE_MAP[subcategory]
    }));
  }, [sellerSubcategories]);

  const [activeSubcategory, setActiveSubcategory] = useState<string>('');
  const formSectionRef = useRef<HTMLElement | null>(null);
  const [sidebarMaxHeight, setSidebarMaxHeight] = useState<number | null>(null);
  const hasManySubcategories = subcategoryEntries.length > 2;

  useEffect(() => {
    if (!subcategoryEntries.length) {
      setActiveSubcategory('');
      return;
    }

    if (!subcategoryEntries.some((entry) => entry.subcategory === activeSubcategory)) {
      setActiveSubcategory(subcategoryEntries[0].subcategory);
    }
  }, [subcategoryEntries, activeSubcategory]);

  useEffect(() => {
    if (!isEditMode || !editPayload?.sellerSubType || !subcategoryEntries.length) return;

    const normalizedEditSubcategory = normalizeSubcategory(editPayload.sellerSubType);
    if (subcategoryEntries.some((entry) => entry.subcategory === normalizedEditSubcategory)) {
      setActiveSubcategory(normalizedEditSubcategory);
    }
  }, [isEditMode, editPayload, subcategoryEntries]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    window.__submitSellerProduct = async (rawPayload: any) => {
      if (!token) {
        throw new Error('Authentication required');
      }

      const payloadWithShop = {
        ...sanitizeCatalogPayload(rawPayload),
        ...(currentShopId ? { shopId: currentShopId } : {})
      };

      if (isEditMode && routeProductId) {
        const normalizedPayload = mapDynamicPayloadToProduct(payloadWithShop);
        const result = await updateProduct({
          token,
          productId: routeProductId,
          payload: normalizedPayload
        } as any);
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
    if (!isEditMode || !editPayload || !activeSubcategory) return;

    const editSubcategory = normalizeSubcategory(editPayload.sellerSubType || editPayload.subcategory);
    if (!editSubcategory || editSubcategory !== activeSubcategory) return;

    const formData: any = {
      ...editPayload,
      sellerSubType: editSubcategory,
      sellerType: editPayload.sellerType || editPayload.category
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
  }, [isEditMode, editPayload, activeSubcategory]);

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
  }, [hasManySubcategories, activeSubcategory]);

  if (Boolean(routeProductId) && !editProduct) {
    return (
      <div className="p-8 bg-white rounded-lg border">
        <h1 className="text-2xl font-semibold text-gray-900">Edit Product</h1>
        <p className="mt-3 text-sm text-gray-600">Product data not found. Please click Update from product list again.</p>
      </div>
    );
  }

  const activeEntry = subcategoryEntries.find((entry) => entry.subcategory === activeSubcategory);
  const ActivePage = activeEntry?.component;

  if (!sellerSubcategories.length) {
    return (
      <div className="p-8 bg-white rounded-lg border">
        <h1 className="text-2xl font-semibold text-gray-900">Add Product</h1>
        <p className="mt-3 text-sm text-gray-600">No product subcategory found for this seller profile.</p>
      </div>
    );
  }

  if (!hasManySubcategories) {
    return (
      <div className="space-y-6">
        {subcategoryEntries.length > 1 && (
          <div className="bg-white border rounded-lg p-8 flex gap-3">
            {subcategoryEntries.map((entry) => (
              <button
                key={entry.subcategory}
                type="button"
                onClick={() => setActiveSubcategory(entry.subcategory)}
                className={`px-4 py-2 rounded-md text-sm font-medium border ${
                  activeSubcategory === entry.subcategory
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {getSubcategoryLabel(entry.subcategory)}
              </button>
            ))}
          </div>
        )}

        {ActivePage ? (
          <ActivePage editPayload={editPayload} isEditMode={isEditMode} />
        ) : (
          <UnavailableSubcategoryPage subcategory={activeSubcategory} />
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
          {subcategoryEntries.map((entry) => (
            <button
              key={entry.subcategory}
              type="button"
              onClick={() => setActiveSubcategory(entry.subcategory)}
              className={`shrink-0 md:shrink text-left px-3 py-2 rounded-md text-sm border ${
                activeSubcategory === entry.subcategory
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {getSubcategoryLabel(entry.subcategory)}
            </button>
          ))}
        </nav>
      </aside>

      <section ref={formSectionRef as any} className="space-y-6">
        {ActivePage ? (
          <ActivePage editPayload={editPayload} isEditMode={isEditMode} />
        ) : (
          <UnavailableSubcategoryPage subcategory={activeSubcategory} />
        )}
      </section>
    </div>
  );
};

const NoSSRAddProductPage = dynamic(() => Promise.resolve(AddProductPage), { ssr: false });

export default NoSSRAddProductPage;
