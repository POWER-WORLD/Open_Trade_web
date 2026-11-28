"use client";
import React, { useEffect, useState } from 'react';
import type { FC } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { changeProductStatus, deleteProduct, getProducts } from '@/services/productService';
import { buildAtoZDetails, findFirstValue, formatValue, getImageList } from '@/lib/entityCardUtils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
const ButtonAny: any = (Button as any);
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { FormSelect } from '@/components/ui/form-select';
const FormSelectAny: any = (FormSelect as any);
import StatusBadge from '@/components/common/StatusBadge';
import { 
  Plus, 
  RefreshCw, 
  Package, 
  CheckCircle, 
  XCircle, 
  Calendar, 
  Clock,
  Edit2,
  Trash2,
  ImageIcon,
  Tag,
  ShoppingBag
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';

const ProductCard: FC<any> = ({ product, onEdit, onDelete, onChangeStatus, onManagePriceInventory, onManageSku }) => {
  const productIdentifier = product.product_id || product._id;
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

  const productName = product.product_name || product.productName;
  const productStatus = product.product_status || product.status;
  const productCategory = product.product_category_id || product.category;
  const productSubcategory = product.product_subcategory_id || product.subcategory;
  const productDescription = product.product_description || product.description;

  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-l-4 border-l-emerald-500">
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          <div className="flex-1 p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold text-gray-900 break-words line-clamp-2">
                  {productName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge status={productStatus} className="" />
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <Tag className="w-3 h-3" />
                    {productCategory || 'Uncategorized'}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 break-words line-clamp-2 mb-3">
              {productDescription || 'No description provided'}
            </p>

            <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Price Snapshot</p>
                <p className="text-sm text-emerald-900 break-words">{formatValue(priceSnapshot)}</p>
              </div>
              <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">Inventory Snapshot</p>
                <p className="text-sm text-blue-900 break-words">{formatValue(inventorySnapshot)}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {productCategory && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium">
                  <Package className="w-3 h-3" />
                  {productCategory}
                </span>
              )}
              {productSubcategory && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 text-xs font-medium">
                  {productSubcategory}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-600 bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate">
                  <span className="font-medium text-gray-700">Created:</span>{' '}
                  {product.createdAt ? new Date(product.createdAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate">
                  <span className="font-medium text-gray-700">Updated:</span>{' '}
                  {product.updatedAt ? new Date(product.updatedAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate font-mono text-[10px]">
                  <span className="font-medium text-gray-700">ID:</span> {product.product_id || product._id}
                </span>
              </div>
            </div>

            {(imageList.length > 0 || details.length > 0) && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                {imageList.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Images ({imageList.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {imageList.slice(0, 4).map((imageUrl, imageIndex) => (
                        <a
                          key={`${productIdentifier}-image-${imageIndex}`}
                          href={imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-16 h-16 rounded-lg overflow-hidden border hover:ring-2 hover:ring-emerald-500 transition-all"
                        >
                          <img
                            src={buildCloudinaryUrl(imageUrl, { width: 128, height: 128, crop: 'fill' })}
                            alt={`Product image ${imageIndex + 1}`}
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
                          <div className="hidden w-full h-full bg-gray-100 flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-gray-400" />
                          </div>
                        </a>
                      ))}
                      {imageList.length > 4 && (
                        <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-500 font-medium">
                          +{imageList.length - 4}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {details.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-2">A-Z Product Information ({details.length} fields)</p>
                    <div className="max-h-72 overflow-y-auto pr-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {details.map((detail: any) => (
                          <div key={`${productIdentifier}-${detail.key}`} className="flex items-start gap-2 text-xs">
                            <span className="font-medium text-gray-700 min-w-[130px]">{detail.label}:</span>
                            <span className="text-gray-600 break-words">{detail.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:w-56 bg-gray-50 lg:border-l border-t lg:border-t-0 p-4 flex flex-col gap-3">
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Actions</p>

            <ButtonAny
              variant="outline"
              size="sm"
              onClick={() => onManagePriceInventory(product)}
              className="w-full justify-start gap-2"
            >
              <Package className="w-4 h-4" />
              Update Price & Inventory
            </ButtonAny>

            <ButtonAny
              variant="outline"
              size="sm"
              onClick={() => onManageSku(product)}
              className="w-full justify-start gap-2"
            >
              <Tag className="w-4 h-4" />
              Update SKU
            </ButtonAny>
            
            <ButtonAny 
              variant="outline" 
              size="sm" 
              onClick={() => onEdit(product)}
              className="w-full justify-start gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Edit Product
            </ButtonAny>

            <ButtonAny 
              variant="outline" 
              size="sm" 
              className="w-full justify-start gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
              onClick={() => onDelete(productIdentifier)}
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </ButtonAny>

            <div className="pt-2 mt-auto">
              <FormSelectAny
                label="Change Status"
                value={product.product_status || product.status}
                onChange={(event: any) => onChangeStatus(productIdentifier, event.target.value)}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ]}
                placeholder="Select status"
                labelClassName="text-xs text-gray-600"
                selectClassName="py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const ProductShowPage: FC = () => {
  const { token, currentUser } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const loadProducts = async () => {
    if (!token) return;

    setLoading(true);
    try {
      const shop_id = (currentUser as any)?.shop_id;
      const response = await getProducts({
        token,
        searchParams: shop_id ? { shop_id } : {}
      });
      setProducts(response.products || []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [token, (currentUser as any)?.shop_id]);

  const onDeleteProduct = async (product_id: string) => {
    if (!token) return;

    const confirmed = window.confirm('Are you sure you want to delete this product?');
    if (!confirmed) return;

    try {
      await deleteProduct({ token, product_id });
      setProducts((previous) => previous.filter((item: any) => (item.product_id || item._id) !== product_id));
      toast.success('Product deleted successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete product');
    }
  };

  const onChangeStatus = async (product_id: string, status: string) => {
    if (!token) return;

    try {
      const response = await changeProductStatus({ token, product_id, product_status: status });
      setProducts((previous) =>
        previous.map((item: any) => ((item.product_id || item._id) === product_id ? response.product : item))
      );
      toast.success('Product status updated successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update product status');
    }
  };

  const onUpdateProduct = (product: any) => {
    const productIdentifier = product.product_id || product._id;
    navigate(`/seller/products/${productIdentifier}/edit`, {
      state: { product }
    });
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

    navigate(`/seller/inventory?${queryParams.toString()}`, {
      state: {
        highlight_product_id: productIdentifier,
        highlight_product_alt_id: alternate_product_id || undefined,
        highlight_product_ids: [productIdentifier, alternate_product_id].filter(Boolean),
        highlight_product_name: product?.product_name || ''
      }
    });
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

    navigate(`/seller/inventory/sku?${queryParams.toString()}`, {
      state: {
        highlight_product_id: productIdentifier,
        highlight_product_alt_id: alternate_product_id || undefined,
        highlight_product_ids: [productIdentifier, alternate_product_id].filter(Boolean),
        highlight_product_name: product?.product_name || ''
      }
    });
  };

  const activeCount = products.filter((item: any) => (item.product_status || item.status) === 'active').length;
  const inactiveCount = products.filter((item: any) => (item.product_status || item.status) === 'inactive').length;

  return (
    <div className="p-6 space-y-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <PageHeader
          title="Products"
          subtitle="Manage and add products based on your seller subcategory."
          variant="gradient"
          badgeText="Product Catalog"
          badgeIcon={<ShoppingBag className="w-4 h-4 text-emerald-600" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Products' }
          ]}
          actions={
            <div className="flex items-center gap-2">
              <ButtonAny 
                variant="outline" 
                size="sm" 
                onClick={loadProducts}
                className="gap-2"
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </ButtonAny>
              <Link to="/seller/products/add">
                <ButtonAny className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                  <Plus className="w-4 h-4" />
                  Add Product
                </ButtonAny>
              </Link>
            </div>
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

        {loading ? (
          <div className="bg-white rounded-xl border p-12 text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-gray-500">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Get started by adding your first product. Products help you showcase what you sell to customers.
            </p>
            <Link to="/seller/products/add">
              <ButtonAny className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Plus className="w-4 h-4" />
                Add Your First Product
              </ButtonAny>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {products.map((product) => (
              <ProductCard
                key={product.product_id || product._id}
                product={product}
                onEdit={onUpdateProduct}
                onManagePriceInventory={onManagePriceInventory}
                onManageSku={onManageSku}
                onDelete={onDeleteProduct}
                onChangeStatus={onChangeStatus}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductShowPage;
