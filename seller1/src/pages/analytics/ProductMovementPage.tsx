import React, { useState, useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { 
  getInventoryMovement, getRestockPlanner 
} from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Warehouse, ArrowDownToLine, ArrowUpFromLine, Layers, AlertTriangle, AlertCircle 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const ProductMovementPage: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');

  const movementData = useMemo(() => {
    return getInventoryMovement(timeframe);
  }, [timeframe]);

  const restockItems = useMemo(() => {
    return getRestockPlanner();
  }, []);

  const stats = useMemo(() => {
    const totalSold = movementData.reduce((sum, item) => sum + item.sold, 0);
    const totalRestocked = movementData.reduce((sum, item) => sum + item.restocked, 0);
    return {
      totalSold,
      totalRestocked,
      turnRate: 6.4,
      daysRemaining: 21
    };
  }, [movementData]);

  const columns = [
    { key: 'name', label: 'Product Name', sortable: true },
    { key: 'sku', label: 'SKU' },
    { 
      key: 'currentStock', 
      label: 'Current Stock', 
      sortable: true,
      render: (row: any) => (
        <span className="font-semibold text-rose-600">{row.currentStock} units</span>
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
      key: 'supplierLeadTimeDays', 
      label: 'Supplier Lead Time', 
      render: (row: any) => <span>{row.supplierLeadTimeDays} days</span>
    },
    { 
      key: 'actions', 
      label: 'Actions',
      render: (row: any) => (
        <button 
          onClick={() => alert(`Purchase order request sent for ${row.recommendedOrder} units of ${row.name}`)}
          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-semibold transition"
        >
          Quick Order
        </button>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Inventory Movement"
        subtitle="Analyze stock turns, track sales velocity versus inventory restocking schedules, and auto-plan product replenishments."
        badgeText="Logistics & Warehousing"
        badgeIcon={<Warehouse className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/products' },
          { label: 'Inventory Movement' }
        ]}
      />

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Units Sold"
          value={stats.totalSold.toLocaleString()}
          icon={ArrowUpFromLine}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Outflow volume for this period"
        />
        <MetricCard
          label="Total Units Restocked"
          value={stats.totalRestocked.toLocaleString()}
          icon={ArrowDownToLine}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Inflow volume for this period"
        />
        <MetricCard
          label="Inventory Turn Rate"
          value={`${stats.turnRate}x`}
          icon={Layers}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Frequency of stock depletion"
        />
        <MetricCard
          label="Days of Inventory Remaining"
          value={`${stats.daysRemaining} Days`}
          icon={Warehouse}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Stock runout threshold buffer"
        />
      </div>

      {/* Movement Trend Chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle>Inflow vs Outflow Timeline</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Cross-referencing incoming restocks with daily item orders.</p>
          </div>
          
          <div className="flex bg-slate-100 p-0.5 rounded-lg border">
            {(['7d', '30d', '90d'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1 rounded-md text-[10px] font-semibold transition ${
                  timeframe === t ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'
                }`}
              >
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={movementData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRestocked" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorSold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Area type="monotone" dataKey="restocked" name="Units Restocked" stroke="#10b981" fillOpacity={1} fill="url(#colorRestocked)" strokeWidth={2} />
              <Area type="monotone" dataKey="sold" name="Units Sold" stroke="#6366f1" fillOpacity={1} fill="url(#colorSold)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Restock Planner Table */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-3 pb-4">
          <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <CardTitle>Restock Planner & Low-Stock Alerts</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Products currently cataloged below safe levels. Action replenishment immediately.</p>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={restockItems}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductMovementPage;
