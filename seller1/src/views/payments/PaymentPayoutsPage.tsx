'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import { FinancialSubNav } from '@/components/payments/FinancialSubNav';
import StatusBadge from '@/components/common/StatusBadge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Landmark, CreditCard, Wallet, LandmarkIcon,
  RefreshCw, AlertCircle, CheckCircle, ArrowRight
} from 'lucide-react';

interface PayoutRequest {
  payout_id: string;
  amount: number;
  status: string;
  payout_method: string;
  payout_details: any;
  reference_number: string;
  created_at: string;
}

export const PaymentPayoutsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [balance, setBalance] = useState(0);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [paymentDetails, setPaymentDetails] = useState<any>({});

  // Form State
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [validationError, setValidationError] = useState('');

  const loadPayoutData = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);

    try {
      const response = await apiRequest('/api/financial/payouts', {
        method: 'GET',
        token
      });

      if (response.status === 'success') {
        setBalance(response.data.availableBalance);
        setPayouts(response.data.payoutRequests);
        const details = response.data.paymentDetails || {};
        setPaymentDetails(details);

        // Pre-select first configured method
        if (details.bank1_account_number) {
          setMethod('bank_transfer');
        } else if (details.upi_id) {
          setMethod('upi');
        } else if (details.paypal_id) {
          setMethod('paypal');
        }
      }
    } catch (error: any) {
      toast({
        title: 'Load Failed',
        description: error.message || 'Failed to load payouts data.',
        variant: 'destructive'
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadPayoutData();
  }, [token]);

  const validateAmount = (val: string) => {
    setAmount(val);
    const num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      setValidationError('Please enter a valid positive number');
      return;
    }
    if (num < 50) {
      setValidationError('Minimum payout request is ₹50');
      return;
    }
    if (num > balance) {
      setValidationError(`Amount exceeds available balance of ${formatCurrency(balance)}`);
      return;
    }
    setValidationError('');
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 50 || numAmount > balance || !method) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiRequest('/api/financial/payouts', {
        method: 'POST',
        token,
        body: {
          amount: numAmount,
          payoutMethod: method
        }
      });

      if (response.status === 'success') {
        toast({
          title: 'Request Submitted',
          description: 'Your payout request has been registered and is pending approval.'
        });
        setAmount('');
        setValidationError('');
        loadPayoutData(true);
      }
    } catch (error: any) {
      toast({
        title: 'Request Failed',
        description: error.message || 'Failed to submit payout request.',
        variant: 'destructive'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getMethodIcon = (type: string) => {
    switch (type) {
      case 'bank_transfer': return <Landmark className="w-4 h-4 text-emerald-600" />;
      case 'upi': return <Wallet className="w-4 h-4 text-violet-600" />;
      case 'paypal': return <CreditCard className="w-4 h-4 text-indigo-600" />;
      default: return <LandmarkIcon className="w-4 h-4" />;
    }
  };

  const hasAnyMethodConfigured = 
    paymentDetails.bank1_account_number || 
    paymentDetails.upi_id || 
    paymentDetails.paypal_id;

  return (
    <>
      <Helmet>
        <title>Payout Requests - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
        <PageHeader
          title="Payout Requests"
          subtitle="Request transfers from your available balance to your active bank, UPI, or PayPal credentials."
          variant="gradient"
          badgeText="Payout Management"
          badgeIcon={<Landmark className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Financials', href: '/seller/payments' },
            { label: 'Payout Requests' }
          ]}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadPayoutData(false)}
              disabled={loading}
              className="gap-2 rounded-xl bg-white/80 border-slate-200 text-slate-800 shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />

        <FinancialSubNav />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Panel: Request Payout Form */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/40">
                <CardTitle className="text-base font-bold text-slate-800">Request Withdrawal</CardTitle>
                <p className="text-xs text-slate-500">Submit a withdrawal request to your preferred account.</p>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                
                {/* Available Balance Box */}
                <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-4 space-y-1">
                  <span className="text-xs font-semibold text-blue-600">Available Balance</span>
                  <div className="text-3xl font-extrabold text-blue-900">
                    {loading ? '...' : formatCurrency(balance)}
                  </div>
                </div>

                {!hasAnyMethodConfigured ? (
                  /* Warning: No payment credentials set up */
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-center space-y-3">
                    <AlertCircle className="w-8 h-8 text-amber-500 mx-auto animate-pulse" />
                    <div className="space-y-1">
                      <h4 className="font-semibold text-sm text-amber-900">Configure Payout Account</h4>
                      <p className="text-xs text-amber-700">
                        You need to fill in bank details, UPI ID, or PayPal credentials before requesting withdrawals.
                      </p>
                    </div>
                    <Button asChild size="sm" className="w-full gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium">
                      <Link to="/seller/payments/settings">
                        Configure Settings
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  /* Form: Submit Payout Request */
                  <form onSubmit={handlePayoutSubmit} className="space-y-4">
                    
                    {/* Amount Input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Withdrawal Amount</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 font-bold text-slate-400 text-sm">₹</span>
                        <input
                          type="number"
                          placeholder="Min 50"
                          value={amount}
                          onChange={(e) => validateAmount(e.target.value)}
                          disabled={submitting}
                          className="w-full pl-8 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-semibold"
                        />
                      </div>
                      {validationError && (
                        <p className="text-[10px] font-semibold text-rose-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {validationError}
                        </p>
                      )}
                    </div>

                    {/* Select Method */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Payout Method</label>
                      <select
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        disabled={submitting}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm font-semibold"
                      >
                        {paymentDetails.bank1_account_number && (
                          <option value="bank_transfer">Bank Transfer (Primary Account)</option>
                        )}
                        {paymentDetails.upi_id && (
                          <option value="upi">UPI ID ({paymentDetails.upi_id})</option>
                        )}
                        {paymentDetails.paypal_id && (
                          <option value="paypal">PayPal ID ({paymentDetails.paypal_id})</option>
                        )}
                      </select>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting || !!validationError || !amount || !method || balance < 50}
                      className="w-full gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold h-11 transition-all"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Requesting...
                        </>
                      ) : (
                        'Submit Withdrawal Request'
                      )}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Panel: History of payout requests */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="rounded-3xl border-slate-200 bg-white shadow-sm overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/40">
                <CardTitle className="text-base font-bold text-slate-800">Payout Request History</CardTitle>
                <p className="text-xs text-slate-500">List of all settlement withdrawals and payouts.</p>
              </CardHeader>
              <CardContent className="p-0">
                {loading && payouts.length === 0 ? (
                  <div className="flex justify-center items-center py-20">
                    <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
                  </div>
                ) : payouts.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                          <th className="p-4">Payout ID</th>
                          <th className="p-4">Date</th>
                          <th className="p-4">Amount</th>
                          <th className="p-4">Method</th>
                          <th className="p-4">Destination Snapshot</th>
                          <th className="p-4">UTR/Ref No</th>
                          <th className="p-4 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payouts.map((payout) => (
                          <tr key={payout.payout_id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="p-4 font-mono font-semibold text-slate-500">
                              {payout.payout_id}
                            </td>
                            <td className="p-4 text-slate-500">
                              {new Date(payout.created_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </td>
                            <td className="p-4 font-bold text-slate-900 text-sm">
                              {formatCurrency(payout.amount)}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5 font-medium text-slate-800">
                                {getMethodIcon(payout.payout_method)}
                                <span className="capitalize">
                                  {payout.payout_method.replace('_', ' ')}
                                </span>
                              </div>
                            </td>
                            <td className="p-4 text-slate-500 font-medium max-w-[180px] truncate" title={JSON.stringify(payout.payout_details)}>
                              {payout.payout_method === 'bank_transfer' && (
                                <span>{payout.payout_details?.bankName || 'Bank'} (***{payout.payout_details?.accountNumber?.slice(-4) || 'Account'})</span>
                              )}
                              {payout.payout_method === 'upi' && (
                                <span>UPI: {payout.payout_details?.upiId || 'UPI'}</span>
                              )}
                              {payout.payout_method === 'paypal' && (
                                <span>Paypal: {payout.payout_details?.paypalId || 'PayPal'}</span>
                              )}
                            </td>
                            <td className="p-4 font-mono font-bold text-slate-500">
                              {payout.reference_number || (
                                <span className="text-slate-400 font-normal italic">Processing...</span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <StatusBadge status={payout.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center space-y-2">
                    <CheckCircle className="h-10 w-10 text-slate-200" />
                    <h3 className="font-semibold text-slate-700">No payout requests</h3>
                    <p className="text-xs text-slate-400">Request your first payout to transfer your balance.</p>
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

export default PaymentPayoutsPage;
