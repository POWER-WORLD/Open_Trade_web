import React, { useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { getLoyalClients } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Users, UserCheck, Heart, Award, TrendingUp, Sparkles 
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency } from '@/utils/formatters';

const RETENTION_COLORS = ['#10b981', '#6366f1'];

const ServiceRetentionPage: React.FC = () => {
  const clients = useMemo(() => getLoyalClients(), []);

  // Client split data
  const clientSplitData = [
    { name: 'Returning Clients', value: 64.8 },
    { name: 'New Clients', value: 35.2 }
  ];

  // Monthly retention cohort trends
  const cohortData = [
    { month: 'Jan', rate: 84 },
    { month: 'Feb', rate: 82 },
    { month: 'Mar', rate: 86 },
    { month: 'Apr', rate: 89 },
    { month: 'May', rate: 91 },
    { month: 'Jun', rate: 93 }
  ];

  const columns = [
    { key: 'name', label: 'Client Name', sortable: true },
    { 
      key: 'contact', 
      label: 'Contact Info',
      render: (row: any) => (
        <div className="flex flex-col text-xs text-slate-500">
          <span>{row.email}</span>
          <span>{row.phone}</span>
        </div>
      )
    },
    { key: 'totalBookings', label: 'Total Bookings', sortable: true },
    { 
      key: 'totalSpent', 
      label: 'Lifetime Spend', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalSpent)}</span>
    },
    { key: 'lastBookingDate', label: 'Last Booking' },
    { 
      key: 'retentionScore', 
      label: 'Loyalty Score', 
      sortable: true,
      render: (row: any) => {
        let badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (row.retentionScore < 85) badgeStyle = 'bg-indigo-50 text-indigo-700 border-indigo-200';
        return (
          <div className="flex items-center gap-2">
            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}>
              {row.retentionScore}%
            </span>
          </div>
        );
      }
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Client Retention"
        subtitle="Audit repeat client return rates, evaluate client lifetime values (LTV), and target loyal accounts with reward coupons."
        badgeText="Customer Loyalty Cohorts"
        badgeIcon={<Heart className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/services' },
          { label: 'Client Retention' }
        ]}
      />

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Repeat Client Rate"
          value="64.8%"
          icon={UserCheck}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Returning client bookings ratio"
        />
        <MetricCard
          label="Avg Client Lifetime Value (LTV)"
          value="$425.00"
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Revenue expected per customer"
        />
        <MetricCard
          label="Active Loyalty Members"
          value="142 Clients"
          icon={Users}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Clients with 5+ completed bookings"
        />
        <MetricCard
          label="Net Promoter Score (NPS)"
          value="74"
          icon={Sparkles}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="User recommendation index"
        />
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Retention Cohort Bar Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Cohort Retention Rate (%)</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Percentage of clients booking repeat jobs over continuous 6-month timelines.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohortData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(value: any) => [`${value}%`, 'Retention Rate']} />
                <Bar dataKey="rate" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Client mix Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Client Mix Breakdown</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Ratio of new clients versus repeat accounts.</p>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col items-center justify-center">
            <div className="w-full h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={clientSplitData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {clientSplitData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={RETENTION_COLORS[index % RETENTION_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [`${value}%`, 'Share']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Loyal Clients Table */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2.5 pb-4">
          <Award className="w-5 h-5 text-indigo-600 animate-pulse" />
          <div>
            <CardTitle>Loyal Customer Registry</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Registry of highest-LTV repeat clients. Reward them with promotional offerings to keep them returning.</p>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={clients}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiceRetentionPage;
