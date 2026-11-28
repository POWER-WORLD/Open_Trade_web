import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { useAuth } from '@/contexts/AuthContext';
import { getPriceInventoryRows } from '@/services/priceInventoryManagementService';
import { getProducts } from '@/services/productService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Warehouse, ArrowDownToLine, ArrowUpFromLine, Layers, AlertTriangle, RefreshCw, Plus
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface RestockRow {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minThreshold: number;
  recommendedOrder: number;
}

const ProductMovementPage: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const shop_id = currentUser?.shop_id;

  const [loading, setLoading] = useState(false);
  const [inventoryRows, setInventoryRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  const fetchInventory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      if (shop_id) {
        const res = await getPriceInventoryRows({ token, searchParams: { shop_id } }).catch(() => null);
        const rows = Array.isArray(res?.rows) ? res.rows : Array.isArray(res?.data) ? res.data : null;
        if (rows) {
          setInventoryRows(rows);
          return;
        }
      }
      // Fallback to getProducts
      const prodRes = await getProducts({ token }).catch(() => null);
      const rawProducts = Array.isArray(prodRes?.products) ? prodRes.products : Array.isArray(prodRes?.data) ? prodRes.data : [];
      setInventoryRows(
        rawProducts.map((p: any) => ({
          product_id: p.product_id || p._id || p.id,
          product_name: p.product_name || 'Product',
          sku: p.sku || p.product_id,
          inventory: {
            inventory_available_quantity: Number(p.stock_quantity ?? p.inventory?.inventory_available_quantity ?? 0),
            inventory_reorder_level: Number(p.reorder_level ?? p.inventory?.inventory_reorder_level ?? 10)
          }
        }))
      );
    } catch (err) {
      console.error('Failed to load inventory movement:', err);
    } finally {
      setLoading(false);
    }
  }, [token, shop_id]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Derive replenishment planner items from real inventory rows
  const restockItems: RestockRow[] = useMemo(() => {
    return inventoryRows
      .map((row: any, idx: number) => {
        const current = Number(row.inventory?.inventory_available_quantity ?? 0);
        const min = Number(row.inventory?.inventory_reorder_level ?? 10);
        const rec = Math.max(0, min * 2 - current);

        return {
          id: String(row.product_id || `inv_${idx + 1}`),
          name: String(row.product_name || 'Catalog Product'),
          sku: String(row.sku || row.product_id || `SKU-${idx + 1}`),
          currentStock: current,
          minThreshold: min,
          recommendedOrder: rec
        };
      })
      .filter((item) => item.currentStock <= item.minThreshold);
  }, [inventoryRows]);

  const stats = useMemo(() => {
    const totalInventoryCount = inventoryRows.reduce(
      (sum, row) => sum + Number(row.inventory?.inventory_available_quantity || 0),
      0
    );
    const lowStockCount = restockItems.length;

    return {
      totalStock: totalInventoryCount,
      lowStockAlerts: lowStockCount,
      activeTrackedSkus: inventoryRows.length
    };
  }, [inventoryRows, restockItems]);

  const columns = [
    { key: 'name', label: 'Product Name', sortable: true },
    { key: 'sku', label: 'SKU' },
    { 
      key: 'currentStock', 
      label: 'Current Stock', 
      sortable: true,
      render: (row: any) => (
        <span className={`font-semibold ${row.currentStock === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
          {row.currentStock} units
        </span>
      )
    },
    { key: 'minThreshold', label: 'Min Threshold' },
    { 
      key: 'recommendedOrder', 
      label: 'Recommended Reorder',
      render: (row: any) => (
        <span className="font-semibold text-slate-800">+{row.recommendedOrder} units</span>
      )
    },
    { 
      key: 'actions', 
      label: 'Actions',
      render: (row: any) => (
        <Link to="/seller/inventory/management">
          <button 
            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-semibold transition"
          >
            Manage Stock
          </button>
        </Link>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Inventory Movement"
        subtitle="Analyze stock health, track inventory levels versus replenishment schedules, and manage restock alerts."
        badgeText="Logistics & Warehousing"
        badgeIcon={<Warehouse className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/products' },
          { label: 'Inventory Movement' }
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={fetchInventory}
              variant="outline"
              disabled={loading}
              className="cursor-pointer flex items-center gap-1.5 rounded-xl border-slate-200"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/seller/inventory/management">
              <Button className="cursor-pointer bg-slate-950 hover:bg-slate-800 text-white rounded-xl flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                Inventory Stock
              </Button>
            </Link>
          </div>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          label="Total Available Inventory"
          value={stats.totalStock.toLocaleString()}
          icon={Warehouse}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Total units stocked in warehouse"
        />
        <MetricCard
          label="Tracked Catalog SKUs"
          value={stats.activeTrackedSkus}
          icon={Layers}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Products with active stock tracking"
        />
        <MetricCard
          label="Items Below Threshold"
          value={stats.lowStockAlerts}
          icon={AlertTriangle}
          colorClass={stats.lowStockAlerts > 0 ? "bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60" : "bg-slate-50 border-slate-100"}
          helper="Products requiring replenishment"
        />
      </div>

      {/* Restock Planner Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Replenishment Action Planner</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Live alerts for catalog items operating below configured safety thresholds.</p>
          </div>
          <Link to="/seller/inventory/management" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
            Open Inventory Manager →
          </Link>
        </CardHeader>
        <CardContent>
          {restockItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              <Warehouse className="w-8 h-8 mx-auto mb-2 stroke-1 text-emerald-500" />
              All inventory levels are healthy and within required thresholds.
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={restockItems}
              pagination={{
                page,
                limit: 10,
                total: restockItems.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductMovementPage;
