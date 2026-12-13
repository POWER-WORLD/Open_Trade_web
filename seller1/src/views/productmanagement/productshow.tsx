"use client";
import React, { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  NAV_STATE_KEYS,
  setNavigationState,
  type EditProductNavigationState,
  type InventoryHighlightNavigationState
} from '@/lib/navigation-state';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { changeProductStatus, deleteProduct, getProducts } from '@/services/productService';
import { buildAtoZDetails, findFirstValue, formatValue, getImageList } from '@/lib/entityCardUtils';
import { formatTaxonomyList, normalizeTaxonomyValues } from '@/lib/taxonomy';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { FormSelect } from '@/components/ui/form-select';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import FilterBar from '@/components/common/FilterBar';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import {
  Plus,
  Package,
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  ImageIcon,
  Tag,
  ShoppingBag,
  AlertCircle,
  ChevronDown
} from 'lucide-react';

interface ProductCardProps {
  product: any;
  onEdit: (product: any) => void;
  onRequestDelete: (product: any) => void;
  onChangeStatus: (productId: string, status: string) => void;
  onManagePriceInventory: (product: any) => void;
  onManageSku: (product: any) => void;
}

const ProductCard: FC<ProductCardProps> = ({
  product,
  onEdit,
  onRequestDelete,
  onChangeStatus,
  onManagePriceInventory,
  onManageSku
}) => {
  const productIdentifier = String(product.product_id || product._id || '');
  const imageList = getImageList(product);
  const details = buildAtoZDetails(product, {
    excludeKeys: ['images', 'imageUrls', 'product_images', '__v']
  });
  const priceSnapshot = findFirstValue(product, [
    'pricing.salePrice',
    'pricing.listPrice',
    'product_price',
    'product_discount_price',
    'salePrice',
    'listPrice',
    'sellingPrice',
    'price',
    'mrp',
    'distributorPrice',
    'bundlePrice',
    'annualPlanPrice'
  ]);
  const inventorySnapshot = findFirstValue(product, [
    'inventory.inventory_available_quantity',
    'inventory.availableStock',
    'product_stock_quantity',
    'availableStock',
    'stockQuantity',
    'stock',
    'quantity'
  ]);

  const productName = product.product_name || product.productName || 'Untitled Product';
  const productStatus = product.product_status || product.status || 'inactive';
  const itemCategories = normalizeTaxonomyValues(product.categories);
  const itemSubcategories = normalizeTaxonomyValues(product.subcategories);
  const productDescription = product.product_description || product.description;

  return (
    <Card className="hover:shadow-md transition-all duration-200 border-l-4 border-l-emerald-500">
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          <div className="flex-1 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold text-foreground break-words line-clamp-2">
                  {productName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge status={productStatus} />
                  {itemCategories.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium">
                      <Tag className="w-3 h-3" aria-hidden="true" />
                      {formatTaxonomyList(itemCategories)}
                    </span>
                  )}
                  {itemSubcategories.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-violet-50 text-violet-700 text-xs font-medium">
                      {formatTaxonomyList(itemSubcategories)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground break-words line-clamp-2">
              {productDescription || 'No description provided'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Price Snapshot</p>
                <p className="text-sm font-medium text-emerald-950 break-words">{formatValue(priceSnapshot)}</p>
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Inventory Snapshot</p>
                <p className="text-sm font-medium text-blue-950 break-words">{formatValue(inventorySnapshot)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground bg-muted/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">
                  <span className="font-medium text-foreground">Created:</span>{' '}
                  {product.createdAt ? new Date(product.createdAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">
                  <span className="font-medium text-foreground">Updated:</span>{' '}
                  {product.updatedAt ? new Date(product.updatedAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5 min-w-0">
                <CheckCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                <span className="truncate font-mono text-xs">
                  <span className="font-medium text-foreground font-sans">ID:</span> {productIdentifier}
                </span>
              </div>
            </div>

            {imageList.length > 0 && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  Images ({imageList.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {imageList.slice(0, 4).map((imageUrl, imageIndex) => (
                    <a
                      key={`${productIdentifier}-image-${imageIndex}`}
                      href={imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`View image ${imageIndex + 1} for ${productName}`}
                      className="w-16 h-16 rounded-lg overflow-hidden border border-border hover:ring-2 hover:ring-emerald-500 transition-all"
                    >
                      <img
                        src={buildCloudinaryUrl(imageUrl, { width: 128, height: 128, crop: 'fill' })}
                        alt={`${productName} thumbnail ${imageIndex + 1}`}
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        onError={(e: any) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling?.classList.remove('hidden');
                        }}
                      />
                      <div className="hidden w-full h-full bg-muted flex items-center justify-center">
                        <ImageIcon className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </a>
                  ))}
                  {imageList.length > 4 && (
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center text-xs text-muted-foreground font-medium">
                      +{imageList.length - 4}
                    </div>
                  )}
                </div>
              </div>
            )}

            {details.length > 0 && (
              <details className="group pt-2 border-t border-border">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-foreground hover:text-primary">
                  <span>View all product attributes ({details.length} fields)</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="mt-3 max-h-64 overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {details.map((detail: any) => (
                      <div key={`${productIdentifier}-${detail.key}`} className="flex items-start gap-2 text-xs">
                        <span className="font-medium text-foreground min-w-[130px]">{detail.label}:</span>
                        <span className="text-muted-foreground break-words">{detail.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            )}
          </div>

          <div className="lg:w-60 bg-muted/30 lg:border-l border-t lg:border-t-0 border-border p-4 flex flex-col gap-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Actions</p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onManagePriceInventory(product)}
              className="w-full justify-start gap-2"
            >
              <Package className="w-4 h-4" aria-hidden="true" />
              Update Price & Inventory
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onManageSku(product)}
              className="w-full justify-start gap-2"
            >
              <Tag className="w-4 h-4" aria-hidden="true" />
              Update SKU
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEdit(product)}
              className="w-full justify-start gap-2"
            >
              <Edit2 className="w-4 h-4" aria-hidden="true" />
              Edit Product
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={() => onRequestDelete(product)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Delete
            </Button>

            <div className="pt-2 mt-auto">
              <FormSelect
                label="Status"
                value={productStatus}
                onChange={(event) => {
                  const nextStatus = Array.isArray(event.target.value) ? event.target.value[0] : event.target.value;
                  if (nextStatus) onChangeStatus(productIdentifier, nextStatus);
                }}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ]}
                placeholder="Select status"
                labelClassName="text-xs text-muted-foreground"
                selectClassName="py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const ProductShowPage: FC = () => {
  const { token, currentUser } = useAuth() as any;
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = async () => {
    if (!token) return;

    setLoading(true);
    setError(null);
    try {
      const shop_id = currentUser?.shop_id;
      const response = await getProducts({
        token,
        searchParams: shop_id ? { shop_id } : {}
      });
      setProducts(response.products || []);
    } catch (err: any) {
      const message = err?.message || 'Failed to load products';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [token, currentUser?.shop_id]);

  const handleConfirmDelete = async () => {
    if (!token || !pendingDeleteProduct) return;
    const product_id = String(pendingDeleteProduct.product_id || pendingDeleteProduct._id || '');
    if (!product_id) return;

    setDeleting(true);
    try {
      await deleteProduct({ token, product_id });
      setProducts((previous) => previous.filter((item: any) => String(item.product_id || item._id) !== product_id));
      toast.success('Product deleted successfully');
      setPendingDeleteProduct(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  const onChangeStatus = async (product_id: string, status: string) => {
    if (!token) return;

    try {
      const response = await changeProductStatus({ token, product_id, product_status: status });
      setProducts((previous) =>
        previous.map((item: any) => (String(item.product_id || item._id) === product_id ? response.product : item))
      );
      toast.success('Product status updated successfully');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update product status');
    }
  };

  const onUpdateProduct = (product: any) => {
    const productIdentifier = product.product_id || product._id;
    setNavigationState<EditProductNavigationState>(NAV_STATE_KEYS.EDIT_PRODUCT, { product });
    router.push(`/seller/products/${productIdentifier}/edit`);
  };

  const onManagePriceInventory = (product: any) => {
    const primary_product_id = String(product?.product_id || '').trim();
    const alternate_product_id = String(product?._id || '').trim();
    const productIdentifier = primary_product_id || alternate_product_id;

    if (!productIdentifier) {
      toast.error('Unable to open inventory for this product');
      return;
    }

    const queryParams = new URLSearchParams();
    queryParams.set('product_id', productIdentifier);
    if (alternate_product_id && alternate_product_id !== productIdentifier) {
      queryParams.set('alt_product_id', alternate_product_id);
    }

    setNavigationState<InventoryHighlightNavigationState>(NAV_STATE_KEYS.INVENTORY_HIGHLIGHT, {
      highlight_product_id: productIdentifier,
      highlight_product_alt_id: alternate_product_id || undefined,
      highlight_product_ids: [productIdentifier, alternate_product_id].filter(Boolean),
      highlight_product_name: product?.product_name || ''
    });

    router.push(`/seller/inventory?${queryParams.toString()}`);
  };

  const onManageSku = (product: any) => {
    const primary_product_id = String(product?.product_id || '').trim();
    const alternate_product_id = String(product?._id || '').trim();
    const productIdentifier = primary_product_id || alternate_product_id;

    if (!productIdentifier) {
      toast.error('Unable to open SKU editor for this product');
      return;
    }

    const queryParams = new URLSearchParams();
    queryParams.set('product_id', productIdentifier);
    if (alternate_product_id && alternate_product_id !== productIdentifier) {
      queryParams.set('alt_product_id', alternate_product_id);
    }

    setNavigationState<InventoryHighlightNavigationState>(NAV_STATE_KEYS.INVENTORY_HIGHLIGHT, {
      highlight_product_id: productIdentifier,
      highlight_product_alt_id: alternate_product_id || undefined,
      highlight_product_ids: [productIdentifier, alternate_product_id].filter(Boolean),
      highlight_product_name: product?.product_name || ''
    });

    router.push(`/seller/inventory/sku?${queryParams.toString()}`);
  };

  const activeCount = products.filter((item: any) => (item.product_status || item.status) === 'active').length;
  const inactiveCount = products.filter((item: any) => (item.product_status || item.status) === 'inactive').length;

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const status = String(item.product_status || item.status || 'inactive').toLowerCase();
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!query) return true;

      const name = String(item.product_name || item.productName || '').toLowerCase();
      const cats = normalizeTaxonomyValues(item.categories).join(' ').toLowerCase();
      const subs = normalizeTaxonomyValues(item.subcategories).join(' ').toLowerCase();
      const id = String(item.product_id || item._id || '').toLowerCase();
      return name.includes(query) || cats.includes(query) || subs.includes(query) || id.includes(query);
    });
  }, [products, searchQuery, statusFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Products"
        subtitle="Manage and add products based on your seller subcategories."
        variant="gradient"
        onRefresh={loadProducts}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white">
            <Link href="/seller/products/add">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Product
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          icon={Package}
          label="Total Products"
          value={products.length}
          colorClass="bg-emerald-50 border-emerald-100 text-emerald-600"
          variant="bordered"
        />
        <MetricCard
          icon={CheckCircle}
          label="Active Products"
          value={activeCount}
          colorClass="bg-green-50 border-green-100 text-green-600"
          variant="bordered"
        />
        <MetricCard
          icon={XCircle}
          label="Inactive Products"
          value={inactiveCount}
          colorClass="bg-slate-50 border-slate-200 text-slate-600"
          variant="bordered"
        />
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={loadProducts}
          retrying={loading}
          compact
        />
      )}

      {products.length > 0 && (
        <Card className="rounded-2xl border-border">
          <CardContent className="p-4">
            <FilterBar
              searchPlaceholder="Search products by name, categories, or ID..."
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              filters={[
                {
                  key: 'status',
                  value: statusFilter,
                  onChange: (val) => setStatusFilter(val as 'all' | 'active' | 'inactive'),
                  title: 'Filter by status',
                  options: [
                    { value: 'all', label: 'All Statuses' },
                    { value: 'active', label: 'Active' },
                    { value: 'inactive', label: 'Inactive' }
                  ]
                }
              ]}
            />
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <LoadingSpinner size="lg" className="mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading products...</p>
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No products found"
          description="Get started by adding your first product. Products help you showcase what you sell to customers."
          action={
            <Button asChild className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
              <Link href="/seller/products/add">
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add Your First Product
              </Link>
            </Button>
          }
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No matching products"
          description="Try clearing your search or changing the status filter."
          actionLabel="Clear Filters"
          onAction={() => {
            setSearchQuery('');
            setStatusFilter('all');
          }}
          compact
        />
      ) : (
        <div className="space-y-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.product_id || product._id}
              product={product}
              onEdit={onUpdateProduct}
              onManagePriceInventory={onManagePriceInventory}
              onManageSku={onManageSku}
              onRequestDelete={setPendingDeleteProduct}
              onChangeStatus={onChangeStatus}
            />
          ))}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(pendingDeleteProduct)}
        onClose={() => !deleting && setPendingDeleteProduct(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${pendingDeleteProduct?.product_name || pendingDeleteProduct?.productName || 'this product'}"? This action cannot be undone.`}
        confirmText="Delete Product"
        variant="destructive"
        submitting={deleting}
      />
    </div>
  );
};

export default ProductShowPage;
