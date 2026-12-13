'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Search, PencilLine, Save } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import {
  NAV_STATE_KEYS,
  clearNavigationState,
  getNavigationState,
  type ServicePricingHighlightNavigationState
} from '@/lib/navigation-state';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  getPricePoliciesRows,
  upsertPricePoliciesByServiceId
} from '@/services/pricePoliciesManagementService';

const DEFAULT_FORM_STATE = {
  currency: 'INR',
  listPrice: 0,
  salePrice: 0,
  taxRate: 0,
  advancePaymentPercent: 0,
  billingCycle: 'one_time',
  cancellationWindowHours: 0,
  cancellationFeeType: 'none',
  cancellationFeeValue: 0,
  rescheduleAllowed: true,
  rescheduleWindowHours: 0,
  refundPolicyText: '',
  termsAndConditions: '',
  status: 'active'
};

const toNumber = (value: any, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const toDisplayNumber = (value: any) => Number(toNumber(value, 0)).toLocaleString();

interface Pricing {
  currency: string;
  listPrice: number;
  salePrice: number;
  taxRate: number;
  advancePaymentPercent: number;
  billingCycle: string;
}

interface Policies {
  cancellationWindowHours: number;
  cancellationFeeType: string;
  cancellationFeeValue: number;
  rescheduleAllowed: boolean;
  rescheduleWindowHours: number;
  refundPolicyText: string;
  termsAndConditions: string;
}

interface ServicePricingRow {
  service_id: string;
  service_name?: string;
  pricing?: Pricing;
  policies?: Policies;
  status?: string;
}

const ServicePricingPoliciesPageContent: React.FC = () => {
  const searchParams = useSearchParams();
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [rows, setRows] = useState<ServicePricingRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [editingServiceId, setEditingServiceId] = useState('');
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [saving, setSaving] = useState(false);
  const [preselectHandled, setPreselectHandled] = useState(false);
  const [navHighlightState, setNavHighlightState] = useState<ServicePricingHighlightNavigationState | null>(null);
  const [navStateResolved, setNavStateResolved] = useState(false);

  useEffect(() => {
    const stored = getNavigationState<ServicePricingHighlightNavigationState>(
      NAV_STATE_KEYS.SERVICE_PRICING_HIGHLIGHT
    );
    if (stored) {
      setNavHighlightState(stored);
      clearNavigationState(NAV_STATE_KEYS.SERVICE_PRICING_HIGHLIGHT);
    }
    setNavStateResolved(true);
  }, []);

  const routeServiceIds = useMemo(() => {
    return [searchParams.get('service_id'), searchParams.get('alt_service_id')]
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }, [searchParams]);

  const preselectedServiceName = navHighlightState?.highlight_service_name || '';

  const preselectedServiceIds = useMemo(() => {
    if (!navHighlightState) {
      return [...new Set(routeServiceIds)];
    }

    const stateIds = Array.isArray(navHighlightState.highlight_service_ids)
      ? navHighlightState.highlight_service_ids
      : [];

    const mergedIds = [
      ...stateIds,
      navHighlightState.highlight_service_id,
      navHighlightState.highlight_service_alt_id,
      ...routeServiceIds
    ]
      .map((item) => String(item || '').trim())
      .filter(Boolean);

    return [...new Set(mergedIds)];
  }, [navHighlightState, routeServiceIds]);

  const preselectedServiceId = preselectedServiceIds[0] || '';

  const activeRow = useMemo(
    () => rows.find((item) => item.service_id === editingServiceId) || null,
    [rows, editingServiceId]
  );

  const loadRows = async (overrides: Record<string, string> = {}) => {
    if (!token) return;

    setLoading(true);
    try {
      const response = await getPricePoliciesRows({
        token,
        searchParams: {
          status: overrides.status ?? statusFilter,
          search: overrides.search ?? searchText
        }
      });

      setRows(Array.isArray(response?.rows) ? response.rows : []);
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to load pricing and policies rows');
    } finally {
      setLoading(false);
      setHasLoadedOnce(true);
    }
  };

  useEffect(() => {
    if (!navStateResolved) return;
    const preselectSearch = preselectedServiceId || preselectedServiceName;
    if (preselectSearch) {
      setSearchText(preselectSearch);
      loadRows({ search: preselectSearch, status: statusFilter });
      return;
    }

    loadRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter, preselectedServiceId, preselectedServiceName, navStateResolved]);

  const onSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    loadRows();
  };

  const onStartEdit = (row: ServicePricingRow) => {
    setEditingServiceId(row.service_id);
    setFormState({
      currency: row?.pricing?.currency || 'INR',
      listPrice: toNumber(row?.pricing?.listPrice, 0),
      salePrice: toNumber(row?.pricing?.salePrice, 0),
      taxRate: toNumber(row?.pricing?.taxRate, 0),
      advancePaymentPercent: toNumber(row?.pricing?.advancePaymentPercent, 0),
      billingCycle: row?.pricing?.billingCycle || 'one_time',
      cancellationWindowHours: toNumber(row?.policies?.cancellationWindowHours, 0),
      cancellationFeeType: row?.policies?.cancellationFeeType || 'none',
      cancellationFeeValue: toNumber(row?.policies?.cancellationFeeValue, 0),
      rescheduleAllowed: Boolean(row?.policies?.rescheduleAllowed),
      rescheduleWindowHours: toNumber(row?.policies?.rescheduleWindowHours, 0),
      refundPolicyText: row?.policies?.refundPolicyText || '',
      termsAndConditions: row?.policies?.termsAndConditions || '',
      status: row?.status || 'active'
    });
  };

  useEffect(() => {
    setPreselectHandled(false);
  }, [preselectedServiceIds.join('|')]);

  useEffect(() => {
    if (!preselectedServiceId || preselectHandled || !hasLoadedOnce || loading) return;

    const matchedRow = rows.find((item) => preselectedServiceIds.includes(item.service_id));

    if (matchedRow) {
      onStartEdit(matchedRow);
      setPreselectHandled(true);
      return;
    }

    setPreselectHandled(true);
    toast.error('Selected service was not found in pricing list');
  }, [preselectedServiceId, preselectedServiceIds, preselectHandled, hasLoadedOnce, loading, rows]);

  const onCancelEdit = () => {
    setEditingServiceId('');
    setFormState(DEFAULT_FORM_STATE);
  };

  const onFieldChange = (key: keyof typeof DEFAULT_FORM_STATE, value: any) => {
    setFormState((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const onSave = async () => {
    if (!token || !editingServiceId) return;

    setSaving(true);
    try {
      await upsertPricePoliciesByServiceId({
        token,
        service_id: editingServiceId,
        payload: {
          pricing: {
            currency: String(formState.currency || 'INR').trim().toUpperCase(),
            listPrice: toNumber(formState.listPrice, 0),
            salePrice: toNumber(formState.salePrice, 0),
            taxRate: toNumber(formState.taxRate, 0),
            advancePaymentPercent: toNumber(formState.advancePaymentPercent, 0),
            billingCycle: formState.billingCycle
          },
          policies: {
            cancellationWindowHours: Math.max(0, Math.trunc(toNumber(formState.cancellationWindowHours, 0))),
            cancellationFeeType: formState.cancellationFeeType,
            cancellationFeeValue: toNumber(formState.cancellationFeeValue, 0),
            rescheduleAllowed: Boolean(formState.rescheduleAllowed),
            rescheduleWindowHours: Math.max(0, Math.trunc(toNumber(formState.rescheduleWindowHours, 0))),
            refundPolicyText: String(formState.refundPolicyText || '').trim(),
            termsAndConditions: String(formState.termsAndConditions || '').trim()
          },
          status: formState.status
        }
      });

      toast.success('Pricing and policies updated');
      await loadRows();
      onCancelEdit();
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to update pricing and policies');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Pricing & Policies Management"
        subtitle="Manage service pricing rules, cancellations, refunds, and terms."
        variant="gradient"
        onRefresh={() => loadRows()}
        isRefreshing={loading}
      />

      <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm">
        <CardContent className="p-4 md:p-6">
          <form onSubmit={onSearchSubmit} className="grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search services by ID, name, or categories"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by service id, service name, categories"
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              aria-label="Filter service pricing by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="draft">Draft</option>
            </select>
            <Button type="submit">Apply</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <LoadingSpinner size="lg" />
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">No services found for this shop.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-3 font-semibold text-gray-700">Service</th>
                    <th className="text-left p-3 font-semibold text-gray-700">List Price</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Sale Price</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Tax %</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Status</th>
                    <th className="text-right p-3 font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.service_id} className="border-b last:border-0">
                      <td className="p-3">
                        <p className="font-medium text-gray-900">{row.service_name || '-'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{row.service_id}</p>
                      </td>
                      <td className="p-3">{toDisplayNumber(row?.pricing?.listPrice)}</td>
                      <td className="p-3">{toDisplayNumber(row?.pricing?.salePrice)}</td>
                      <td className="p-3">{toDisplayNumber(row?.pricing?.taxRate)}</td>
                      <td className="p-3">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                          {row.status || 'active'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button type="button" variant="outline" size="sm" onClick={() => onStartEdit(row)}>
                          <PencilLine className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {activeRow && (
        <Card>
          <CardContent className="p-4 md:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Edit: {activeRow.service_name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{activeRow.service_id}</p>
              </div>
              <Button type="button" variant="outline" onClick={onCancelEdit}>Cancel</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-sm text-gray-700">
                Currency
                <input
                  type="text"
                  value={formState.currency}
                  onChange={(event) => onFieldChange('currency', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                List Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.listPrice}
                  onChange={(event) => onFieldChange('listPrice', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Sale Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.salePrice}
                  onChange={(event) => onFieldChange('salePrice', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="text-sm text-gray-700">
                Tax Rate (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formState.taxRate}
                  onChange={(event) => onFieldChange('taxRate', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Advance Payment (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formState.advancePaymentPercent}
                  onChange={(event) => onFieldChange('advancePaymentPercent', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Billing Cycle
                <select
                  value={formState.billingCycle}
                  onChange={(event) => onFieldChange('billingCycle', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                >
                  <option value="one_time">One Time</option>
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </label>
              <label className="text-sm text-gray-700">
                Status
                <select
                  value={formState.status}
                  onChange={(event) => onFieldChange('status', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="draft">Draft</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-sm text-gray-700">
                Cancellation Window (Hours)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.cancellationWindowHours}
                  onChange={(event) => onFieldChange('cancellationWindowHours', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
              <label className="text-sm text-gray-700">
                Cancellation Fee Type
                <select
                  value={formState.cancellationFeeType}
                  onChange={(event) => onFieldChange('cancellationFeeType', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                >
                  <option value="none">None</option>
                  <option value="percentage">Percentage</option>
                  <option value="flat">Flat</option>
                </select>
              </label>
              <label className="text-sm text-gray-700">
                Cancellation Fee Value
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.cancellationFeeValue}
                  onChange={(event) => onFieldChange('cancellationFeeValue', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 mt-6">
                <input
                  type="checkbox"
                  checked={Boolean(formState.rescheduleAllowed)}
                  onChange={(event) => onFieldChange('rescheduleAllowed', event.target.checked)}
                />
                Reschedule Allowed
              </label>
              <label className="text-sm text-gray-700">
                Reschedule Window (Hours)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formState.rescheduleWindowHours}
                  onChange={(event) => onFieldChange('rescheduleWindowHours', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            </div>

            <label className="text-sm text-gray-700 block">
              Refund Policy
              <textarea
                rows={3}
                value={formState.refundPolicyText}
                onChange={(event) => onFieldChange('refundPolicyText', event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>

            <label className="text-sm text-gray-700 block">
              Terms & Conditions
              <textarea
                rows={4}
                value={formState.termsAndConditions}
                onChange={(event) => onFieldChange('termsAndConditions', event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>

            <div className="flex justify-end">
              <Button type="button" onClick={onSave} disabled={saving}>
                {saving ? <LoadingSpinner size="sm" className="mr-2 text-white" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

const ServicePricingPoliciesPage: React.FC = () => (
  <Suspense
    fallback={
      <div className="py-16 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    }
  >
    <ServicePricingPoliciesPageContent />
  </Suspense>
);

export default ServicePricingPoliciesPage;

