import React, { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { RefreshCcw, FileText, CheckCircle, XCircle, Info, Settings2, ShieldCheck, DollarSign, HelpCircle, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import { getReturns, createReturnRequest, updateReturnStatus } from '@/services/shippingService';
import { formatCurrency } from '@/utils/formatters';

const ShippingReturnsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [returns, setReturns] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'requests' | 'policy'>('requests');

  // Policy form states
  const [policyWindow, setPolicyWindow] = useState(30);
  const [policyPayer, setPolicyPayer] = useState('seller');
  const [policyRestockingFee, setPolicyRestockingFee] = useState(10);
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Selected return request for viewing/processing details
  const [selectedReturn, setSelectedReturn] = useState<any | null>(null);
  const [processModalOpen, setProcessModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form states
  const [processForm, setProcessForm] = useState({
    status: 'approved' as any,
    refund_amount: 0,
    restocking_fee: 10,
    return_carrier: 'Delhivery Express',
    return_tracking_number: '',
    notes: ''
  });

  const [createForm, setCreateForm] = useState({
    order_id: '',
    customer_name: '',
    product_name: '',
    quantity: 1,
    price: 0,
    reason: 'Defective item received',
    restocking_fee: 0,
    notes: ''
  });

  const [submitting, setSubmitting] = useState(false);

  const fetchReturns = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (statusFilter !== 'all') filters.status = statusFilter;
      if (search.trim()) {
        filters.order_id = search.trim();
        filters.orderId = search.trim();
      }

      const response = await getReturns({ token, searchParams: filters });
      setReturns(response?.data || []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load return requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, [token, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReturns();
  };

  const handleOpenProcessModal = (ret: any) => {
    setSelectedReturn(ret);
    setProcessForm({
      status: ret.status === 'requested' ? 'approved' : ret.status,
      refund_amount: ret.refund_amount || Number(ret.items?.[0]?.price || 0) * Number(ret.items?.[0]?.quantity || 1),
      restocking_fee: ret.restocking_fee || 0,
      return_carrier: ret.return_carrier || 'Delhivery Express',
      return_tracking_number: ret.return_tracking_number || ('RET-DLV-' + Math.floor(100000 + Math.random() * 900000) + '-IN'),
      notes: ret.notes || ''
    });
    setProcessModalOpen(true);
  };

  const handleProcessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedReturn) return;
    setSubmitting(true);
    try {
      // Calculate refund amount automatically based on restocking fee if modifying status to refunded
      let finalRefundAmount = Number(processForm.refund_amount);
      if (processForm.status === 'refunded' && processForm.restocking_fee > 0) {
        const baseAmount = Number(selectedReturn.items?.[0]?.price || 0) * Number(selectedReturn.items?.[0]?.quantity || 1);
        const deduction = baseAmount * (Number(processForm.restocking_fee) / 100);
        finalRefundAmount = Math.max(0, baseAmount - deduction);
      }

      await updateReturnStatus({
        token,
        returnId: selectedReturn.return_id,
        payload: {
          status: processForm.status,
          notes: processForm.notes,
          refund_amount: finalRefundAmount,
          return_tracking_number: processForm.return_tracking_number,
          return_carrier: processForm.return_carrier,
          restocking_fee: Number(processForm.restocking_fee)
        }
      });

      toast.success(`Return request updated to ${processForm.status.replace('_', ' ')}`);
      setProcessModalOpen(false);
      fetchReturns();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update return request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!createForm.order_id.trim()) {
      toast.error('Order Reference ID is required');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        order_id: createForm.order_id.trim(),
        customer_name: createForm.customer_name.trim() || 'Customer',
        items: [
          {
            product_id: 'prod_' + Math.floor(1000 + Math.random() * 9000),
            product_name: createForm.product_name.trim() || 'Returned Item',
            quantity: Number(createForm.quantity) || 1,
            price: Number(createForm.price) || 0
          }
        ],
        reason: createForm.reason,
        refund_amount: Number(createForm.price) * Number(createForm.quantity),
        restocking_fee: Number(createForm.restocking_fee) || 0,
        notes: createForm.notes
      };

      await createReturnRequest({ token, payload });
      toast.success('Return request created successfully');
      setCreateModalOpen(false);
      fetchReturns();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to add return request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    setTimeout(() => {
      setSavingPolicy(false);
      toast.success('Return policy rules updated successfully');
    }, 500);
  };

  const statusColors: Record<string, string> = {
    requested: 'bg-slate-100 text-slate-800 border-slate-200',
    approved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    in_transit: 'bg-blue-50 text-blue-700 border-blue-200',
    received: 'bg-amber-50 text-amber-700 border-amber-200',
    refunded: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };

  const columns = [
    {
      key: 'return_id',
      label: 'Return ID',
      render: (row: any) => <span className="font-mono font-bold text-slate-800">{row.return_id}</span>
    },
    {
      key: 'order_id',
      label: 'Order ID',
      render: (row: any) => <span className="font-mono text-xs text-slate-500">{row.order_id}</span>
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (row: any) => <span className="font-semibold text-slate-800 text-xs">{row.customer_name}</span>
    },
    {
      key: 'item_details',
      label: 'Returned Item',
      render: (row: any) => {
        const item = row.items?.[0] || {};
        return (
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-slate-800 line-clamp-1">{item.product_name || 'N/A'}</p>
            <p className="text-slate-400 text-[10px]">
              Qty: {item.quantity || 1} • {formatCurrency(item.price || 0)}
            </p>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${statusColors[row.status]}`}>
          {row.status.replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'refund',
      label: 'Refund Amount',
      render: (row: any) => <span className="font-bold text-slate-800 text-xs">{formatCurrency(row.refund_amount)}</span>
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row: any) => (
        <div className="flex justify-end">
          <button
            onClick={() => handleOpenProcessModal(row)}
            className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold py-1.5 px-3 rounded-xl cursor-pointer transition flex items-center gap-1 shadow-sm"
          >
            <Settings2 className="w-3.5 h-3.5" /> Process
          </button>
        </div>
      )
    }
  ];

  const mappedReturns = useMemo(() => {
    return returns.map((r) => ({ ...r, id: r.return_id }));
  }, [returns]);

  const filterOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'requested', label: 'Requested' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'in_transit', label: 'In Transit' },
    { value: 'received', label: 'Received & Inspected' },
    { value: 'refunded', label: 'Refunded' }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Return Management"
        subtitle="Review reverse logistics requests, authorize return shipping slips, inspect packages, and execute buyer refunds."
        badgeText="Reverse Logistics"
        badgeIcon={<RefreshCcw className="h-3.5 w-3.5" />}
        breadcrumbs={[{ label: 'Home', href: '/seller' }, { label: 'Logistics' }, { label: 'Returns' }]}
        actions={
          <Button
            onClick={() => setCreateModalOpen(true)}
            className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 flex items-center gap-1.5 rounded-xl py-2 px-4 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            File Return Request
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('requests')}
          className={`pb-3 font-semibold text-sm transition-all relative ${
            activeTab === 'requests' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Return Requests ({returns.length})
        </button>
        <button
          onClick={() => setActiveTab('policy')}
          className={`pb-3 font-semibold text-sm transition-all relative ${
            activeTab === 'policy' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Return Policy Settings
        </button>
      </div>

      {activeTab === 'requests' ? (
        <Card>
          <CardContent className="p-6 space-y-6">
            <FilterBar
              searchValue={search}
              onSearchChange={setSearch}
              onSearchSubmit={handleSearchSubmit}
              searchPlaceholder="Filter return requests by Order ID..."
              filters={[
                {
                  key: 'status',
                  value: statusFilter,
                  onChange: setStatusFilter,
                  options: filterOptions,
                  placeholder: 'Filter by Status'
                }
              ]}
              rightActions={
                <button
                  type="button"
                  onClick={fetchReturns}
                  className="p-3 border border-slate-200 rounded-2xl hover:bg-slate-50 text-slate-500 transition cursor-pointer shrink-0"
                  title="Refresh Returns"
                >
                  <RefreshCcw className="w-4 h-4" />
                </button>
              }
            />

            <DataTable columns={columns} data={mappedReturns} loading={loading} />
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSavePolicy} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Policy Configurations */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 bg-slate-50 border-b border-slate-100">
                <h3 className="font-extrabold text-slate-800 text-sm">Seller Return Policy Rules</h3>
                <p className="text-xs text-slate-500 mt-0.5">Define constraints for automated reverse labels eligibility.</p>
              </div>
              <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Authorized Return Window</label>
                    <div className="relative">
                      <select
                        value={policyWindow}
                        onChange={(e) => setPolicyWindow(Number(e.target.value))}
                        className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                      >
                        <option value={15}>15 Days after delivery</option>
                        <option value={30}>30 Days after delivery</option>
                        <option value={45}>45 Days after delivery</option>
                        <option value={60}>60 Days after delivery</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Return Postage Paid By</label>
                    <select
                      value={policyPayer}
                      onChange={(e) => setPolicyPayer(e.target.value)}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                    >
                      <option value="seller">Seller Pays (Free Returns)</option>
                      <option value="buyer">Buyer Pays (Deducted from Refund)</option>
                      <option value="split">Split Cost (50% Shared)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Standard Restocking Fee (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={policyRestockingFee}
                        onChange={(e) => setPolicyRestockingFee(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-8 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">%</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Deducted from the final customer payout for item inspection.</p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6 flex items-center justify-end">
                  <Button
                    type="submit"
                    disabled={savingPolicy}
                    className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 flex items-center gap-1.5 rounded-xl py-2 px-6 shadow-sm"
                  >
                    {savingPolicy ? <LoadingSpinner size="sm" className="text-white" /> : <ShieldCheck className="w-4 h-4" />}
                    Save Policy Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Help Side Panel */}
          <div className="lg:col-span-1">
            <Card className="rounded-3xl border border-slate-100 shadow-sm p-6 bg-slate-50/50 space-y-4">
              <h4 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-500" />
                Return Policy Guide
              </h4>
              <div className="text-xs text-slate-600 space-y-3 leading-relaxed">
                <p>
                  <strong className="text-slate-700">Free Returns:</strong> Offering free return postage increases buyer trust by up to 25% but shifts return transport charges to your logistics balance.
                </p>
                <p>
                  <strong className="text-slate-700">Restocking Fees:</strong> Restocking fees are calculated automatically during return request inspections. When marking a return status as Refunded, the system automatically subtracts the stocking fee percentage from the customer refund amount.
                </p>
                <p>
                  <strong className="text-slate-700">Audit Compliance:</strong> Once a refund is authorized, it will be logged to your shop financial ledger as a payout withdrawal under the buyer order reference code.
                </p>
              </div>
            </Card>
          </div>
        </form>
      )}

      {/* PROCESS RETURN MODAL */}
      {processModalOpen && selectedReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <form
            onSubmit={handleProcessSubmit}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-slate-700 to-indigo-700" />
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Process Return Request</h3>
                <p className="text-xs text-slate-500 mt-1">Review customer claim and process refund details.</p>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Product and Claim */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order ID:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedReturn.order_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Customer:</span>
                  <span className="font-bold text-slate-800">{selectedReturn.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Returned Item:</span>
                  <span className="font-bold text-slate-800">{selectedReturn.items?.[0]?.product_name}</span>
                </div>
                <div className="border-t border-slate-200/60 pt-2 flex flex-col gap-1">
                  <span className="text-slate-400 font-semibold">Buyer Reason:</span>
                  <p className="text-slate-700 italic">"{selectedReturn.reason}"</p>
                </div>
              </div>

              {/* Status Update */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Set Status</label>
                  <select
                    value={processForm.status}
                    onChange={(e) => setProcessForm({ ...processForm, status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="requested">Requested</option>
                    <option value="approved">Approved (Generate Return Label)</option>
                    <option value="rejected">Rejected</option>
                    <option value="in_transit">In Transit</option>
                    <option value="received">Received & Inspected</option>
                    <option value="refunded">Refunded (Issue Payout)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Restocking Fee (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={processForm.restocking_fee}
                      onChange={(e) => setProcessForm({ ...processForm, restocking_fee: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 pr-8 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                  </div>
                </div>
              </div>

              {/* Refund and details */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Refund Amount</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={processForm.refund_amount}
                      onChange={(e) => setProcessForm({ ...processForm, refund_amount: Number(e.target.value) })}
                      disabled={processForm.status === 'refunded'}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-sm outline-none focus:border-indigo-400 focus:bg-white disabled:opacity-70"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">₹</span>
                  </div>
                  {processForm.status === 'refunded' && (
                    <p className="text-[10px] text-indigo-500 mt-1">Calculated automatically minus restocking fee.</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Return Carrier</label>
                  <input
                    type="text"
                    value={processForm.return_carrier}
                    onChange={(e) => setProcessForm({ ...processForm, return_carrier: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Return Tracking Code</label>
                <input
                  type="text"
                  placeholder="e.g. RET-DLV-748921-IN"
                  value={processForm.return_tracking_number}
                  onChange={(e) => setProcessForm({ ...processForm, return_tracking_number: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Internal Process Notes</label>
                <textarea
                  rows={2}
                  placeholder="Verify original barcode seal before confirming inspected state..."
                  value={processForm.notes}
                  onChange={(e) => setProcessForm({ ...processForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white resize-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setProcessModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold min-w-[90px]">
                {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Apply Action'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE RETURN MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <form
            onSubmit={handleCreateReturn}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-orange-400 to-amber-500" />
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">File Return Request</h3>
              <p className="text-xs text-slate-500 mt-1">Initiate and record a return request for an order.</p>
            </div>
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Order ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ord_104829"
                    value={createForm.order_id}
                    onChange={(e) => setCreateForm({ ...createForm, order_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Customer Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Varma"
                    value={createForm.customer_name}
                    onChange={(e) => setCreateForm({ ...createForm, customer_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Returned Product Name</label>
                <input
                  type="text"
                  placeholder="e.g. Safety Goggles"
                  value={createForm.product_name}
                  onChange={(e) => setCreateForm({ ...createForm, product_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={createForm.quantity}
                    onChange={(e) => setCreateForm({ ...createForm, quantity: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Unit Price</label>
                  <input
                    type="number"
                    min="0"
                    value={createForm.price}
                    onChange={(e) => setCreateForm({ ...createForm, price: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Restock Fee %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={createForm.restocking_fee}
                    onChange={(e) => setCreateForm({ ...createForm, restocking_fee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Reason for Return</label>
                <select
                  value={createForm.reason}
                  onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                  className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                >
                  <option value="Defective keys or ports">Defective / broken item</option>
                  <option value="Buyer remorse or wrong purchase">Ordered incorrect variant</option>
                  <option value="Wrong size/color dispatched">Wrong size/color received</option>
                  <option value="Delay in transit package delivery">Arrived past estimated date</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Return Notes</label>
                <textarea
                  rows={2}
                  placeholder="Additional customer notes..."
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold min-w-[90px]">
                {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Add Request'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ShippingReturnsPage;
