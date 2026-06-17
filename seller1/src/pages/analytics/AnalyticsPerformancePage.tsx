import React, { useState, useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { getPerformanceMetrics } from '@/utils/analyticsMockData';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Activity, Users, Award, DollarSign, ArrowUpRight, ArrowDownRight, Compass, MousePointerClick
} from 'lucide-react';

const AnalyticsPerformancePage: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');
  
  const performanceData = useMemo(() => {
    return getPerformanceMetrics(timeframe);
  }, [timeframe]);

  // Overall performance calculations
  const summary = useMemo(() => {
    if (performanceData.length === 0) return { avgConversion: 0, totalVisitors: 0, avgCac: 0, avgCsat: 0 };
    const totalVisitors = performanceData.reduce((sum, item) => sum + item.visitors, 0);
    const avgConversion = performanceData.reduce((sum, item) => sum + item.conversionRate, 0) / performanceData.length;
    const avgCac = performanceData.reduce((sum, item) => sum + item.cac, 0) / performanceData.length;
    const avgCsat = performanceData.reduce((sum, item) => sum + item.satisfaction, 0) / performanceData.length;

    return {
      totalVisitors,
      avgConversion: Math.round(avgConversion * 100) / 100,
      avgCac: Math.round(avgCac * 100) / 100,
      avgCsat: Math.round(avgCsat * 10) / 10
    };
  }, [performanceData]);

  // Channel Acquisition Distribution
  const channelData = [
    { channel: 'Search Engine', visitors: 14200, conversion: 2.8, color: '#6366f1' },
    { channel: 'Social Media', visitors: 9800, conversion: 3.4, color: '#3b82f6' },
    { channel: 'Direct Traffic', visitors: 7100, conversion: 4.1, color: '#10b981' },
    { channel: 'Referral sites', visitors: 4500, conversion: 1.9, color: '#f59e0b' },
    { channel: 'Email Campaign', visitors: 3200, conversion: 5.6, color: '#ec4899' }
  ];

  const columns = [
    { key: 'date', label: 'Date', sortable: true },
    { 
      key: 'visitors', 
      label: 'Unique Visitors', 
      sortable: true,
      render: (row: any) => <span>{row.visitors.toLocaleString()}</span>
    },
    { 
      key: 'conversionRate', 
      label: 'Shop Conversion Rate', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-800">{row.conversionRate}%</span>
    },
    { 
      key: 'cac', 
      label: 'Acquisition Cost (CAC)', 
      sortable: true,
      render: (row: any) => <span>${row.cac.toFixed(2)}</span>
    },
    { 
      key: 'satisfaction', 
      label: 'Satisfaction (CSAT)', 
      sortable: true,
      render: (row: any) => (
        <div className="flex items-center gap-1">
          <span className="font-medium text-slate-900">{row.satisfaction}</span>
          <span className="text-amber-400">★</span>
        </div>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Performance Metrics"
        subtitle="Analyze digital storefront conversions, unique visitor traffic sources, customer satisfaction scores, and customer acquisition costs."
        badgeText="Fulfillment & Operations KPIs"
        badgeIcon={<Activity className="h-3.5 w-3.5" />}
        actions={
          <div className="flex bg-white/70 p-1 rounded-xl border border-slate-200 backdrop-blur">
            {(['7d', '30d', '90d'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  timeframe === t 
                    ? 'bg-slate-950 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {t === '7d' ? '7 Days' : t === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>
        }
      />

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Avg Conversion Rate"
          value={`${summary.avgConversion}%`}
          icon={MousePointerClick}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="+0.4% vs last period"
        />
        <MetricCard
          label="Total Visitors"
          value={summary.totalVisitors.toLocaleString()}
          icon={Users}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="+8.7% vs last period"
        />
        <MetricCard
          label="Acquisition Cost (CAC)"
          value={`$${summary.avgCac}`}
          icon={DollarSign}
          colorClass="bg-gradient-to-br from-rose-50/50 to-rose-100/50 border-rose-200/60"
          helper="-3.2% vs last period"
        />
        <MetricCard
          label="Customer Rating (CSAT)"
          value={`${summary.avgCsat} / 5.0`}
          icon={Award}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="+0.1 vs last period"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visitors vs Conversion Line Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Conversion Rate & Visitors Timeline</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Cross-referencing unique page hits with purchasing actions.</p>
          </CardHeader>
          <CardContent className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#6366f1" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}%`} />
                <YAxis yAxisId="right" orientation="right" stroke="#0ea5e9" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}`} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Line yAxisId="left" type="monotone" dataKey="conversionRate" name="Conversion Rate" stroke="#6366f1" strokeWidth={2.5} activeDot={{ r: 6 }} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="visitors" name="Unique Visitors" stroke="#0ea5e9" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Traffic Channels Radar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Traffic Channels</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Visitor acquisition and conversion per channel.</p>
          </CardHeader>
          <CardContent className="h-[320px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={channelData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="channel" stroke="#64748b" fontSize={10} />
                <PolarRadiusAxis stroke="#cbd5e1" fontSize={9} />
                <Radar name="Visitors" dataKey="visitors" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabular Performance Indicators */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Optimization Log</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Granular log of visitor sessions, conversion success, and daily support ratings.</p>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={performanceData}
            pagination={{
              page: 1,
              limit: 8,
              total: performanceData.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsPerformancePage;
