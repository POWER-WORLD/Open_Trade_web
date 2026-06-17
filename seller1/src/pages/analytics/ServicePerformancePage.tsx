import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';
import { getBestsellersData } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Briefcase, Calendar, TrendingUp, Star, Users, Award, 
  Clock, ArrowRight, ClipboardCheck
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

const ServicePerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const services = useMemo(() => getBestsellersData(true), []);

  const stats = useMemo(() => {
    const totalBillings = services.reduce((sum, s) => sum + s.totalRevenue, 0);
    const totalBookings = services.reduce((sum, s) => sum + s.quantitySold, 0);
    const avgRating = services.reduce((sum, s) => sum + s.rating, 0) / services.length;

    return {
      totalBillings,
      totalBookings,
      activeServicesCount: services.length,
      avgRating: Math.round(avgRating * 10) / 10
    };
  }, [services]);

  // Aggregate category data
  const categoryChartData = useMemo(() => {
    const map: Record<string, { name: string, bookings: number, billings: number }> = {};
    services.forEach(s => {
      if (!map[s.category]) {
        map[s.category] = { name: s.category, bookings: 0, billings: 0 };
      }
      map[s.category].bookings += s.quantitySold;
      map[s.category].billings += s.totalRevenue;
    });
    return Object.values(map);
  }, [services]);

  const columns = [
    { key: 'name', label: 'Service Name', sortable: true },
    { key: 'sku', label: 'Service Code' },
    { key: 'category', label: 'Category', sortable: true },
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
        subtitle="Track service contracts, schedule bookings velocity, check category distributions, and monitor customer reviews ratings."
        badgeText="Services Operations Hub"
        badgeIcon={<Briefcase className="h-3.5 w-3.5" />}
      />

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
          helper="Total schedules completed"
        />
        <MetricCard
          label="Active Service Packages"
          value={stats.activeServicesCount}
          icon={Briefcase}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Offerings live in service book"
        />
        <MetricCard
          label="Average Client Rating"
          value={`${stats.avgRating} / 5.0`}
          icon={Star}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Client feedback average"
        />
      </div>

      {/* Sub-menu Direct Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div 
          onClick={() => navigate('/seller/analytics/services/completion')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2.5 w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition duration-300">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm mt-3">Job Completion Rates</h3>
            <p className="text-xs text-slate-500">Track on-time arrivals, completions, and scheduling conflicts.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition group-hover:translate-x-1" />
        </div>

        <div 
          onClick={() => navigate('/seller/analytics/services/retention')}
          className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition duration-300 flex items-center justify-between"
        >
          <div className="space-y-1">
            <div className="p-2.5 w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition duration-300">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm mt-3">Client Retention Cohorts</h3>
            <p className="text-xs text-slate-500">Analyze repeat customer return ratios and client lifetime value.</p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 transition group-hover:translate-x-1" />
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Billings by Service Area</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Invoice earnings collected grouped by service sectors.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(value: any) => [formatCurrency(value), 'Billings']} />
                <Bar dataKey="billings" fill="#6366f1" radius={[6, 6, 0, 0]}>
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
            <CardTitle>Bookings Count by Category</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Total scheduled slots grouped by service categories.</p>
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
                  dataKey="bookings"
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${value} bookings`, 'Bookings']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Services Table */}
      <Card>
        <CardHeader>
          <CardTitle>Catalog Performance Log</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Detailed analysis of booking volumes, listing pricing, and user ratings for all services.</p>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={services}
            pagination={{
              page: 1,
              limit: 5,
              total: services.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ServicePerformancePage;
