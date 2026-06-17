import React, { useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { getCancellationsData } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  ClipboardCheck, Clock, XCircle, RefreshCw, AlertCircle, TrendingUp
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency } from '@/utils/formatters';

const REASON_COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#10b981', '#6366f1'];

const ServiceCompletionPage: React.FC = () => {
  const cancellations = useMemo(() => getCancellationsData(), []);

  // Performance timeline mock data
  const completionTimeline = [
    { date: 'Mon', completed: 14, cancelled: 1, rescheduled: 0 },
    { date: 'Tue', completed: 18, cancelled: 0, rescheduled: 1 },
    { date: 'Wed', completed: 12, cancelled: 2, rescheduled: 0 },
    { date: 'Thu', completed: 15, cancelled: 0, rescheduled: 2 },
    { date: 'Fri', completed: 22, cancelled: 1, rescheduled: 1 },
    { date: 'Sat', completed: 25, cancelled: 1, rescheduled: 0 },
    { date: 'Sun', completed: 10, cancelled: 0, rescheduled: 1 }
  ];

  // Cancellation reasons
  const reasonData = [
    { name: 'Schedule Conflict', value: 45 },
    { name: 'Provider Delay', value: 15 },
    { name: 'Client Emergency', value: 20 },
    { name: 'Incorrect Booking', value: 10 },
    { name: 'Weather / Force Majeure', value: 10 }
  ];

  const columns = [
    { key: 'id', label: 'Booking ID' },
    { key: 'clientName', label: 'Client Name', sortable: true },
    { key: 'serviceName', label: 'Service Booked', sortable: true },
    { key: 'date', label: 'Logged Date', sortable: true },
    { 
      key: 'status', 
      label: 'Fulfillment State',
      render: (row: any) => {
        let badge = 'bg-rose-50 text-rose-700 border-rose-200';
        if (row.status === 'Rescheduled') badge = 'bg-amber-50 text-amber-700 border-amber-200';
        return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge}`}>{row.status}</span>;
      }
    },
    { key: 'reason', label: 'Reason Detail', render: (row: any) => <span className="text-slate-600 italic">"{row.reason}"</span> },
    { 
      key: 'refundAmount', 
      label: 'Refund Managed', 
      render: (row: any) => <span>{row.refundAmount > 0 ? formatCurrency(row.refundAmount) : '—'}</span>
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Job Completion Rate"
        subtitle="Review bookings fulfillment metrics, analyze on-time arrival percentages, and investigate scheduling conflict histories."
        badgeText="Job Operations Audit"
        badgeIcon={<ClipboardCheck className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/services' },
          { label: 'Job Completion' }
        ]}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="On-Time Arrival Rate"
          value="96.2%"
          icon={Clock}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Appointments started as scheduled"
        />
        <MetricCard
          label="Job Completion Rate"
          value="91.5%"
          icon={ClipboardCheck}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Successfully finished tasks"
        />
        <MetricCard
          label="Booking Cancellation Rate"
          value="5.3%"
          icon={XCircle}
          colorClass="bg-gradient-to-br from-rose-50/50 to-rose-100/50 border-rose-200/60"
          helper="Contracts aborted before execution"
        />
        <MetricCard
          label="Rescheduling Frequency"
          value="3.2%"
          icon={RefreshCw}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Jobs shifted to alternate dates"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Fulfillment Line Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Weekly Bookings Fulfillment Trend</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Comparison of daily completed, cancelled, and rescheduled service slots.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={completionTimeline}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Line type="monotone" dataKey="completed" name="Completed" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="cancelled" name="Cancelled" stroke="#ef4444" strokeWidth={2} />
                <Line type="monotone" dataKey="rescheduled" name="Rescheduled" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Cancellation Drivers Donut Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cancellation Drivers</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Primary reasons cited by customers for appointment cancellations.</p>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col items-center justify-center">
            <div className="w-full h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reasonData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {reasonData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={REASON_COLORS[index % REASON_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [`${value}%`, 'Percentage']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full mt-2 grid grid-cols-2 gap-1.5 px-2 max-h-[80px] overflow-y-auto">
              {reasonData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: REASON_COLORS[index % REASON_COLORS.length] }} />
                  <span className="text-[10px] font-medium text-slate-600 truncate" title={item.name}>{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cancellations Log Table */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2.5 pb-4">
          <AlertCircle className="w-5 h-5 text-rose-500" />
          <div>
            <CardTitle>Scheduling Conflict Audit Log</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Detailed registry of cancellations and rescheduled customer appointments for review and refunds.</p>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={cancellations}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiceCompletionPage;
