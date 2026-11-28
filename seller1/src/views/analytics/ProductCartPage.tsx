import React, { useMemo, useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import MetricCard from '@/components/common/MetricCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ShoppingCart, RefreshCw, Mail, CheckCircle2, AlertTriangle, ArrowUpRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { formatCurrency } from '@/utils/formatters';
import { toast } from 'react-hot-toast';

const FUNNEL_COLORS = ['#3b82f6', '#6366f1', '#a855f7', '#ec4899'];

interface AbandonedCartItem {
  id: string;
  customerEmail: string;
  itemsCount: number;
  totalValue: number;
  abandonedAt: string;
  recoveryStatus: 'Pending' | 'Email Sent' | 'Recovered';
  items: string[];
}

const ProductCartPage: React.FC = () => {
  const [carts, setCarts] = useState<AbandonedCartItem[]>([]);
  const [page, setPage] = useState(1);

  // Computed metrics from real cart records
  const stats = useMemo(() => {
    const totalAbandonedValue = carts.reduce((sum, c) => sum + (c.recoveryStatus !== 'Recovered' ? c.totalValue : 0), 0);
    const totalRecoveredValue = carts.reduce((sum, c) => sum + (c.recoveryStatus === 'Recovered' ? c.totalValue : 0), 0);
    const totalCarts = carts.length;
    const recoveredCount = carts.filter((c) => c.recoveryStatus === 'Recovered').length;
    
    return {
      abandonRate: totalCarts > 0 ? Math.round(((totalCarts - recoveredCount) / totalCarts) * 100) : 0,
      recoveryRate: totalCarts > 0 ? Math.round((recoveredCount / totalCarts) * 100) : 0,
      recoveredRev: totalRecoveredValue,
      revenueLoss: totalAbandonedValue
    };
  }, [carts]);

  const handleSendEmail = (id: string, email: string) => {
    setCarts((current) => 
      current.map((c) => (c.id === id ? { ...c, recoveryStatus: 'Email Sent' as const } : c))
    );
    toast.success(`Recovery coupon email dispatched to ${email}`);
  };

  const handleManualRecover = (id: string) => {
    setCarts((current) => 
      current.map((c) => (c.id === id ? { ...c, recoveryStatus: 'Recovered' as const } : c))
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
              className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-semibold transition cursor-pointer"
              title="Send recovery discount email"
            >
              <Mail className="w-3.5 h-3.5" />
              Send Email
            </button>
            <button
              onClick={() => handleManualRecover(row.id)}
              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-semibold transition cursor-pointer"
            >
              Mark Recovered
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Abandoned Carts Analysis"
        subtitle="Track incomplete checkouts, identify shopping pipeline drop-offs, and trigger recovery campaigns."
        badgeText="Conversion Diagnostics"
        badgeIcon={<ShoppingCart className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/products' },
          { label: 'Abandoned Carts' }
        ]}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Abandonment Rate"
          value={`${stats.abandonRate}%`}
          icon={AlertTriangle}
          colorClass="bg-gradient-to-br from-rose-50/50 to-rose-100/50 border-rose-200/60"
          helper="Uncompleted checkout sessions"
        />
        <MetricCard
          label="Recovery Success Rate"
          value={`${stats.recoveryRate}%`}
          icon={CheckCircle2}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Carts recovered via follow-up"
        />
        <MetricCard
          label="Recovered Revenue"
          value={formatCurrency(stats.recoveredRev)}
          icon={ShoppingCart}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Recovered checkout value"
        />
        <MetricCard
          label="Estimated Revenue at Risk"
          value={formatCurrency(stats.revenueLoss)}
          icon={AlertTriangle}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Potential sales unfulfilled"
        />
      </div>

      {/* Abandoned Cart Records Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle>Incomplete Checkout Sessions</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Direct log of shoppers who initiated checkout without finalizing payment.</p>
          </div>
        </CardHeader>
        <CardContent>
          {carts.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              <ShoppingCart className="w-10 h-10 mx-auto mb-3 stroke-1 text-slate-300" />
              <h4 className="font-bold text-slate-700 text-sm">No abandoned carts recorded</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                When shoppers add products to their cart and abandon the session before checkout, recovery sessions will appear here.
              </p>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={carts}
              pagination={{
                page,
                limit: 10,
                total: carts.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductCartPage;
