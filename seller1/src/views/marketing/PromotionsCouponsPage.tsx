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
import BaseModal from '@/components/common/BaseModal';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import StatusBadge from '@/components/common/StatusBadge';
import ErrorState from '@/components/common/ErrorState';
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
  coupon_description: '',
  coupon_discount_type: 'percentage' as 'percentage' | 'flat',
  coupon_discount_value: 0,
  coupon_min_order_amount: 0,
  coupon_max_discount_amount: '',
  coupon_usage_limit: '',
  coupon_valid_from: '',
  coupon_valid_until: '',
  coupon_status: 'active' as 'active' | 'inactive'
};

const PromotionsCouponsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteCoupon, setPendingDeleteCoupon] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const fetchCoupons = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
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
    } catch (err: any) {
      const message = err?.message || 'Failed to load coupons';
      setError(message);
      toast.error(message);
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
    const code = coupon.coupon_code || '';
    const desc = coupon.coupon_description || '';
    const dType = coupon.coupon_discount_type || 'percentage';
    const dVal = coupon.coupon_discount_value ?? 0;
    const minOrder = Number(coupon.coupon_min_order_amount?.$numberDecimal || coupon.coupon_min_order_amount || 0);
    const maxDiscount = coupon.coupon_max_discount_amount ? String(coupon.coupon_max_discount_amount?.$numberDecimal || coupon.coupon_max_discount_amount) : '';
    const uLimit = coupon.coupon_usage_limit ? String(coupon.coupon_usage_limit) : '';
    const vFrom = coupon.coupon_valid_from ? new Date(coupon.coupon_valid_from).toISOString().split('T')[0] : '';
    const vUntil = coupon.coupon_valid_until ? new Date(coupon.coupon_valid_until).toISOString().split('T')[0] : '';
    const stat = coupon.coupon_status === 'expired' ? 'active' : (coupon.coupon_status || 'active');

    setEditingCoupon(coupon);
    setFormState({
      coupon_code: code,
      coupon_description: desc,
      coupon_discount_type: dType,
      coupon_discount_value: dVal,
      coupon_min_order_amount: minOrder,
      coupon_max_discount_amount: maxDiscount,
      coupon_usage_limit: uLimit,
      coupon_valid_from: vFrom,
      coupon_valid_until: vUntil,
      coupon_status: stat
    });
    setModalOpen(true);
  };

  const handleToggleStatus = async (coupon: any) => {
    if (!token) return;
    const currentStatus = coupon.coupon_status || 'active';
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await changeCouponStatus({ token, coupon_id: coupon.coupon_id, status: nextStatus });
      toast.success(`Coupon set to ${nextStatus}`);
      fetchCoupons();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update status');
    }
  };

  const handleConfirmDeleteCoupon = async () => {
    if (!token || !pendingDeleteCoupon) return;
    setDeleting(true);
    try {
      await deleteCoupon({ token, coupon_id: pendingDeleteCoupon.coupon_id });
      toast.success('Coupon deleted');
      setPendingDeleteCoupon(null);
      fetchCoupons();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete coupon');
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const code = formState.coupon_code.trim().toUpperCase();
    const discountVal = Number(formState.coupon_discount_value);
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
      const minOrder = Number(formState.coupon_min_order_amount || 0);
      const maxDiscount = formState.coupon_max_discount_amount ? Number(formState.coupon_max_discount_amount) : null;
      const usageLimit = formState.coupon_usage_limit ? Number(formState.coupon_usage_limit) : null;
      const validFrom = formState.coupon_valid_from ? new Date(formState.coupon_valid_from).toISOString() : null;
      const validUntil = formState.coupon_valid_until ? new Date(formState.coupon_valid_until).toISOString() : null;
      const discountType = formState.coupon_discount_type;
      const status = formState.coupon_status;
      const description = formState.coupon_description.trim();

      const payload = {
        coupon_code: code,
        coupon_description: description,
        coupon_discount_type: discountType,
        coupon_discount_value: discountVal,
        coupon_min_order_amount: minOrder,
        coupon_max_discount_amount: maxDiscount,
        coupon_usage_limit: usageLimit,
        coupon_valid_from: validFrom,
        coupon_valid_until: validUntil,
        coupon_status: status
      };

      if (editingCoupon) {
        await updateCoupon({
          token,
          coupon_id: editingCoupon.coupon_id,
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
        const code = row.coupon_code;
        const description = row.coupon_description;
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
        const val = row.coupon_discount_value ?? 0;
        const type = row.coupon_discount_type;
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
        const minOrder = Number(row.coupon_min_order_amount?.$numberDecimal || row.coupon_min_order_amount || 0);
        const maxDiscountRaw = row.coupon_max_discount_amount;
        const maxDiscount = maxDiscountRaw ? Number(maxDiscountRaw?.$numberDecimal || maxDiscountRaw) : null;
        const usedCount = row.coupon_used_count ?? 0;
        const usageLimit = row.coupon_usage_limit ?? '∞';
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
        const fromDate = row.coupon_valid_from;
        const untilDate = row.coupon_valid_until;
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
      render: (row: any) => <StatusBadge status={row.coupon_status || 'active'} />
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            title="Toggle Status"
            aria-label={`Toggle status for coupon ${row.coupon_code}`}
            onClick={() => handleToggleStatus(row)}
            className={`p-1.5 rounded-lg border transition hover:bg-slate-50 cursor-pointer ${
              row.coupon_status === 'active' ? 'text-emerald-600 border-emerald-100' : 'text-slate-400 border-slate-200'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Edit Coupon"
            aria-label={`Edit coupon ${row.coupon_code}`}
            onClick={() => handleOpenEditModal(row)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Delete Coupon"
            aria-label={`Delete coupon ${row.coupon_code}`}
            onClick={() => setPendingDeleteCoupon(row)}
            className="p-1.5 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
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
        onRefresh={fetchCoupons}
        isRefreshing={loading}
        actions={
          <Button size="sm" onClick={handleOpenCreateModal} className="rounded-xl gap-1.5">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Create Coupon
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchCoupons} retrying={loading} compact />
      )}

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
                page,
                limit: 10,
                total: mappedCoupons.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>

      <BaseModal
        isOpen={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        closeDisabled={submitting}
        title={editingCoupon ? 'Edit Coupon Settings' : 'Create New Coupon'}
        description="Configure code rules and spend conditions."
        icon={Tag}
        iconColorClass="bg-indigo-50 text-indigo-600"
        maxWidthClass="max-w-2xl"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="coupon-editor-form"
              disabled={submitting}
              className="rounded-xl min-w-[120px]"
            >
              {submitting ? <LoadingSpinner size="sm" className="text-primary-foreground" /> : 'Save Coupon'}
            </Button>
          </>
        }
      >
        <form id="coupon-editor-form" onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Code */}
                <div>
                  <label htmlFor="couponCodeInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Coupon Code *</label>
                  <input
                    id="couponCodeInput"
                    type="text"
                    required
                    placeholder="e.g. WELCOME10"
                    value={formState.coupon_code}
                    onChange={(e) => setFormState({ ...formState, coupon_code: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary uppercase font-mono tracking-wider"
                  />
                </div>

                {/* Status */}
                <div>
                  <label htmlFor="couponStatusInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Default Status</label>
                  <select
                    id="couponStatusInput"
                    value={formState.coupon_status}
                    onChange={(e) => setFormState({ ...formState, coupon_status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  >
                    <option value="active">Active (Available for checkouts)</option>
                    <option value="inactive">Inactive (Disabled)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label htmlFor="couponDescriptionInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Coupon Description</label>
                <input
                  id="couponDescriptionInput"
                  type="text"
                  placeholder="e.g. Get 10% off your first B2B purchase"
                  value={formState.coupon_description}
                  onChange={(e) => setFormState({ ...formState, coupon_description: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-4">
                {/* Discount Type */}
                <div>
                  <label htmlFor="couponDiscountType" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Discount Type</label>
                  <select
                    id="couponDiscountType"
                    value={formState.coupon_discount_type}
                    onChange={(e) => setFormState({ ...formState, coupon_discount_type: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (INR)</option>
                  </select>
                </div>

                {/* Discount Value */}
                <div>
                  <label htmlFor="couponDiscountValue" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Discount Value *</label>
                  <div className="relative">
                    <input
                      id="couponDiscountValue"
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 15"
                      value={formState.coupon_discount_value || ''}
                      onChange={(e) => setFormState({ ...formState, coupon_discount_value: Number(e.target.value) })}
                      className="w-full rounded-xl border border-input bg-background py-2.5 pl-3.5 pr-8 text-sm outline-none transition focus:border-primary"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                      {formState.coupon_discount_type === 'percentage' ? '%' : '₹'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border pt-4">
                {/* Min Order */}
                <div>
                  <label htmlFor="couponMinOrder" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Min Order Value</label>
                  <input
                    id="couponMinOrder"
                    type="number"
                    min="0"
                    placeholder="None"
                    value={formState.coupon_min_order_amount || ''}
                    onChange={(e) => setFormState({ ...formState, coupon_min_order_amount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                {/* Max Discount (for percentage coupons) */}
                <div>
                  <label htmlFor="couponMaxDiscount" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Max Discount Cap</label>
                  <input
                    id="couponMaxDiscount"
                    type="number"
                    min="0"
                    placeholder="Unlimited"
                    value={formState.coupon_max_discount_amount}
                    onChange={(e) => setFormState({ ...formState, coupon_max_discount_amount: e.target.value })}
                    disabled={formState.coupon_discount_type === 'flat'}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary disabled:opacity-50"
                  />
                </div>

                {/* Usage Limit */}
                <div>
                  <label htmlFor="couponUsageLimit" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Usage Limit (Total)</label>
                  <input
                    id="couponUsageLimit"
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={formState.coupon_usage_limit}
                    onChange={(e) => setFormState({ ...formState, coupon_usage_limit: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-4">
                {/* Valid From */}
                <div>
                  <label htmlFor="couponValidFrom" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Start Date</label>
                  <input
                    id="couponValidFrom"
                    type="date"
                    value={formState.coupon_valid_from}
                    onChange={(e) => setFormState({ ...formState, coupon_valid_from: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                {/* Valid Until */}
                <div>
                  <label htmlFor="couponValidUntil" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">End Date</label>
                  <input
                    id="couponValidUntil"
                    type="date"
                    value={formState.coupon_valid_until}
                    onChange={(e) => setFormState({ ...formState, coupon_valid_until: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>
              </div>
        </form>
      </BaseModal>

      <ConfirmationModal
        isOpen={Boolean(pendingDeleteCoupon)}
        onClose={() => !deleting && setPendingDeleteCoupon(null)}
        onConfirm={handleConfirmDeleteCoupon}
        title="Delete Coupon"
        message={`Are you sure you want to delete coupon "${pendingDeleteCoupon?.coupon_code || ''}"? This action cannot be undone.`}
        confirmText="Delete Coupon"
        variant="destructive"
        submitting={deleting}
      />
    </div>
  );
};

export default PromotionsCouponsPage;
