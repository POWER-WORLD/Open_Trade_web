import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';
import { getBestsellersData } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Package, ShoppingCart, AlertTriangle, TrendingUp, BarChart3, 
  ArrowRight, Award, Compass, RefreshCw
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

const ProductPerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const products = useMemo(() => getBestsellersData(false), []);

  const stats = useMemo(() => {
    const totalRev = products.reduce((sum, p) => sum + p.totalRevenue, 0);
    const totalSold = products.reduce((sum, p) => sum + p.quantitySold, 0);
    const lowStock = products.filter(p => p.stockStatus === 'Low Stock').length;
    const outOfStock = products.filter(p => p.stockStatus === 'Out of Stock').length;

    return {
      totalRev,
      totalSold,
      lowStockCount: lowStock + outOfStock,
      totalSKUs: products.length
    };
  }, [products]);

  // Aggregate category data for charts
  const categoryChartData = useMemo(() => {
    const map: Record<string, { name: string, sales: number, revenue: number }> = {};
    products.forEach(p => {
      if (!map[p.category]) {
        map[p.category] = { name: p.category, sales: 0, revenue: 0 };
      }
      map[p.category].sales += p.quantitySold;
      map[p.category].revenue += p.totalRevenue;
    });
    return Object.values(map);
  }, [products]);

  const columns = [
    { key: 'name', label: 'Product Name', sortable: true },
    { key: 'sku', label: 'SKU' },
    { key: 'category', label: 'Category', sortable: true },
    { 
      key: 'price', 
      label: 'Price', 
      render: (row: any) => <span>{formatCurrency(row.price)}</span>
    },
    { key: 'quantitySold', label: 'Units Sold', sortable: true },
    { 
      key: 'totalRevenue', 
      label: 'Total Revenue', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalRevenue)}</span>
    },
    { 
      key: 'stockStatus', 
      label: 'Status',
      render: (row: any) => {
        let badgeStyle = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
        if (row.stockStatus === 'Low Stock') badgeStyle = 'bg-amber-50 text-amber-700 border border-amber-200';
        if (row.stockStatus === 'Out of Stock') badgeStyle = 'bg-rose-50 text-rose-700 border border-rose-200';
        return <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${badgeStyle}`}>{row.stockStatus}</span>;
      }
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Product Performance Hub"
        subtitle="Review physical inventory movement, monitor SKU health and catalog trends, and drill down into checkout conversion levels."
        badgeText="Catalog Analytics"
        badgeIcon={<Package className="h-3.5 w-3.5" />}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Catalog Revenue"
          value={formatCurrency(stats.totalRev)}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="All-time earnings from listed items"
        />
        <MetricCard
          label="Units Sold"
          value={stats.totalSold.toLocaleString()}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Total physical item quantities moved"
        />
        <MetricCard
          label="Active SKU Listings"
          value={stats.totalSKUs}
          icon={Package}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Items active in seller storefront"
        />
        <MetricCard
          label="Restock Alerts"
          value={stats.lowStockCount}
          icon={AlertTriangle}
          colorClass={stats.lowStockCount > 0 ? "bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60" : "bg-slate-50 border-slate-100"}
          helper="Items running low or out of stock"
        />
      </div>

      {/* Sub-feature Routing Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div 
          onClick={() => navigate('/seller/analytics/products/bestsellers')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2 w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition duration-300">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm mt-3">Best Sellers</h3>
            <p className="text-xs text-slate-500">View rankings of highest-grossing products.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition group-hover:translate-x-1" />
        </div>

        <div 
          onClick={() => navigate('/seller/analytics/products/movement')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2 w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition duration-300">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm mt-3">Inventory Movement</h3>
            <p className="text-xs text-slate-500">Track replenishment planners and logistics.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 transition group-hover:translate-x-1" />
        </div>

        <div 
          onClick={() => navigate('/seller/analytics/products/cart')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2 w-9 h-9 rounded-lg bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition duration-300">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm mt-3">Abandoned Carts</h3>
            <p className="text-xs text-slate-500">Analyze checkout leaks and recovery runs.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-rose-600 transition group-hover:translate-x-1" />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Sales Distribution by Category</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Total revenue collected grouped by shop divisions.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(value: any) => [formatCurrency(value), 'Revenue']} />
                <Bar dataKey="revenue" fill="#6366f1" radius={[6, 6, 0, 0]}>
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Units Sold by Category</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Quantity of items purchased grouped by category.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="sales"
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${value} units`, 'Quantity Sold']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Catalog Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Catalog Performance Log</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Comprehensive breakdown of sales stats, stock levels, and ratings for all products.</p>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={products}
            pagination={{
              page: 1,
              limit: 5,
              total: products.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductPerformancePage;
