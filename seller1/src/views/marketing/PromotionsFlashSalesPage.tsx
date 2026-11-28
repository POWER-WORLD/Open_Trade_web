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
  const [offers, setOffers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<any | null>(null);
  const [formState, setFormState] = useState(DEFAULT_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);

  // Catalog items lists for targets selection
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [catalogServices, setCatalogServices] = useState<any[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  const fetchOffers = async () => {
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
      const response = await getOffers({ token, searchParams: filters });
      setOffers(Array.isArray(response?.offers) ? response.offers : []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load offers');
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

  const handleDeleteOffer = async (offer: any) => {
    if (!token) return;
    const offerTitle = offer.offer_title;
    if (!window.confirm(`Are you sure you want to delete offer '${offerTitle}'?`)) return;

    try {
      await deleteOffer({ token, offer_id: offer.offer_id });
      toast.success('Offer deleted');
      fetchOffers();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete offer');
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
      render: (row: any) => {
        const currentStatus = row.offer_status || 'active';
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
              row.offer_status === 'active' ? 'text-emerald-600 border-emerald-100' : 'text-slate-400 border-slate-200'
            }`}
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            title="Edit Offer"
            onClick={() => handleOpenEditModal(row)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            title="Delete Offer"
            onClick={() => handleDeleteOffer(row)}
            className="p-1.5 rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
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
        badgeText="Flash Sales Manager"
        badgeIcon={<Percent className="h-3.5 w-3.5" />}
        actions={
          <Button onClick={handleOpenCreateModal} className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 flex items-center gap-1.5 rounded-xl py-2 px-4">
            <Plus className="w-4 h-4" />
            Add Promotion
          </Button>
        }
      />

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

      {/* Creation / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 relative">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500" />
            
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingOffer ? 'Edit Promotion Deal' : 'Add New Promotion Deal'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">Specify catalog items and scheduled discount rates.</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition p-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Promotion Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clearance Sale, Black Friday Week"
                  value={formState.offer_title}
                  onChange={(e) => setFormState({ ...formState, offer_title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Description</label>
                <input
                  type="text"
                  placeholder="e.g. 20% price cut on select catalog items"
                  value={formState.offer_description}
                  onChange={(e) => setFormState({ ...formState, offer_description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                {/* Discount Type */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Deal Type</label>
                  <select
                    value={formState.offer_discount_type}
                    onChange={(e) => setFormState({ ...formState, offer_discount_type: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="percentage">Percentage Off (%)</option>
                    <option value="flat">Flat Price Cut (INR)</option>
                    <option value="buy_x_get_y">Buy X Get Y Deal</option>
                  </select>
                </div>

                {/* Discount Value */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Discount Value *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="e.g. 20"
                    value={formState.offer_discount_value || ''}
                    onChange={(e) => setFormState({ ...formState, offer_discount_value: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Status</label>
                  <select
                    value={formState.offer_status}
                    onChange={(e) => setFormState({ ...formState, offer_status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                {/* Start Date */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Launch Date</label>
                  <input
                    type="date"
                    value={formState.offer_valid_from}
                    onChange={(e) => setFormState({ ...formState, offer_valid_from: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>

                {/* End Date */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Closure Date</label>
                  <input
                    type="date"
                    value={formState.offer_valid_until}
                    onChange={(e) => setFormState({ ...formState, offer_valid_until: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              {/* Scope Selection */}
              <div className="border-t border-slate-100 pt-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Applicable To</label>
                <select
                  value={formState.applicableTo}
                  onChange={(e) => setFormState({ ...formState, applicableTo: e.target.value as any, targetIds: [] })}
                  className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                >
                  <option value="all">Entire Catalog (All items in shop)</option>
                  <option value="products">Specific Products only</option>
                  <option value="services">Specific Services only</option>
                </select>
              </div>

              {/* Target Items Checklist */}
              {formState.applicableTo !== 'all' && (
                <div className="space-y-2 border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Select Target {formState.applicableTo === 'products' ? 'Products' : 'Services'} *
                  </span>
                  
                  {loadingCatalog ? (
                    <div className="py-6 flex items-center justify-center">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : formState.applicableTo === 'products' ? (
                    catalogProducts.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">No products found in your catalog. Please add products first.</p>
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
                              className="flex items-center gap-2.5 w-full text-left p-2.5 hover:bg-slate-100/50 rounded-xl transition cursor-pointer text-xs"
                            >
                              {isSelected ? <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" /> : <Square className="w-4 h-4 text-slate-300 shrink-0" />}
                              <div className="truncate">
                                <p className="font-semibold text-slate-800 truncate">{p.product_name || p.productName}</p>
                                <p className="text-[10px] text-slate-500 truncate">{product_id}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )
                  ) : (
                    catalogServices.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">No services found in your catalog. Please add services first.</p>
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
                              className="flex items-center gap-2.5 w-full text-left p-2.5 hover:bg-slate-100/50 rounded-xl transition cursor-pointer text-xs"
                            >
                              {isSelected ? <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" /> : <Square className="w-4 h-4 text-slate-300 shrink-0" />}
                              <div className="truncate">
                                <p className="font-semibold text-slate-800 truncate">{s.service_name || s.serviceName}</p>
                                <p className="text-[10px] text-slate-500 truncate">{service_id}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              )}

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
                  {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Save Offer'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromotionsFlashSalesPage;
