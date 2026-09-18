import React, { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Tag, Plus, Pencil, Trash2, Power, X, Calendar, DollarSign, Percent } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import { formatCurrency } from '@/utils/formatters';
import {
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  changeCouponStatus
} from '@/services/promotionsService';

const DEFAULT_FORM_STATE = {
  coupon_code: '',
  code: '',
  coupon_description: '',
  description: '',
  coupon_discount_type: 'percentage' as 'percentage' | 'flat',
  discountType: 'percentage' as 'percentage' | 'flat',
  coupon_discount_value: 0,
  discountValue: 0,
  coupon_min_order_amount: 0,
  minOrderAmount: 0,
  coupon_max_discount_amount: '',
  maxDiscountAmount: '',
  coupon_usage_limit: '',
  usageLimit: '',
  coupon_valid_from: '',
  validFrom: '',
  coupon_valid_until: '',
  validUntil: '',
  coupon_status: 'active' as 'active' | 'inactive',
  status: 'active' as 'active' | 'inactive'
};

const PromotionsCouponsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);

  const fetchCoupons = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (statusFilter !== 'all') {
        filters.status = statusFilter;
      }
      if (search.trim()) {
        filters.search = search;
      }
      const response = await getCoupons({ token, searchParams: filters });
      setCoupons(Array.isArray(response?.coupons) ? response.coupons : []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, [token, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCoupons();
  };

  const handleOpenCreateModal = () => {
    setEditingCoupon(null);
    setFormState(DEFAULT_FORM_STATE);
    setModalOpen(true);
  };

  const handleOpenEditModal = (coupon: any) => {
    const code = coupon.coupon_code || coupon.code || '';
    const desc = coupon.coupon_description || coupon.description || '';
    const dType = coupon.coupon_discount_type || coupon.discountType || 'percentage';
    const dVal = coupon.coupon_discount_value ?? coupon.discountValue ?? 0;
    const minOrder = Number(coupon.coupon_min_order_amount?.$numberDecimal || coupon.coupon_min_order_amount || coupon.minOrderAmount?.$numberDecimal || coupon.minOrderAmount || 0);
    const maxDiscount = (coupon.coupon_max_discount_amount || coupon.maxDiscountAmount) ? String(coupon.coupon_max_discount_amount?.$numberDecimal || coupon.coupon_max_discount_amount || coupon.maxDiscountAmount?.$numberDecimal || coupon.maxDiscountAmount) : '';
    const uLimit = (coupon.coupon_usage_limit || coupon.usageLimit) ? String(coupon.coupon_usage_limit || coupon.usageLimit) : '';
    const vFrom = (coupon.coupon_valid_from || coupon.validFrom) ? new Date(coupon.coupon_valid_from || coupon.validFrom).toISOString().split('T')[0] : '';
    const vUntil = (coupon.coupon_valid_until || coupon.validUntil) ? new Date(coupon.coupon_valid_until || coupon.validUntil).toISOString().split('T')[0] : '';
    const stat = (coupon.coupon_status || coupon.status) === 'expired' ? 'active' : (coupon.coupon_status || coupon.status || 'active');

    setEditingCoupon(coupon);
    setFormState({
      coupon_code: code,
      code,
      coupon_description: desc,
      description: desc,
      coupon_discount_type: dType,
      discountType: dType,
      coupon_discount_value: dVal,
      discountValue: dVal,
      coupon_min_order_amount: minOrder,
      minOrderAmount: minOrder,
      coupon_max_discount_amount: maxDiscount,
      maxDiscountAmount: maxDiscount,
      coupon_usage_limit: uLimit,
      usageLimit: uLimit,
      coupon_valid_from: vFrom,
      validFrom: vFrom,
      coupon_valid_until: vUntil,
      validUntil: vUntil,
      coupon_status: stat,
      status: stat
    });
    setModalOpen(true);
  };

  const handleToggleStatus = async (coupon: any) => {
    if (!token) return;
    const currentStatus = coupon.coupon_status || coupon.status || 'active';
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await changeCouponStatus({ token, couponId: coupon.coupon_id, status: nextStatus });
      toast.success(`Coupon set to ${nextStatus}`);
      fetchCoupons();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update status');
    }
  };

  const handleDeleteCoupon = async (coupon: any) => {
    if (!token) return;
    const code = coupon.coupon_code || coupon.code;
    if (!window.confirm(`Are you sure you want to delete coupon '${code}'?`)) return;

    try {
      await deleteCoupon({ token, couponId: coupon.coupon_id });
      toast.success('Coupon deleted');
      fetchCoupons();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete coupon');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const code = (formState.coupon_code || formState.code).trim().toUpperCase();
    const discountVal = Number(formState.coupon_discount_value || formState.discountValue);
    if (!code) {
      toast.error('Coupon code is required');
      return;
    }
    if (discountVal <= 0) {
      toast.error('Discount value must be greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      const minOrder = Number(formState.coupon_min_order_amount || formState.minOrderAmount || 0);
      const maxDiscount = (formState.coupon_max_discount_amount || formState.maxDiscountAmount) ? Number(formState.coupon_max_discount_amount || formState.maxDiscountAmount) : null;
      const usageLimit = (formState.coupon_usage_limit || formState.usageLimit) ? Number(formState.coupon_usage_limit || formState.usageLimit) : null;
      const validFrom = (formState.coupon_valid_from || formState.validFrom) ? new Date(formState.coupon_valid_from || formState.validFrom).toISOString() : null;
      const validUntil = (formState.coupon_valid_until || formState.validUntil) ? new Date(formState.coupon_valid_until || formState.validUntil).toISOString() : null;
      const discountType = formState.coupon_discount_type || formState.discountType;
      const status = formState.coupon_status || formState.status;
      const description = (formState.coupon_description || formState.description).trim();

      const payload = {
        coupon_code: code,
        code,
        coupon_description: description,
        description,
        coupon_discount_type: discountType,
        discountType,
        coupon_discount_value: discountVal,
        discountValue: discountVal,
        coupon_min_order_amount: minOrder,
        minOrderAmount: minOrder,
        coupon_max_discount_amount: maxDiscount,
        maxDiscountAmount: maxDiscount,
        coupon_usage_limit: usageLimit,
        usageLimit,
        coupon_valid_from: validFrom,
        validFrom,
        coupon_valid_until: validUntil,
        validUntil,
        coupon_status: status,
        status
      };

      if (editingCoupon) {
        await updateCoupon({
          token,
          couponId: editingCoupon.coupon_id,
          payload
        });
        toast.success('Coupon updated successfully');
      } else {
        await createCoupon({
          token,
          payload
        });
        toast.success('Coupon created successfully');
      }

      setModalOpen(false);
      fetchCoupons();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save coupon');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Promo Code',
      render: (row: any) => {
        const code = row.coupon_code || row.code;
        const description = row.coupon_description || row.description;
        return (
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wider font-mono">
              <Tag className="w-3.5 h-3.5" />
              {code}
            </span>
            {description && <p className="text-xs text-slate-500 mt-1 max-w-[240px] truncate" title={description}>{description}</p>}
          </div>
        );
      }
    },
    {
      key: 'discount',
      label: 'Discount',
      render: (row: any) => {
        const val = row.coupon_discount_value ?? row.discountValue;
        const type = row.coupon_discount_type || row.discountType;
        return type === 'percentage' ? (
          <span className="font-semibold text-slate-900 flex items-center gap-0.5">
            {val}% <Percent className="w-3.5 h-3.5 text-slate-400" /> Off
          </span>
        ) : (
          <span className="font-semibold text-slate-900">
            {formatCurrency(val)} Off
          </span>
        );
      }
    },
    {
      key: 'limits',
      label: 'Usage & Limits',
      render: (row: any) => {
        const minOrder = Number(row.coupon_min_order_amount?.$numberDecimal || row.coupon_min_order_amount || row.minOrderAmount?.$numberDecimal || row.minOrderAmount || 0);
        const maxDiscountRaw = row.coupon_max_discount_amount ?? row.maxDiscountAmount;
        const maxDiscount = maxDiscountRaw ? Number(maxDiscountRaw?.$numberDecimal || maxDiscountRaw) : null;
        const usedCount = row.coupon_used_count ?? row.usedCount ?? 0;
        const usageLimit = row.coupon_usage_limit ?? row.usageLimit ?? '∞';
        return (
          <div className="text-xs text-slate-600 space-y-1">
            <p>Min. Spend: <span className="font-semibold text-slate-900">{minOrder > 0 ? formatCurrency(minOrder) : 'None'}</span></p>
            {maxDiscount && <p>Max. Discount: <span className="font-semibold text-slate-900">{formatCurrency(maxDiscount)}</span></p>}
            <p>Usage: <span className="font-semibold text-slate-900">{usedCount} / {usageLimit}</span></p>
          </div>
        );
      }
    },
    {
      key: 'validity',
      label: 'Validity Period',
      render: (row: any) => {
        const fromDate = row.coupon_valid_from || row.validFrom;
        const untilDate = row.coupon_valid_until || row.validUntil;
        const from = fromDate ? new Date(fromDate).toLocaleDateString() : 'Start Now';
        const until = untilDate ? new Date(untilDate).toLocaleDateString() : 'Never Expires';
        return (
          <div className="text-xs text-slate-600 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div>
              <p className="font-medium text-slate-900">{from} – {until}</p>
            </div>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => {
        const currentStatus = row.coupon_status || row.status || 'active';
        let color = 'bg-slate-100 text-slate-800 border-slate-200';
        if (currentStatus === 'active') color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (currentStatus === 'inactive') color = 'bg-amber-50 text-amber-700 border-amber-200';
        if (currentStatus === 'expired') color = 'bg-rose-50 text-rose-700 border-rose-200';

        return (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${color} capitalize`}>
            {currentStatus}
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button
            title="Toggle Status"
            onClick={() => handleToggleStatus(row)}
            className={`p-1.5 rounded-lg border transition hover:bg-slate-50 cursor-pointer ${
              row.status === 'active' ? 'text-emerald-600 border-emerald-100' : 'text-slate-400 border-slate-200'
            }`}
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            title="Edit Coupon"
            onClick={() => handleOpenEditModal(row)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            title="Delete Coupon"
            onClick={() => handleDeleteCoupon(row)}
            className="p-1.5 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  // Map rows for DataTable (add id key)
  const mappedCoupons = useMemo(() => {
    return coupons.map((c) => ({
      ...c,
      id: c.coupon_id
    }));
  }, [coupons]);

  const filterOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active Only' },
    { value: 'inactive', label: 'Inactive Only' },
    { value: 'expired', label: 'Expired Only' }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Promotions Coupons"
        subtitle="Manage customer coupon codes, configure usage limits, and setup fixed or percentage-based cart discounts."
        badgeText="Marketing Campaign Center"
        badgeIcon={<Tag className="h-3.5 w-3.5" />}
        actions={
          <Button onClick={handleOpenCreateModal} className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 flex items-center gap-1.5 rounded-xl py-2 px-4">
            <Plus className="w-4 h-4" />
            Create Coupon
          </Button>
        }
      />

      <Card>
        <CardContent className="p-6 space-y-6">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            onSearchSubmit={handleSearchSubmit}
            searchPlaceholder="Search coupons by code or description..."
            filters={[
              {
                key: 'status',
                value: statusFilter,
                onChange: setStatusFilter,
                options: filterOptions,
                placeholder: 'Filter by Status'
              }
            ]}
          />

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={mappedCoupons}
              pagination={{
                page: 1,
                limit: 10,
                total: mappedCoupons.length
              }}
              onPageChange={() => {}}
            />
          )}
        </CardContent>
      </Card>

      {/* Creation / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingCoupon ? 'Edit Coupon Settings' : 'Create New Coupon'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">Configure code rules and spend conditions.</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition p-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Code */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WELCOME10"
                    value={formState.code}
                    onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white uppercase font-mono tracking-wider"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Default Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="active">Active (Available for checkouts)</option>
                    <option value="inactive">Inactive (Disabled)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Coupon Description</label>
                <input
                  type="text"
                  placeholder="e.g. Get 10% off your first B2B purchase"
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                {/* Discount Type */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Discount Type</label>
                  <select
                    value={formState.discountType}
                    onChange={(e) => setFormState({ ...formState, discountType: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (INR)</option>
                  </select>
                </div>

                {/* Discount Value */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Discount Value *</label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 15"
                      value={formState.discountValue || ''}
                      onChange={(e) => setFormState({ ...formState, discountValue: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-8 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">
                      {formState.discountType === 'percentage' ? '%' : '₹'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                {/* Min Order */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Min Order Value</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="None"
                    value={formState.minOrderAmount || ''}
                    onChange={(e) => setFormState({ ...formState, minOrderAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>

                {/* Max Discount (for percentage coupons) */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Max Discount Cap</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Unlimited"
                    value={formState.maxDiscountAmount}
                    onChange={(e) => setFormState({ ...formState, maxDiscountAmount: e.target.value })}
                    disabled={formState.discountType === 'flat'}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white disabled:opacity-50"
                  />
                </div>

                {/* Usage Limit */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Usage Limit (Total)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={formState.usageLimit}
                    onChange={(e) => setFormState({ ...formState, usageLimit: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                {/* Valid From */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Start Date</label>
                  <input
                    type="date"
                    value={formState.validFrom}
                    onChange={(e) => setFormState({ ...formState, validFrom: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>

                {/* Valid Until */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">End Date</label>
                  <input
                    type="date"
                    value={formState.validUntil}
                    onChange={(e) => setFormState({ ...formState, validUntil: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl py-2.5 px-4"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 rounded-xl py-2.5 px-6 font-semibold flex items-center justify-center min-w-[120px]"
                >
                  {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Save Coupon'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromotionsCouponsPage;
