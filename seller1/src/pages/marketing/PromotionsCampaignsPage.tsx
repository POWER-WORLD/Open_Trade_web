import React, { useEffect, useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Tag, TrendingUp, Users, DollarSign, Calendar, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';

const PromotionsCampaignsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);

  // Mock campaign analytics data
  const stats = {
    totalRedemptions: 184,
    conversionRate: 12.8,
    totalSalesGenerated: 48950,
    totalDiscountsGiven: 6850
  };

  const chartData = [
    { name: 'Mon', redemptions: 12, sales: 3400 },
    { name: 'Tue', redemptions: 19, sales: 4800 },
    { name: 'Wed', redemptions: 15, sales: 3900 },
    { name: 'Thu', redemptions: 28, sales: 7200 },
    { name: 'Fri', redemptions: 34, sales: 8900 },
    { name: 'Sat', redemptions: 45, sales: 11200 },
    { name: 'Sun', redemptions: 31, sales: 9550 }
  ];

  const campaignsTable = [
    { id: 1, name: 'Summer Kickoff', code: 'SUMMER20', type: 'Percentage', usage: '84/100', revenue: 22400, status: 'Active' },
    { id: 2, name: 'First Time Buyers', code: 'WELCOME10', type: 'Percentage', usage: '56/Unlimited', revenue: 14800, status: 'Active' },
    { id: 3, name: 'Weekend Clearance', code: 'FLAT500', type: 'Flat Amount', usage: '28/50', revenue: 8900, status: 'Active' },
    { id: 4, name: 'Old Stock Promo', code: 'CLEAR30', type: 'Percentage', usage: '16/20', revenue: 2850, status: 'Expired' }
  ];

  const columns = [
    { key: 'name', label: 'Campaign Name' },
    {
      key: 'code',
      label: 'Promo Code',
      render: (row: any) => (
        <span className="font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded px-2 py-0.5 text-xs">
          {row.code}
        </span>
      )
    },
    { key: 'type', label: 'Discount Format' },
    { key: 'usage', label: 'Redemption Count' },
    {
      key: 'revenue',
      label: 'Revenue Driven',
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.revenue)}</span>
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => (
        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${
          row.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'
        }`}>
          {row.status}
        </span>
      )
    }
  ];

  const refreshAnalytics = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 600);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Promotions Campaigns"
        subtitle="Track key marketing performance metrics, conversion stats, and total sales driven by your coupon offers."
        badgeText="Campaign Conversion Dashboard"
        badgeIcon={<TrendingUp className="h-3.5 w-3.5" />}
        actions={
          <Button onClick={refreshAnalytics} variant="outline" className="cursor-pointer flex items-center gap-1.5 rounded-xl border-slate-200">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
        }
      />

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Promo Redemptions"
          value={stats.totalRedemptions}
          icon={Users}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="+14.3% vs last week"
        />
        <MetricCard
          label="Campaign Conversion"
          value={`${stats.conversionRate}%`}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-purple-50/50 to-purple-100/50 border-purple-200/60"
          helper="Average cart conversion"
        />
        <MetricCard
          label="Revenue Generated"
          value={formatCurrency(stats.totalSalesGenerated)}
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Driven by coupon checkouts"
        />
        <MetricCard
          label="Discounts Distributed"
          value={formatCurrency(stats.totalDiscountsGiven)}
          icon={Tag}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Total marketing cost"
        />
      </div>

      {/* Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart for Redemptions */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Promo Redemptions</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Timeline showing total coupon uses over the past week.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Line type="monotone" dataKey="redemptions" stroke="#6366f1" strokeWidth={2.5} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Bar Chart for Driven Revenue */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Attributed to Deals</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Gross sales driven by promotional offers in INR.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }} formatter={(val) => [formatCurrency(Number(val)), 'Sales']} />
                <Bar dataKey="sales" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active & Legacy Campaigns Summary</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Detailed list of discount campaigns and corresponding metrics.</p>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={campaignsTable}
            pagination={{
              page: 1,
              limit: 5,
              total: campaignsTable.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default PromotionsCampaignsPage;
