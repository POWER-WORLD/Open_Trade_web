'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { 
  DollarSign, TrendingUp, Wallet, Landmark, 
  AlertCircle, ArrowRight, RefreshCw, HelpCircle,
  FileText
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { FinancialSubNav } from '@/components/payments/FinancialSubNav';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip 
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Transaction {
  transaction_id: string;
  amount: number;
  type: string;
  reference_id: string;
  status: string;
  description: string;
  created_at: string;
}

interface EarningData {
  totalEarnings: number;
  availableBalance: number;
  pendingClearance: number;
  withdrawnAmount: number;
  chartData: { date: string; earnings: number }[];
  recentTransactions: Transaction[];
  hasPayoutMethod: boolean;
}

export const PaymentsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<EarningData | null>(null);

  const fetchEarningsData = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);

    try {
      const response = await apiRequest('/api/financial/earnings', {
        method: 'GET',
        token
      });
      if (response.status === 'success') {
        setData(response.data);
      }
    } catch (error: any) {
      toast({
        title: 'Error loading financials',
        description: error.message || 'Something went wrong.',
        variant: 'destructive'
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, [token]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <>
      <Helmet>
        <title>Financial Overview - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
        <PageHeader
          title="Financial Overview"
          subtitle="Track your business earnings, view balances, check processing payments, and manage payouts."
          variant="gradient"
          badgeText="Financial Management"
          badgeIcon={<DollarSign className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Financials' }
          ]}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchEarningsData(false)}
              disabled={loading}
              className="gap-2 rounded-xl bg-white/80 hover:bg-white text-slate-800 border-slate-200 shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
          }
        />

        <FinancialSubNav />

        {/* Setup Payout Alert */}
        {data && !data.hasPayoutMethod && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-amber-900 backdrop-blur-sm">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-1">
              <h4 className="font-semibold text-sm">Payout Method Required</h4>
              <p className="text-xs text-amber-800">
                You haven't set up any bank accounts, UPI, or PayPal credentials for withdrawals yet. Configure them under settings to request payouts.
              </p>
              <div className="pt-1.5">
                <Link 
                  to="/seller/payments/settings" 
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 hover:text-amber-950 underline transition-colors"
                >
                  Configure payment settings
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Available Balance"
            value={loading ? '...' : formatCurrency(data?.availableBalance || 0)}
            icon={Wallet}
            colorClass="bg-gradient-to-br from-blue-50/80 to-blue-100/40 border-blue-200/50 text-blue-700"
            helper="Eligible for instant payout"
          />
          <MetricCard
            label="Total Earnings"
            value={loading ? '...' : formatCurrency(data?.totalEarnings || 0)}
            icon={TrendingUp}
            colorClass="bg-gradient-to-br from-emerald-50/80 to-emerald-100/40 border-emerald-200/50 text-emerald-700"
            helper="Life-time platform revenue"
          />
          <MetricCard
            label="Pending Clearance"
            value={loading ? '...' : formatCurrency(data?.pendingClearance || 0)}
            icon={HelpCircle}
            colorClass="bg-gradient-to-br from-amber-50/80 to-amber-100/40 border-amber-200/50 text-amber-700"
            helper="Orders/bookings in progress"
          />
          <MetricCard
            label="Withdrawn to Date"
            value={loading ? '...' : formatCurrency(data?.withdrawnAmount || 0)}
            icon={Landmark}
            colorClass="bg-gradient-to-br from-violet-50/80 to-violet-100/40 border-violet-200/50 text-violet-700"
            helper="Transferred to your bank accounts"
          />
        </div>

        {/* Graph and Recent Transactions Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Earnings Chart */}
          <Card className="lg:col-span-2 rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/40">
              <CardTitle className="text-lg font-bold text-slate-800">Earnings History</CardTitle>
              <p className="text-xs text-slate-500">Daily earnings tracking over the last 30 days.</p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="h-[320px] w-full">
                {loading ? (
                  <div className="flex h-full w-full items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
                  </div>
                ) : data?.chartData && data.chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val}`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} 
                        formatter={(value: any) => [`₹${value.toLocaleString()}`, 'Earnings']}
                      />
                      <Area type="monotone" dataKey="earnings" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEarnings)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-center space-y-2">
                    <DollarSign className="h-10 w-10 text-slate-300" />
                    <h3 className="font-semibold text-slate-700">No recent earnings data</h3>
                    <p className="text-xs text-slate-400">Deliver orders or complete bookings to generate revenue.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions & Recent Transactions */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-800">Available Payouts</h3>
                <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-4 space-y-1">
                  <span className="text-xs font-semibold text-blue-600">Available Balance</span>
                  <div className="text-3xl font-extrabold text-blue-900">
                    {loading ? '...' : formatCurrency(data?.availableBalance || 0)}
                  </div>
                </div>
                <Button 
                  asChild
                  disabled={loading || !data?.availableBalance || data.availableBalance < 50} 
                  className="w-full gap-2 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 h-11 shadow-lg shadow-slate-900/10 font-semibold"
                >
                  <Link to="/seller/payments/payouts">
                    Request Payout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Recent Transactions List */}
            <Card className="rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 p-4 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-800">Recent Transactions</CardTitle>
                <Link to="/seller/payments/transactions" className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline">
                  View All
                </Link>
              </CardHeader>
              <CardContent className="p-4 divide-y divide-slate-100">
                {loading ? (
                  <div className="flex py-8 items-center justify-center">
                    <RefreshCw className="h-6 w-6 animate-spin text-slate-400" />
                  </div>
                ) : data?.recentTransactions && data.recentTransactions.length > 0 ? (
                  data.recentTransactions.map((txn) => {
                    const isCredit = txn.amount > 0;
                    return (
                      <div key={txn.transaction_id} className="py-3 flex items-center justify-between text-xs gap-3">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-950 truncate max-w-[150px]">{txn.description}</p>
                          <p className="text-[10px] text-slate-500">
                            {new Date(txn.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`font-bold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {isCredit ? '+' : ''}{formatCurrency(txn.amount)}
                          </span>
                          <div className="text-[9px] uppercase tracking-wide font-bold text-slate-400">
                            {txn.status}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-slate-400 space-y-2">
                    <FileText className="h-8 w-8 text-slate-300 mx-auto" />
                    <p className="text-xs">No recent transactions</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
};

export default PaymentsPage;
