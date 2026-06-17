import React, { useMemo, useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { getAbandonedCarts } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  ShoppingCart, RefreshCw, Mail, CheckCircle2, AlertTriangle, ArrowUpRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { formatCurrency } from '@/utils/formatters';
import { toast } from 'react-hot-toast';

const FUNNEL_COLORS = ['#3b82f6', '#6366f1', '#a855f7', '#ec4899'];

const ProductCartPage: React.FC = () => {
  const [carts, setCarts] = useState(useMemo(() => getAbandonedCarts(), []));

  // Simulated metrics
  const stats = useMemo(() => {
    const totalAbandonedValue = carts.reduce((sum, c) => sum + (c.recoveryStatus !== 'Recovered' ? c.totalValue : 0), 0);
    const totalRecoveredValue = carts.reduce((sum, c) => sum + (c.recoveryStatus === 'Recovered' ? c.totalValue : 0), 0);
    
    return {
      abandonRate: 68.4,
      recoveryRate: 25.0,
      recoveredRev: totalRecoveredValue,
      revenueLoss: totalAbandonedValue
    };
  }, [carts]);

  // Checkout conversion steps data
  const funnelData = [
    { step: 'Added to Cart', count: 1250 },
    { step: 'Entered Checkout', count: 860 },
    { step: 'Entered Shipping', count: 540 },
    { step: 'Completed Purchase', count: 395 }
  ];

  const handleSendEmail = (id: string, email: string) => {
    setCarts(current => 
      current.map(c => c.id === id ? { ...c, recoveryStatus: 'Email Sent' as const } : c)
    );
    toast.success(`Recovery coupon email dispatched to ${email}`);
  };

  const handleManualRecover = (id: string) => {
    setCarts(current => 
      current.map(c => c.id === id ? { ...c, recoveryStatus: 'Recovered' as const } : c)
    );
    toast.success(`Cart ${id} marked manually as Recovered!`);
  };

  const columns = [
    { key: 'id', label: 'Cart ID' },
    { key: 'customerEmail', label: 'Customer Email' },
    { key: 'itemsCount', label: 'Items Count', sortable: true },
    { 
      key: 'totalValue', 
      label: 'Cart Value', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-800">{formatCurrency(row.totalValue)}</span>
    },
    { key: 'abandonedAt', label: 'Abandoned Time', sortable: true },
    { 
      key: 'recoveryStatus', 
      label: 'Recovery State',
      render: (row: any) => {
        let badge = 'bg-amber-50 text-amber-700 border-amber-200';
        if (row.recoveryStatus === 'Email Sent') badge = 'bg-blue-50 text-blue-700 border-blue-200';
        if (row.recoveryStatus === 'Recovered') badge = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge}`}>{row.recoveryStatus}</span>;
      }
    },
    { 
      key: 'actions', 
      label: 'Recovery Actions',
      render: (row: any) => {
        if (row.recoveryStatus === 'Recovered') {
          return (
            <span className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Recovered
            </span>
          );
        }
        return (
          <div className="flex gap-2">
            <button
              onClick={() => handleSendEmail(row.id, row.customerEmail)}
              className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-semibold transition"
              title="Send recovery discount email"
            >
              <Mail className="w-3.5 h-3.5" />
              Send Email
            </button>
            <button
              onClick={() => handleManualRecover(row.id)}
              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[10px] font-semibold transition"
              title="Mark as recovered"
            >
              Recover
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Abandoned Carts"
        subtitle="Track friction points in the checkout journey, monitor revenue loss, and initiate targeted discounts to recover abandoned purchases."
        badgeText="Funnels & Checkout Leaks"
        badgeIcon={<ShoppingCart className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/products' },
          { label: 'Abandoned Carts' }
        ]}
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Cart Abandonment Rate"
          value={`${stats.abandonRate}%`}
          icon={AlertTriangle}
          colorClass="bg-gradient-to-br from-rose-50/50 to-rose-100/50 border-rose-200/60"
          helper="Customers leaving before purchasing"
        />
        <MetricCard
          label="Recovered Revenue"
          value={formatCurrency(stats.recoveredRev)}
          icon={CheckCircle2}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper={`+${stats.recoveryRate}% success rate`}
        />
        <MetricCard
          label="Potential Revenue Lost"
          value={formatCurrency(stats.revenueLoss)}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Total value in unrecovered carts"
        />
        <MetricCard
          label="Recovery Campaigns"
          value="Active"
          icon={RefreshCw}
          colorClass="bg-gradient-to-br from-blue-50/50 to-blue-100/50 border-blue-200/60"
          helper="Auto-reminders running"
        />
      </div>

      {/* Checkout Conversion Funnel Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Checkout Funnel Drop-off</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Timeline steps indicating user conversions from item inclusion to checkout completion.</p>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="step" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip formatter={(value: any) => [`${value} sessions`, 'Count']} />
              <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={50}>
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Abandoned Carts Log */}
      <Card>
        <CardHeader>
          <CardTitle>Unfinished Checkout Sessions</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Detailed log of shopper carts left unfinished. Target them with customized coupons.</p>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={carts}
            pagination={{
              page: 1,
              limit: 5,
              total: carts.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductCartPage;
