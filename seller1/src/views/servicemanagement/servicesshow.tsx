'use client';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  NAV_STATE_KEYS,
  setNavigationState,
  type EditServiceNavigationState,
  type ServicePricingHighlightNavigationState
} from '@/lib/navigation-state';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { changeServiceStatus, deleteService, getServices } from '@/services/serviceService';
import { buildAtoZDetails, findFirstValue, formatValue, getImageList } from '@/lib/entityCardUtils';
import { formatTaxonomyList, normalizeTaxonomyValues } from '@/lib/taxonomy';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { FormSelect } from '@/components/ui/form-select';
import StatusBadge from '@/components/common/StatusBadge';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import FilterBar from '@/components/common/FilterBar';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import {
  Plus,
  Package,
  CheckCircle,
  XCircle,
  MapPin,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  ImageIcon,
  Layers,
  AlertCircle,
  ChevronDown
} from 'lucide-react';

interface Service {
  service_id?: string | number;
  _id?: string;
  service_name?: string;
  serviceName?: string;
  service_description?: string;
  description?: string;
  service_status?: 'active' | 'inactive';
  status?: 'active' | 'inactive';
  categories?: string[];
  subcategories?: string[];
  service_price?: number;
  location?: string;
  service_images?: any[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

interface ServiceCardProps {
  service: Service;
  onEdit: (service: Service) => void;
  onRequestDelete: (service: Service) => void;
  onChangeStatus: (serviceId: string, status: string) => void;
  onUpdatePrice: (service: Service) => void;
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  onEdit,
  onRequestDelete,
  onChangeStatus,
  onUpdatePrice
}) => {
  const serviceIdentifier = String(service.service_id || service._id || '');
  const imageList = getImageList(service);
  const details = buildAtoZDetails(service, {
    excludeKeys: ['images', 'imageUrls', '__v']
  });

  const priceSnapshot = findFirstValue(service, [
    'pricing.salePrice',
    'pricing.listPrice',
    'service_price',
    'price',
    'basePrice',
    'baseConsultationFee',
    'packageFee',
    'hourlyRate'
  ]);

  const serviceName = service.serviceName || service.service_name || 'Untitled Service';
  const serviceStatus = service.status || service.service_status || 'inactive';
  const itemCategories = normalizeTaxonomyValues(service.categories);
  const itemSubcategories = normalizeTaxonomyValues(service.subcategories);
  const serviceDescription = service.description || service.service_description;

  return (
    <Card className="hover:shadow-md transition-all duration-200 border-l-4 border-l-blue-500">
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          <div className="flex-1 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold text-foreground break-words line-clamp-2">
                  {serviceName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge status={serviceStatus} />
                  {itemCategories.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-medium">
                      <Layers className="w-3 h-3" aria-hidden="true" />
                      {formatTaxonomyList(itemCategories)}
                    </span>
                  )}
                  {itemSubcategories.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 text-xs font-medium">
                      {formatTaxonomyList(itemSubcategories)}
                    </span>
                  )}
                  {service.location && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-green-50 text-green-700 text-xs font-medium">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      {service.location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground break-words line-clamp-2">
              {serviceDescription || 'No description provided'}
            </p>

            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Price Snapshot</p>
                <p className="text-sm font-medium text-blue-950 break-words">{formatValue(priceSnapshot)}</p>
              </div>
              <div className="text-right">
                <span className="text-xl font-bold text-blue-950">₹ {Number(priceSnapshot || 0).toFixed(2)}</span>
                <span className="text-xs text-blue-700 ml-1.5">starting from</span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground bg-muted/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">
                  <span className="font-medium text-foreground">Created:</span>{' '}
                  {service.createdAt ? new Date(service.createdAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">
                  <span className="font-medium text-foreground">Updated:</span>{' '}
                  {service.updatedAt ? new Date(service.updatedAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5 min-w-0">
                <CheckCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                <span className="truncate font-mono text-xs">
                  <span className="font-medium text-foreground font-sans">ID:</span> {serviceIdentifier || '-'}
                </span>
              </div>
            </div>

            {imageList.length > 0 && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  Images ({imageList.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {imageList.slice(0, 4).map((imageUrl, imageIndex) => (
                    <a
                      key={`${serviceIdentifier}-image-${imageIndex}`}
                      href={imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`View image ${imageIndex + 1} for ${serviceName}`}
                      className="w-16 h-16 rounded-lg overflow-hidden border border-border hover:ring-2 hover:ring-blue-500 transition-all"
                    >
                      <img
                        src={buildCloudinaryUrl(imageUrl, { width: 128, height: 128, crop: 'fill' })}
                        alt={`${serviceName} thumbnail ${imageIndex + 1}`}
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        onError={(event) => {
                          const target = event.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.nextSibling && (target.nextSibling as HTMLElement).classList.remove('hidden');
                        }}
                      />
                      <div className="hidden w-full h-full bg-muted flex items-center justify-center">
                        <ImageIcon className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </a>
                  ))}
                  {imageList.length > 4 && (
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center text-xs text-muted-foreground font-medium">
                      +{imageList.length - 4}
                    </div>
                  )}
                </div>
              </div>
            )}

            {details.length > 0 && (
              <details className="group pt-2 border-t border-border">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-foreground hover:text-primary">
                  <span>View all service attributes ({details.length} fields)</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="mt-3 max-h-64 overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {details.map((detail: any) => (
                      <div key={`${serviceIdentifier}-${detail.key}`} className="flex items-start gap-2 text-xs">
                        <span className="font-medium text-foreground min-w-[130px]">{detail.label}:</span>
                        <span className="text-muted-foreground break-words">{detail.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            )}
          </div>

          <div className="lg:w-60 bg-muted/30 lg:border-l border-t lg:border-t-0 border-border p-4 flex flex-col gap-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Actions</p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onUpdatePrice(service)}
              className="w-full justify-start gap-2"
            >
              <Package className="w-4 h-4" aria-hidden="true" />
              Update Price
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEdit(service)}
              className="w-full justify-start gap-2"
            >
              <Edit2 className="w-4 h-4" aria-hidden="true" />
              Edit Service
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={() => serviceIdentifier && onRequestDelete(service)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Delete Service
            </Button>

            <div className="pt-2 mt-auto">
              <FormSelect
                label="Status"
                value={serviceStatus}
                onChange={(event) => {
                  const nextStatus = Array.isArray(event.target.value) ? event.target.value[0] : event.target.value;
                  if (serviceIdentifier && nextStatus) onChangeStatus(serviceIdentifier, nextStatus);
                }}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ]}
                placeholder="Select status"
                labelClassName="text-xs text-muted-foreground"
                selectClassName="py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface ServicesPageProps {
  token?: string;
  currentUser?: any;
}

const ServicesPage: React.FC<ServicesPageProps> = () => {
  const { token, currentUser } = useAuth() as any;
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [pendingDeleteService, setPendingDeleteService] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = async () => {
    if (!token) return;

    setLoading(true);
    setError(null);
    try {
      const shop_id = currentUser?.shop_id;
      const response = await getServices({
        token,
        searchParams: shop_id ? { shop_id } : {}
      });
      setServices(response.services || []);
    } catch (err: any) {
      const message = err?.message || 'Failed to load services';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [token, currentUser?.shop_id]);

  const handleConfirmDelete = async () => {
    if (!token || !pendingDeleteService) return;
    const service_id = String(pendingDeleteService.service_id || pendingDeleteService._id || '');
    if (!service_id) return;

    setDeleting(true);
    try {
      await deleteService({ token, service_id });
      setServices((previous) =>
        previous.filter((item) => String(item.service_id || item._id) !== service_id)
      );
      toast.success('Service deleted successfully');
      setPendingDeleteService(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete service');
    } finally {
      setDeleting(false);
    }
  };

  const onChangeStatus = async (service_id: string, status: string) => {
    if (!token) return;

    try {
      const response: any = await changeServiceStatus({ token, service_id, service_status: status });
      setServices((previous) =>
        previous.map((item) => (String(item.service_id || item._id) === service_id ? response.service : item))
      );
      toast.success('Service status updated successfully');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update service status');
    }
  };

  const onEditService = (service: Service) => {
    setNavigationState<EditServiceNavigationState<Service>>(NAV_STATE_KEYS.EDIT_SERVICE, { service });
    router.push(`/seller/services/${service.service_id || service._id}/edit`);
  };

  const onUpdateServicePrice = (service: Service) => {
    const primaryServiceId = String(service?.service_id || '').trim();
    const alternateServiceId = String(service?._id || '').trim();
    const serviceIdentifier = primaryServiceId || alternateServiceId;

    if (!serviceIdentifier) {
      toast.error('Unable to open price editor for this service');
      return;
    }

    const queryParams = new URLSearchParams();
    queryParams.set('service_id', serviceIdentifier);
    if (alternateServiceId && alternateServiceId !== serviceIdentifier) {
      queryParams.set('alt_service_id', alternateServiceId);
    }

    setNavigationState<ServicePricingHighlightNavigationState>(NAV_STATE_KEYS.SERVICE_PRICING_HIGHLIGHT, {
      highlight_service_id: serviceIdentifier,
      highlight_service_alt_id: alternateServiceId || undefined,
      highlight_service_ids: [serviceIdentifier, alternateServiceId].filter(Boolean),
      highlight_service_name: service?.service_name || service?.serviceName || ''
    });

    router.push(`/seller/services/pricing?${queryParams.toString()}`);
  };

  const activeCount = services.filter((item) => (item.status || item.service_status) === 'active').length;
  const inactiveCount = services.filter((item) => (item.status || item.service_status) === 'inactive').length;

  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return services.filter((item) => {
      const status = String(item.status || item.service_status || 'inactive').toLowerCase();
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!query) return true;

      const name = String(item.serviceName || item.service_name || '').toLowerCase();
      const cats = normalizeTaxonomyValues(item.categories).join(' ').toLowerCase();
      const subs = normalizeTaxonomyValues(item.subcategories).join(' ').toLowerCase();
      const id = String(item.service_id || item._id || '').toLowerCase();
      return name.includes(query) || cats.includes(query) || subs.includes(query) || id.includes(query);
    });
  }, [services, searchQuery, statusFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Services"
        subtitle="Manage and add services based on your seller subcategories."
        variant="gradient"
        onRefresh={loadServices}
        isRefreshing={loading}
        actions={
          <Button asChild size="sm" className="gap-2 rounded-xl">
            <Link href="/seller/services/add">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Service
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          icon={Package}
          label="Total Services"
          value={services.length}
          colorClass="bg-blue-50 border-blue-100 text-blue-600"
          variant="bordered"
        />
        <MetricCard
          icon={CheckCircle}
          label="Active Services"
          value={activeCount}
          colorClass="bg-green-50 border-green-100 text-green-600"
          variant="bordered"
        />
        <MetricCard
          icon={XCircle}
          label="Inactive Services"
          value={inactiveCount}
          colorClass="bg-slate-50 border-slate-200 text-slate-600"
          variant="bordered"
        />
      </div>

      {error && (
        <ErrorState
          message={error}
          onRetry={loadServices}
          retrying={loading}
          compact
        />
      )}

      {services.length > 0 && (
        <Card className="rounded-2xl border-border">
          <CardContent className="p-4">
            <FilterBar
              searchPlaceholder="Search services by name, categories, or ID..."
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              filters={[
                {
                  key: 'status',
                  value: statusFilter,
                  onChange: (val) => setStatusFilter(val as 'all' | 'active' | 'inactive'),
                  title: 'Filter by status',
                  options: [
                    { value: 'all', label: 'All Statuses' },
                    { value: 'active', label: 'Active' },
                    { value: 'inactive', label: 'Inactive' }
                  ]
                }
              ]}
            />
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <LoadingSpinner size="lg" className="mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading services...</p>
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No services found"
          description="Get started by adding your first service. Services help you showcase what you offer to customers."
          actionLabel="Add Your First Service"
          onAction={() => router.push('/seller/services/add')}
        />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No matching services"
          description="Try clearing your search or changing the status filter."
          actionLabel="Clear Filters"
          onAction={() => {
            setSearchQuery('');
            setStatusFilter('all');
          }}
          compact
        />
      ) : (
        <div className="space-y-4">
          {filteredServices.map((service) => (
            <ServiceCard
              key={service.service_id || service._id}
              service={service}
              onEdit={onEditService}
              onUpdatePrice={onUpdateServicePrice}
              onRequestDelete={setPendingDeleteService}
              onChangeStatus={onChangeStatus}
            />
          ))}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(pendingDeleteService)}
        onClose={() => !deleting && setPendingDeleteService(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Service"
        message={`Are you sure you want to delete "${pendingDeleteService?.serviceName || pendingDeleteService?.service_name || 'this service'}"? This action cannot be undone.`}
        confirmText="Delete Service"
        variant="destructive"
        submitting={deleting}
      />
    </div>
  );
};

export default ServicesPage;
