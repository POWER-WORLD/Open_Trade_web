'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import { FinancialSubNav } from '@/components/payments/FinancialSubNav';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ArrowRightLeft, Search, Filter, RefreshCw, 
  TrendingUp, TrendingDown, FileText
} from 'lucide-react';

interface Transaction {
  id?: string | number;
  transaction_id: string;
  amount: number;
  type: string;
  reference_id: string;
  status: string;
  description: string;
  created_at: string;
}

export const PaymentTransactionsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1
  });

  // Filters State
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');

  const fetchTransactions = async (pageNum = 1) => {
    if (!token) return;
    setLoading(true);

    try {
      const queryParams = new URLSearchParams({
        page: pageNum.toString(),
        limit: pagination.limit.toString(),
        type,
        status,
        search
      });

      const response = await apiRequest(`/api/financial/transactions?${queryParams}`, {
        method: 'GET',
        token
      });

      if (response.status === 'success') {
        const mappedTxns = (response.data.transactions || []).map((t: any) => ({
          ...t,
          id: t.transaction_id
        }));
        setTransactions(mappedTxns);
        setPagination({
          page: response.data.pagination.page,
          limit: response.data.pagination.limit,
          total: response.data.pagination.total,
          totalPages: response.data.pagination.totalPages
        });
      }
    } catch (error: any) {
      toast({
        title: 'Fetch Failed',
        description: error.message || 'Failed to retrieve transactions.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(1);
  }, [token, type, status]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTransactions(1);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(Math.abs(amount));
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case 'order_earnings': return 'Order Sale';
      case 'booking_earnings': return 'Service Booking';
      case 'payout': return 'Payout Withdrawal';
      case 'refund': return 'Refund';
      default: return type.replace(/_/g, ' ');
    }
  };

  const columns = [
    {
      key: 'transaction_id',
      label: 'Txn ID',
      render: (row: Transaction) => (
        <span className="font-mono text-xs font-semibold text-slate-500">
          {row.transaction_id}
        </span>
      )
    },
    {
      key: 'created_at',
      label: 'Date',
      sortable: true,
      render: (row: Transaction) => (
        <span className="text-slate-600">
          {new Date(row.created_at).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </span>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (row: Transaction) => {
        const isCredit = row.amount > 0;
        return (
          <div className="flex items-center gap-2">
            <span className={`p-1 rounded-md ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              {isCredit ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            </span>
            <span className="font-semibold text-slate-800 text-xs">
              {getTypeName(row.type)}
            </span>
          </div>
        );
      }
    },
    {
      key: 'description',
      label: 'Description',
      render: (row: Transaction) => (
        <span className="text-slate-700 max-w-[200px] truncate block" title={row.description}>
          {row.description}
        </span>
      )
    },
    {
      key: 'reference_id',
      label: 'Ref ID',
      render: (row: Transaction) => (
        <span className="text-xs text-slate-400 font-mono">
          {row.reference_id || 'N/A'}
        </span>
      )
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (row: Transaction) => {
        const isCredit = row.amount > 0;
        return (
          <span className={`font-bold text-sm ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
            {isCredit ? '+' : '-'}{formatCurrency(row.amount)}
          </span>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: Transaction) => (
        <StatusBadge status={row.status} />
      )
    }
  ];

  return (
    <>
      <Helmet>
        <title>Transactions History - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
        <PageHeader
          title="Transactions Ledger"
          subtitle="View an audit list of credit and debit transactions processed on your account."
          variant="gradient"
          badgeText="Financial Transactions"
          badgeIcon={<ArrowRightLeft className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Financials', href: '/seller/payments' },
            { label: 'Transactions' }
          ]}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchTransactions(pagination.page)}
              disabled={loading}
              className="gap-2 rounded-xl bg-white/80 border-slate-200 text-slate-800 shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />

        <FinancialSubNav />

        {/* Filters Panel */}
        <Card className="rounded-3xl border-slate-200/80 bg-white/90 shadow-sm">
          <CardContent className="p-5">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4 md:flex-row md:items-end justify-between">
              
              {/* Search Bar */}
              <div className="flex-1 space-y-1">
                <label className="text-xs font-semibold text-slate-500">Search</label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search Txn ID, Description, Reference ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Type Filter */}
              <div className="w-full md:w-48 space-y-1">
                <label className="text-xs font-semibold text-slate-500">Transaction Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="earning">Earnings (Credits)</option>
                  <option value="payout">Payouts (Debits)</option>
                  <option value="refund">Refunds</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="w-full md:w-48 space-y-1">
                <label className="text-xs font-semibold text-slate-500">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button type="submit" disabled={loading} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
                  Search
                </Button>
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setType('all');
                    setStatus('all');
                    setTimeout(() => fetchTransactions(1));
                  }} 
                  className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Reset
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>

        {/* Transactions Table Card */}
        <Card className="rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
          <CardContent className="p-0">
            {loading && transactions.length === 0 ? (
              <div className="flex justify-center items-center py-20">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
              </div>
            ) : transactions.length > 0 ? (
              <DataTable
                columns={columns}
                data={transactions}
                pagination={{
                  page: pagination.page,
                  limit: pagination.limit,
                  total: pagination.total
                }}
                onPageChange={(page) => fetchTransactions(page)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-2">
                <FileText className="h-12 w-12 text-slate-300" />
                <h3 className="font-semibold text-slate-700">No transactions found</h3>
                <p className="text-xs text-slate-400">Try adjusting your filters or search terms.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default PaymentTransactionsPage;
