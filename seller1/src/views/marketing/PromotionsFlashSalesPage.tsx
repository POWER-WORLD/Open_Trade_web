import React, { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Percent, Plus, Pencil, Trash2, Power, X, Calendar, Layers, CheckSquare, Square } from 'lucide-react';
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
import { getProducts } from '@/services/productService';
import { getServices } from '@/services/serviceService';
import {
  getOffers,
  createOffer,
  updateOffer,
  deleteOffer,
  changeOfferStatus
} from '@/services/promotionsService';

const DEFAULT_FORM_STATE = {
  offer_title: '',
  offer_description: '',
  offer_discount_type: 'percentage' as 'percentage' | 'flat' | 'buy_x_get_y',
  offer_discount_value: 0,
  applicableTo: 'all' as 'all' | 'products' | 'services',
  targetIds: [] as string[],
  offer_valid_from: '',
  offer_valid_until: '',
  offer_status: 'active' as 'active' | 'inactive'
};

const PromotionsFlashSalesPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<any | null>(null);
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteOffer, setPendingDeleteOffer] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  // Catalog items lists for targets selection
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [catalogServices, setCatalogServices] = useState<any[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const fetchOffers = async () => {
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
      const response = await getOffers({ token, searchParams: filters });
      setOffers(Array.isArray(response?.offers) ? response.offers : []);
    } catch (err: any) {
      const message = err?.message || 'Failed to load offers';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalogData = async () => {
    if (!token) return;
    setLoadingCatalog(true);
    try {
      const [prodRes, servRes] = await Promise.allSettled([
        getProducts({ token }),
        getServices({ token })
      ]);

      if (prodRes.status === 'fulfilled') {
        setCatalogProducts(Array.isArray(prodRes.value?.products) ? prodRes.value.products : []);
      }
      if (servRes.status === 'fulfilled') {
        setCatalogServices(Array.isArray(servRes.value?.services) ? servRes.value.services : []);
      }
    } catch (err) {
      console.error('Failed to load catalog options', err);
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, [token, statusFilter]);

  useEffect(() => {
    if (modalOpen) {
      fetchCatalogData();
    }
  }, [modalOpen, token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOffers();
  };

  const handleOpenCreateModal = () => {
    setEditingOffer(null);
    setFormState(DEFAULT_FORM_STATE);
    setModalOpen(true);
  };

  const handleOpenEditModal = (offer: any) => {
    setEditingOffer(offer);
    const title = offer.offer_title || '';
    const description = offer.offer_description || '';
    const discountType = offer.offer_discount_type || 'percentage';
    const discountValue = offer.offer_discount_value ?? 0;
    const validFrom = offer.offer_valid_from;
    const validUntil = offer.offer_valid_until;
    const rawStatus = offer.offer_status || 'active';
    const status = rawStatus === 'expired' ? 'active' : rawStatus;

    setFormState({
      offer_title: title,
      offer_description: description,
      offer_discount_type: discountType,
      offer_discount_value: discountValue,
      applicableTo: offer.applicableTo || 'all',
      targetIds: Array.isArray(offer.targetIds) ? offer.targetIds : [],
      offer_valid_from: validFrom ? new Date(validFrom).toISOString().split('T')[0] : '',
      offer_valid_until: validUntil ? new Date(validUntil).toISOString().split('T')[0] : '',
      offer_status: status
    });
    setModalOpen(true);
  };

  const handleToggleStatus = async (offer: any) => {
    if (!token) return;
    const currentStatus = offer.offer_status || 'active';
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      await changeOfferStatus({ token, offer_id: offer.offer_id, status: nextStatus });
      toast.success(`Offer set to ${nextStatus}`);
      fetchOffers();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update offer status');
    }
  };

  const handleConfirmDeleteOffer = async () => {
    if (!token || !pendingDeleteOffer) return;
    setDeleting(true);
    try {
      await deleteOffer({ token, offer_id: pendingDeleteOffer.offer_id });
      toast.success('Offer deleted');
      setPendingDeleteOffer(null);
      fetchOffers();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete offer');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleTarget = (id: string) => {
    setFormState((prev) => {
      const isSelected = prev.targetIds.includes(id);
      const nextTargetIds = isSelected
        ? prev.targetIds.filter((tId) => tId !== id)
        : [...prev.targetIds, id];
      return {
        ...prev,
        targetIds: nextTargetIds
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const title = formState.offer_title.trim();
    const discountVal = Number(formState.offer_discount_value);
    if (!title) {
      toast.error('Offer title is required');
      return;
    }
    if (discountVal <= 0) {
      toast.error('Discount value must be greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      const validFrom = formState.offer_valid_from ? new Date(formState.offer_valid_from).toISOString() : null;
      const validUntil = formState.offer_valid_until ? new Date(formState.offer_valid_until).toISOString() : null;

      const payload = {
        offer_title: title,
        offer_description: formState.offer_description.trim(),
        offer_discount_type: formState.offer_discount_type,
        offer_discount_value: discountVal,
        applicableTo: formState.applicableTo,
        targetIds: formState.applicableTo === 'all' ? [] : formState.targetIds,
        offer_valid_from: validFrom,
        offer_valid_until: validUntil,
        offer_status: formState.offer_status
      };

      if (editingOffer) {
        await updateOffer({
          token,
          offer_id: editingOffer.offer_id,
          payload
        });
        toast.success('Offer updated successfully');
      } else {
        await createOffer({
          token,
          payload
        });
        toast.success('Offer created successfully');
      }

      setModalOpen(false);
      fetchOffers();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save offer');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Offer / Promotion',
      render: (row: any) => (
        <div>
          <p className="font-semibold text-slate-900">{row.offer_title}</p>
          {row.offer_description && (
            <p className="text-xs text-slate-500 mt-0.5">{row.offer_description}</p>
          )}
        </div>
      )
    },
    {
      key: 'discount',
      label: 'Discount / Deal',
      render: (row: any) => {
        const val = row.offer_discount_value ?? 0;
        const type = row.offer_discount_type;
        if (type === 'percentage') {
          return <span className="font-semibold text-indigo-600">{val}% Off</span>;
        }
        if (type === 'flat') {
          return <span className="font-semibold text-emerald-600">{formatCurrency(val)} Off</span>;
        }
        return <span className="font-semibold text-purple-600">Buy X Get Y (Value: {val})</span>;
      }
    },
    {
      key: 'applicableTo',
      label: 'Scope / Targets',
      render: (row: any) => {
        const scope = row.applicableTo || 'all';
        const targetCount = Array.isArray(row.targetIds) ? row.targetIds.length : 0;
        return (
          <div className="text-xs flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="capitalize font-medium">
              {scope === 'all' ? 'Whole Shop Catalog' : `${scope} (${targetCount} selected)`}
            </span>
          </div>
        );
      }
    },
    {
      key: 'validity',
      label: 'Campaign Period',
      render: (row: any) => {
        const from = row.offer_valid_from ? new Date(row.offer_valid_from).toLocaleDateString() : 'Start Immediately';
        const until = row.offer_valid_until ? new Date(row.offer_valid_until).toLocaleDateString() : 'Continuous';
        return (
          <div className="text-xs text-slate-600 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{from} – {until}</span>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => <StatusBadge status={row.offer_status || 'active'} />
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            title="Toggle Status"
            aria-label={`Toggle status for ${row.offer_title}`}
            onClick={() => handleToggleStatus(row)}
            className={`p-1.5 rounded-lg border transition hover:bg-slate-50 cursor-pointer ${
              row.offer_status === 'active' ? 'text-emerald-600 border-emerald-100' : 'text-slate-400 border-slate-200'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Edit Offer"
            aria-label={`Edit ${row.offer_title}`}
            onClick={() => handleOpenEditModal(row)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Delete Offer"
            aria-label={`Delete ${row.offer_title}`}
            onClick={() => setPendingDeleteOffer(row)}
            className="p-1.5 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )
    }
  ];

  const mappedOffers = useMemo(() => {
    return offers.map((o) => ({
      ...o,
      id: o.offer_id
    }));
  }, [offers]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Promotions & Deals"
        subtitle="Configure seasonal campaigns, set flash sale durations, and assign targeted items or collection discounts."
        onRefresh={fetchOffers}
        isRefreshing={loading}
        actions={
          <Button size="sm" onClick={handleOpenCreateModal} className="rounded-xl gap-1.5">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Promotion
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchOffers} retrying={loading} compact />
      )}

      <Card>
        <CardContent className="p-6 space-y-6">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            onSearchSubmit={handleSearchSubmit}
            searchPlaceholder="Search promotions by campaign title..."
            filters={[
              {
                key: 'status',
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: 'all', label: 'All Status' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ],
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
              data={mappedOffers}
              pagination={{
                page,
                limit: 10,
                total: mappedOffers.length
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
        title={editingOffer ? 'Edit Promotion Deal' : 'Add New Promotion Deal'}
        description="Specify catalog items and scheduled discount rates."
        icon={Percent}
        iconColorClass="bg-pink-50 text-pink-600"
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
              form="offer-editor-form"
              disabled={submitting}
              className="rounded-xl min-w-[120px]"
            >
              {submitting ? <LoadingSpinner size="sm" className="text-primary-foreground" /> : 'Save Offer'}
            </Button>
          </>
        }
      >
        <form id="offer-editor-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div>
                <label htmlFor="offerTitleInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Promotion Title *</label>
                <input
                  id="offerTitleInput"
                  type="text"
                  required
                  placeholder="e.g. Clearance Sale, Black Friday Week"
                  value={formState.offer_title}
                  onChange={(e) => setFormState({ ...formState, offer_title: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                />
              </div>

              {/* Description */}
              <div>
                <label htmlFor="offerDescriptionInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Description</label>
                <input
                  id="offerDescriptionInput"
                  type="text"
                  placeholder="e.g. 20% price cut on select catalog items"
                  value={formState.offer_description}
                  onChange={(e) => setFormState({ ...formState, offer_description: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border pt-4">
                {/* Discount Type */}
                <div>
                  <label htmlFor="offerDealType" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Deal Type</label>
                  <select
                    id="offerDealType"
                    value={formState.offer_discount_type}
                    onChange={(e) => setFormState({ ...formState, offer_discount_type: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  >
                    <option value="percentage">Percentage Off (%)</option>
                    <option value="flat">Flat Price Cut (INR)</option>
                    <option value="buy_x_get_y">Buy X Get Y Deal</option>
                  </select>
                </div>

                {/* Discount Value */}
                <div>
                  <label htmlFor="offerDiscountValue" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Discount Value *</label>
                  <input
                    id="offerDiscountValue"
                    type="number"
                    required
                    min="0"
                    placeholder="e.g. 20"
                    value={formState.offer_discount_value || ''}
                    onChange={(e) => setFormState({ ...formState, offer_discount_value: Number(e.target.value) })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                {/* Status */}
                <div>
                  <label htmlFor="offerStatusInput" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Status</label>
                  <select
                    id="offerStatusInput"
                    value={formState.offer_status}
                    onChange={(e) => setFormState({ ...formState, offer_status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-4">
                {/* Start Date */}
                <div>
                  <label htmlFor="offerValidFrom" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Launch Date</label>
                  <input
                    id="offerValidFrom"
                    type="date"
                    value={formState.offer_valid_from}
                    onChange={(e) => setFormState({ ...formState, offer_valid_from: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>

                {/* End Date */}
                <div>
                  <label htmlFor="offerValidUntil" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Closure Date</label>
                  <input
                    id="offerValidUntil"
                    type="date"
                    value={formState.offer_valid_until}
                    onChange={(e) => setFormState({ ...formState, offer_valid_until: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                  />
                </div>
              </div>

              {/* Scope Selection */}
              <div className="border-t border-border pt-4">
                <label htmlFor="offerApplicableTo" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Applicable To</label>
                <select
                  id="offerApplicableTo"
                  value={formState.applicableTo}
                  onChange={(e) => setFormState({ ...formState, applicableTo: e.target.value as any, targetIds: [] })}
                  className="w-full cursor-pointer rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none transition focus:border-primary"
                >
                  <option value="all">Entire Catalog (All items in shop)</option>
                  <option value="products">Specific Products only</option>
                  <option value="services">Specific Services only</option>
                </select>
              </div>

              {/* Target Items Checklist */}
              {formState.applicableTo !== 'all' && (
                <div className="space-y-2 border border-border rounded-2xl p-4 bg-muted/30">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    Select Target {formState.applicableTo === 'products' ? 'Products' : 'Services'} *
                  </span>

                  {loadingCatalog ? (
                    <div className="py-6 flex items-center justify-center">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : formState.applicableTo === 'products' ? (
                    catalogProducts.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2">No products found in your catalog. Please add products first.</p>
                    ) : (
                      <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-2">
                        {catalogProducts.map((p) => {
                          const product_id = p.product_id || p._id;
                          const isSelected = formState.targetIds.includes(product_id);
                          return (
                            <button
                              key={product_id}
                              type="button"
                              onClick={() => handleToggleTarget(product_id)}
                              className="flex items-center gap-2.5 w-full text-left p-2.5 hover:bg-muted rounded-xl transition cursor-pointer text-xs"
                            >
                              {isSelected ? <CheckSquare className="w-4 h-4 text-primary shrink-0" aria-hidden="true" /> : <Square className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />}
                              <div className="truncate">
                                <p className="font-semibold text-foreground truncate">{p.product_name || p.productName}</p>
                                <p className="text-xs text-muted-foreground truncate">{product_id}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    catalogServices.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2">No services found in your catalog. Please add services first.</p>
                    ) : (
                      <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-2">
                        {catalogServices.map((s) => {
                          const service_id = s.service_id || s._id;
                          const isSelected = formState.targetIds.includes(service_id);
                          return (
                            <button
                              key={service_id}
                              type="button"
                              onClick={() => handleToggleTarget(service_id)}
                              className="flex items-center gap-2.5 w-full text-left p-2.5 hover:bg-muted rounded-xl transition cursor-pointer text-xs"
                            >
                              {isSelected ? <CheckSquare className="w-4 h-4 text-primary shrink-0" aria-hidden="true" /> : <Square className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />}
                              <div className="truncate">
                                <p className="font-semibold text-foreground truncate">{s.service_name || s.serviceName}</p>
                                <p className="text-xs text-muted-foreground truncate">{service_id}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              )}
        </form>
      </BaseModal>

      <ConfirmationModal
        isOpen={Boolean(pendingDeleteOffer)}
        onClose={() => !deleting && setPendingDeleteOffer(null)}
        onConfirm={handleConfirmDeleteOffer}
        title="Delete Promotion"
        message={`Are you sure you want to delete offer "${pendingDeleteOffer?.offer_title || ''}"? This action cannot be undone.`}
        confirmText="Delete Offer"
        variant="destructive"
        submitting={deleting}
      />
    </div>
  );
};

export default PromotionsFlashSalesPage;
