import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import ErrorState from '@/components/common/ErrorState';
import EmptyState from '@/components/common/EmptyState';
import { formatCurrency } from '@/utils/formatters';
import { useAuth } from '@/contexts/AuthContext';
import { getServices } from '@/services/serviceService';
import { formatTaxonomyList, normalizeRequiredCategories } from '@/lib/taxonomy';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Briefcase, Calendar, TrendingUp, Star, Users, Award, 
  ArrowRight, ClipboardCheck, Plus
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

const ServicePerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceList, setServiceList] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  const fetchServices = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getServices({ token });
      const raw = Array.isArray(res?.services)
        ? res.services
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
      setServiceList(raw);
    } catch (err: any) {
      console.error('Failed to load services for performance page:', err);
      setError(err?.message || 'Failed to load service performance data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const services = useMemo(() => {
    return serviceList.map((s: any, idx: number) => {
      const id = String(s.service_id || s._id || s.id || `srv_${idx + 1}`);
      const name = String(s.service_name || s.name || s.title || 'Service Offering');
      const itemCategories = normalizeRequiredCategories(s.categories, ['General Service']);
      const price = Number(s.service_price || s.price || s.basePrice || 0);
      const bookingsCount = Number(s.bookingsCount || s.totalBookings || 0);
      const totalRev = Number(s.totalRevenue || bookingsCount * price);
      const rating = Number(s.ratings || s.rating || 5);

      return {
        id,
        name,
        sku: String(s.serviceCode || s.code || id.toUpperCase()),
        categories: itemCategories,
        price,
        quantitySold: bookingsCount,
        totalRevenue: totalRev,
        rating
      };
    });
  }, [serviceList]);

  const stats = useMemo(() => {
    const totalBillings = services.reduce((sum, s) => sum + s.totalRevenue, 0);
    const totalBookings = services.reduce((sum, s) => sum + s.quantitySold, 0);
    const avgRating = services.length > 0 ? services.reduce((sum, s) => sum + s.rating, 0) / services.length : 0;

    return {
      totalBillings,
      totalBookings,
      activeServicesCount: services.length,
      avgRating: Math.round(avgRating * 10) / 10
    };
  }, [services]);

  // Aggregate categories data
  const categoriesChartData = useMemo(() => {
    const map: Record<string, { name: string; bookings: number; billings: number }> = {};
    services.forEach((s) => {
      s.categories.forEach((catName) => {
        if (!map[catName]) {
          map[catName] = { name: catName, bookings: 0, billings: 0 };
        }
        map[catName].bookings += s.quantitySold;
        map[catName].billings += s.totalRevenue;
      });
    });
    return Object.values(map);
  }, [services]);

  const columns = [
    { key: 'name', label: 'Service Name', sortable: true },
    { key: 'sku', label: 'Service Code' },
    {
      key: 'categories',
      label: 'Categories',
      sortable: true,
      render: (row: any) => <span>{formatTaxonomyList(row.categories, 'General Service')}</span>
    },
    { 
      key: 'price', 
      label: 'Unit Pricing', 
      render: (row: any) => <span>{formatCurrency(row.price)}</span>
    },
    { key: 'quantitySold', label: 'Bookings Count', sortable: true },
    { 
      key: 'totalRevenue', 
      label: 'Total Billings', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalRevenue)}</span>
    },
    { 
      key: 'rating', 
      label: 'CSAT Rating', 
      render: (row: any) => (
        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
          {row.rating}
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
        </span>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Service Performance Hub"
        subtitle="Track service contracts, schedule bookings velocity, check categories distributions, and monitor customer reviews ratings."
        onRefresh={fetchServices}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="rounded-xl">
            <Link to="/seller/services/add" className="inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Service
            </Link>
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchServices} retrying={loading} compact />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Billings"
          value={formatCurrency(stats.totalBillings)}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="All-time service billing invoices"
        />
        <MetricCard
          label="Bookings Fulfilled"
          value={stats.totalBookings.toLocaleString()}
          icon={Calendar}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Completed appointments and tasks"
        />
        <MetricCard
          label="Active Services"
          value={stats.activeServicesCount}
          icon={Briefcase}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Published packages in storefront"
        />
        <MetricCard
          label="Avg Rating (CSAT)"
          value={stats.avgRating > 0 ? `${stats.avgRating} / 5.0` : 'N/A'}
          icon={Star}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Client feedback satisfaction score"
        />
      </div>

      {/* Sub-routes Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/seller/analytics/services/completion"
          className="group rounded-2xl border border-border bg-card p-5 shadow-sm hover:shadow-md hover:border-primary/40 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2 w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition duration-300">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-bold text-foreground text-sm mt-3">Completion & Cancellation</h3>
            <p className="text-xs text-muted-foreground">Track fulfillment velocity and reason breakdowns.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-emerald-600 transition group-hover:translate-x-1" aria-hidden="true" />
        </Link>

        <Link
          to="/seller/analytics/services/retention"
          className="group rounded-2xl border border-border bg-card p-5 shadow-sm hover:shadow-md hover:border-primary/40 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2 w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition duration-300">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-bold text-foreground text-sm mt-3">Client Retention Cohorts</h3>
            <p className="text-xs text-muted-foreground">Measure client loyalty, re-bookings, and customer lifetime spend.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-indigo-600 transition group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Billings Distribution by Categories</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Total revenue collected grouped by service sectors.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            {categoriesChartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Briefcase className="w-8 h-8 mb-2 stroke-1" />
                No service billing records found.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoriesChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(value: any) => [formatCurrency(Number(value)), 'Billings']} />
                  <Bar dataKey="billings" fill="#6366f1" radius={[6, 6, 0, 0]}>
                    {categoriesChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bookings by Categories</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Volume of fulfilled service appointments grouped by categories.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            {categoriesChartData.length === 0 || categoriesChartData.every((c) => c.bookings === 0) ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Calendar className="w-8 h-8 mb-2 stroke-1" />
                No bookings recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoriesChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="bookings"
                  >
                    {categoriesChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [`${value} bookings`, 'Bookings']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Services Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Service Performance Directory</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Comprehensive breakdown of active service offerings, pricing, and ratings.</p>
        </CardHeader>
        <CardContent>
          {services.length === 0 && !loading ? (
            <EmptyState
              icon={Briefcase}
              title="No service offerings found"
              description="Add services to your catalog to track service billings and booking performance."
              compact
            />
          ) : (
            <DataTable
              columns={columns}
              data={services}
              loading={loading}
              pagination={{
                page,
                limit: 5,
                total: services.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ServicePerformancePage;
