import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Search, RefreshCw, PencilLine, Save } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { PageHeader } from '@/components/common/PageHeader';
import {
  getPriceInventoryRows,
  upsertPriceInventoryByProductId
} from '@/services/priceInventoryManagementService';

const DEFAULT_FORM_STATE = {
  listPrice: 0,
  salePrice: 0,
  costPrice: 0,
  taxRate: 0,
  inventory_available_quantity: 0,
  availableStock: 0,
  inventory_reserved_quantity: 0,
  reservedStock: 0,
  incomingStock: 0,
  inventory_reorder_level: 0,
  reorderLevel: 0,
  safetyStock: 0,
  minOrderQty: 1,
  maxOrderQty: 0,
  allowBackorder: false,
  status: 'inactive'
};

const toNumber = (value: any, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const toDisplayNumber = (value: any) => Number(toNumber(value, 0)).toLocaleString();

interface Pricing {
  listPrice: number;
  salePrice: number;
  costPrice: number;
  taxRate: number;
}

interface Inventory {
  inventory_available_quantity?: number;
  availableStock?: number;
  inventory_reserved_quantity?: number;
  reservedStock?: number;
  incomingStock?: number;
  inventory_reorder_level?: number;
  reorderLevel?: number;
  safetyStock?: number;
  minOrderQty?: number;
  maxOrderQty?: number;
  allowBackorder?: boolean;
}

interface PriceInventoryRow {
  productId: string;
  productName?: string;
  pricing?: Pricing;
  inventory?: Inventory;
  status?: string;
}

const InventoryManagementPage: React.FC = () => {
  const location = useLocation();
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [rows, setRows] = useState<PriceInventoryRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [editingProductId, setEditingProductId] = useState('');
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [saving, setSaving] = useState(false);
  const [preselectHandled, setPreselectHandled] = useState(false);

  const routeProductIds = useMemo(() => {
    const query = new URLSearchParams(location.search);
    return [query.get('productId'), query.get('altProductId')]
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }, [location.search]);

  const preselectedProductName =
    (location.state && typeof location.state === 'object' && location.state.highlightProductName) || '';

  const preselectedProductIds = useMemo(() => {
    if (!location.state || typeof location.state !== 'object') {
      return [...new Set(routeProductIds)];
    }

    const stateIds = Array.isArray(location.state.highlightProductIds)
      ? location.state.highlightProductIds
      : [];

    const mergedIds = [
      ...stateIds,
      location.state.highlightProductId,
      location.state.highlightProductAltId,
      ...routeProductIds
    ]
      .map((item) => String(item || '').trim())
      .filter(Boolean);

    return [...new Set(mergedIds)];
  }, [location.state, routeProductIds]);

  const preselectedProductId = preselectedProductIds[0] || '';

  const activeRow = useMemo(
    () => rows.find((item) => item.productId === editingProductId) || null,
    [rows, editingProductId]
  );

  const loadRows = async (overrides: Record<string, string> = {}) => {
    if (!token) return;

    setLoading(true);
    try {
      const response = await getPriceInventoryRows({
        token,
        searchParams: {
          status: overrides.status ?? statusFilter,
          search: overrides.search ?? searchText
        }
      });

      setRows(Array.isArray(response?.rows) ? response.rows : []);
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to load price and inventory rows');
    } finally {
      setLoading(false);
      setHasLoadedOnce(true);
    }
  };

  useEffect(() => {
    const preselectSearch = preselectedProductId || preselectedProductName;
    if (preselectSearch) {
      setSearchText(preselectSearch);
      loadRows({ search: preselectSearch, status: statusFilter });
      return;
    }

    loadRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter, preselectedProductId, preselectedProductName]);

  const onSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    loadRows();
  };

  const onStartEdit = (row: PriceInventoryRow) => {
    setEditingProductId(row.productId);
    setFormState({
      listPrice: toNumber(row?.pricing?.listPrice, 0),
      salePrice: toNumber(row?.pricing?.salePrice, 0),
      costPrice: toNumber(row?.pricing?.costPrice, 0),
      taxRate: toNumber(row?.pricing?.taxRate, 0),
      inventory_available_quantity: toNumber(row?.inventory?.inventory_available_quantity ?? row?.inventory?.availableStock, 0),
      availableStock: toNumber(row?.inventory?.inventory_available_quantity ?? row?.inventory?.availableStock, 0),
      inventory_reserved_quantity: toNumber(row?.inventory?.inventory_reserved_quantity ?? row?.inventory?.reservedStock, 0),
      reservedStock: toNumber(row?.inventory?.inventory_reserved_quantity ?? row?.inventory?.reservedStock, 0),
      incomingStock: toNumber(row?.inventory?.incomingStock, 0),
      inventory_reorder_level: toNumber(row?.inventory?.inventory_reorder_level ?? row?.inventory?.reorderLevel, 0),
      reorderLevel: toNumber(row?.inventory?.inventory_reorder_level ?? row?.inventory?.reorderLevel, 0),
      safetyStock: toNumber(row?.inventory?.safetyStock, 0),
      minOrderQty: toNumber(row?.inventory?.minOrderQty, 1),
      maxOrderQty: toNumber(row?.inventory?.maxOrderQty, 0),
      allowBackorder: Boolean(row?.inventory?.allowBackorder),
      status: row?.status || 'inactive'
    });
  };

  useEffect(() => {
    setPreselectHandled(false);
  }, [preselectedProductIds.join('|')]);

  useEffect(() => {
    if (!preselectedProductId || preselectHandled || !hasLoadedOnce || loading) return;

    const matchedRow = rows.find((item) => preselectedProductIds.includes(item.productId));

    if (matchedRow) {
      onStartEdit(matchedRow);
      setPreselectHandled(true);
      return;
    }

    setPreselectHandled(true);
    toast.error('Selected product was not found in price and inventory list');
  }, [preselectedProductId, preselectedProductIds, preselectHandled, hasLoadedOnce, loading, rows]);

  const onCancelEdit = () => {
    setEditingProductId('');
    setFormState(DEFAULT_FORM_STATE);
  };

  const onFieldChange = (key: keyof typeof DEFAULT_FORM_STATE, value: any) => {
    setFormState((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'availableStock') next.inventory_available_quantity = value;
      if (key === 'inventory_available_quantity') next.availableStock = value;
      if (key === 'reservedStock') next.inventory_reserved_quantity = value;
      if (key === 'inventory_reserved_quantity') next.reservedStock = value;
      if (key === 'reorderLevel') next.inventory_reorder_level = value;
      if (key === 'inventory_reorder_level') next.reorderLevel = value;
      return next;
    });
  };

  const onSave = async () => {
    if (!token || !editingProductId) return;

    setSaving(true);
    try {
      await upsertPriceInventoryByProductId({
        token,
        productId: editingProductId,
        payload: {
          pricing: {
            listPrice: toNumber(formState.listPrice, 0),
            salePrice: toNumber(formState.salePrice, 0),
            costPrice: toNumber(formState.costPrice, 0),
            taxRate: toNumber(formState.taxRate, 0)
          },
          inventory: {
            inventory_available_quantity: Math.max(0, Math.trunc(toNumber(formState.availableStock, 0))),
            availableStock: Math.max(0, Math.trunc(toNumber(formState.availableStock, 0))),
            inventory_reserved_quantity: Math.max(0, Math.trunc(toNumber(formState.reservedStock, 0))),
            reservedStock: Math.max(0, Math.trunc(toNumber(formState.reservedStock, 0))),
            incomingStock: Math.max(0, Math.trunc(toNumber(formState.incomingStock, 0))),
            inventory_reorder_level: Math.max(0, Math.trunc(toNumber(formState.reorderLevel, 0))),
            reorderLevel: Math.max(0, Math.trunc(toNumber(formState.reorderLevel, 0))),
            safetyStock: Math.max(0, Math.trunc(toNumber(formState.safetyStock, 0))),
            minOrderQty: Math.max(1, Math.trunc(toNumber(formState.minOrderQty, 1))),
            maxOrderQty: Math.max(0, Math.trunc(toNumber(formState.maxOrderQty, 0))),
            allowBackorder: Boolean(formState.allowBackorder)
          },
          status: formState.status
        }
      });

      toast.success('Price and inventory updated');
      await loadRows();
      onCancelEdit();
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to update row');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="Price and Inventory Management"
        subtitle="Manage product pricing and stock only from this page."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Inventory' }
        ]}
        actions={
          <Button type="button" variant="outline" onClick={() => loadRows()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4 md:p-6">
          <form onSubmit={onSearchSubmit} className="grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by product id or product name"
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="out_of_stock">Out of stock</option>
              <option value="preorder">Preorder</option>
            </select>
            <Button type="submit">Apply</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">No products found for this shop.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-3 font-semibold text-gray-700">Product</th>
                    <th className="text-left p-3 font-semibold text-gray-700">List Price</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Sale Price</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Stock</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Status</th>
                    <th className="text-right p-3 font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.productId} className="border-b last:border-0">
                      <td className="p-3">
                        <p className="font-medium text-gray-900">{row.productName || '-'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{row.productId}</p>
                      </td>
                      <td className="p-3">{toDisplayNumber(row?.pricing?.listPrice)}</td>
                      <td className="p-3">{toDisplayNumber(row?.pricing?.salePrice)}</td>
                      <td className="p-3">{toDisplayNumber(row?.inventory?.inventory_available_quantity ?? row?.inventory?.availableStock)}</td>
                      <td className="p-3">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                          {row.status || 'inactive'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button type="button" variant="outline" size="sm" onClick={() => onStartEdit(row)}>
                          <PencilLine className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {activeRow && (
        <Card>
          <CardContent className="p-4 md:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Edit: {activeRow.productName}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{activeRow.productId}</p>
              </div>
              <Button type="button" variant="outline" onClick={onCancelEdit}>Cancel</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="text-sm text-gray-700">
                List Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.listPrice}
                  onChange={(event) => onFieldChange('listPrice', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Sale Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.salePrice}
                  onChange={(event) => onFieldChange('salePrice', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Cost Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.costPrice}
                  onChange={(event) => onFieldChange('costPrice', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Tax Rate (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formState.taxRate}
                  onChange={(event) => onFieldChange('taxRate', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="text-sm text-gray-700">
                Available Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.availableStock}
                  onChange={(event) => onFieldChange('availableStock', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Reserved Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.reservedStock}
                  onChange={(event) => onFieldChange('reservedStock', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Incoming Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.incomingStock}
                  onChange={(event) => onFieldChange('incomingStock', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Reorder Level
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.reorderLevel}
                  onChange={(event) => onFieldChange('reorderLevel', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="text-sm text-gray-700">
                Safety Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.safetyStock}
                  onChange={(event) => onFieldChange('safetyStock', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Min Order Qty
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formState.minOrderQty}
                  onChange={(event) => onFieldChange('minOrderQty', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Max Order Qty
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.maxOrderQty}
                  onChange={(event) => onFieldChange('maxOrderQty', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Status
                <select
                  value={formState.status}
                  onChange={(event) => onFieldChange('status', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="out_of_stock">Out of stock</option>
                  <option value="preorder">Preorder</option>
                </select>
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={Boolean(formState.allowBackorder)}
                onChange={(event) => onFieldChange('allowBackorder', event.target.checked)}
              />
              Allow Backorder
            </label>

            <div className="flex justify-end">
              <Button type="button" onClick={onSave} disabled={saving}>
                {saving ? <LoadingSpinner size="sm" className="mr-2 text-white" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default InventoryManagementPage;

