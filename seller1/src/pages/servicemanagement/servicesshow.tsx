'use client';
import dynamic from 'next/dynamic';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { changeServiceStatus, deleteService, getServices } from '@/services/serviceService';
import { buildAtoZDetails, findFirstValue, formatValue, getImageList } from '@/lib/entityCardUtils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { FormSelect } from '@/components/ui/form-select';
import StatusBadge from '@/components/common/StatusBadge';
import {
  Plus,
  RefreshCw,
  Package,
  CheckCircle,
  XCircle,
  MapPin,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  ImageIcon,
  Layers
} from 'lucide-react';

// Types
interface Service {
  service_id?: string | number;
  _id?: string;
  serviceName: string;
  description?: string;
  status: 'active' | 'inactive';
  category?: string;
  subcategory?: string;
  location?: string;
  price?: number;
  basePrice?: number;
  baseConsultationFee?: number;
  packageFee?: number;
  hourlyRate?: number;
  createdAt?: string;
  updatedAt?: string;
  images?: any[];
  imageUrls?: any[];
  [key: string]: any;
}

interface StatCardProps {
  icon: any;
  label: string;
  value: number | string;
  colorClass: string;
}

interface ServiceCardProps {
  service: Service;
  onEdit: (service: Service) => void;
  onDelete: (serviceId: string | number) => void;
  onChangeStatus: (serviceId: string | number, status: string) => void;
  onUpdatePrice: (service: Service) => void;
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, label, value, colorClass }) => (
  <Card className="hover:shadow-md transition-shadow duration-200">
    <CardContent className="p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colorClass}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-gray-500 font-medium">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

// Type assertions for UI components
const ButtonAny: any = Button as any;
const FormSelectAny: any = FormSelect as any;

const ServiceCard: React.FC<ServiceCardProps> = ({ service, onEdit, onDelete, onChangeStatus, onUpdatePrice }) => {
  const serviceIdentifier = service.service_id || service._id;
  const imageList = getImageList(service);
  const details = buildAtoZDetails(service, {
    excludeKeys: ['images', 'imageUrls', '__v']
  });

  const priceSnapshot = findFirstValue(service, [
    'pricing.salePrice',
    'pricing.listPrice',
    'price',
    'basePrice',
    'baseConsultationFee',
    'packageFee',
    'hourlyRate'
  ]);

  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-l-4 border-l-blue-500">
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          <div className="flex-1 p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold text-gray-900 break-words line-clamp-2">
                  {service.serviceName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge status={service.status} className="" />
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <Layers className="w-3 h-3" />
                    {service.category || 'Uncategorized'}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-600 break-words line-clamp-2 mb-3">
              {service.description || 'No description provided'}
            </p>

            <div className="mb-4">
              <span className="text-2xl font-bold text-gray-900">₹ {Number(priceSnapshot || 0).toFixed(2)}</span>
              <span className="text-xs text-gray-500 ml-2">starting from</span>
            </div>

            <div className="mb-4 rounded-md border border-blue-200 bg-blue-50 px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">Price Snapshot</p>
              <p className="text-sm text-blue-900 break-words">{formatValue(priceSnapshot)}</p>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {service.category && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-medium">
                  <Package className="w-3 h-3" />
                  {service.category}
                </span>
              )}
              {service.subcategory && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 text-xs font-medium">
                  {service.subcategory}
                </span>
              )}
              {service.location && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-green-50 text-green-700 text-xs font-medium">
                  <MapPin className="w-3 h-3" />
                  {service.location}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-600 bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate">
                  <span className="font-medium text-gray-700">Created:</span>{' '}
                  {service.createdAt ? new Date(service.createdAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate">
                  <span className="font-medium text-gray-700">Updated:</span>{' '}
                  {service.updatedAt ? new Date(service.updatedAt).toLocaleDateString() : '-'}
                </span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-gray-400" />
                <span className="truncate font-mono text-[10px]">
                  <span className="font-medium text-gray-700">ID:</span> {serviceIdentifier || '-'}
                </span>
              </div>
            </div>

            {(imageList.length > 0 || details.length > 0) && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                {imageList.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Images ({imageList.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {imageList.slice(0, 4).map((imageUrl, imageIndex) => (
                        <a
                          key={`${serviceIdentifier}-image-${imageIndex}`}
                          href={imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-16 h-16 rounded-lg overflow-hidden border hover:ring-2 hover:ring-blue-500 transition-all"
                        >
                          <img
                            src={imageUrl}
                            alt={`Service image ${imageIndex + 1}`}
                            className="w-full h-full object-cover"
                            onError={(event) => {
                              const target = event.target as HTMLImageElement;
                              target.style.display = 'none';
                              target.nextSibling && (target.nextSibling as HTMLElement).classList.remove('hidden');
                            }}
                          />
                          <div className="hidden w-full h-full bg-gray-100 flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-gray-400" />
                          </div>
                        </a>
                      ))}
                      {imageList.length > 4 && (
                        <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-500 font-medium">
                          +{imageList.length - 4}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {details.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-2">A-Z Service Information ({details.length} fields)</p>
                    <div className="max-h-72 overflow-y-auto pr-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {details.map((detail: any) => (
                          <div key={`${serviceIdentifier}-${detail.key}`} className="flex items-start gap-2 text-xs">
                            <span className="font-medium text-gray-700 min-w-[130px]">{detail.label}:</span>
                            <span className="text-gray-600 break-words">{detail.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lg:w-56 bg-gray-50 lg:border-l border-t lg:border-t-0 p-4 flex flex-col gap-3">
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">Actions</p>

            <ButtonAny
              variant="outline"
              size="sm"
              onClick={() => onUpdatePrice(service)}
              className="w-full justify-start gap-2"
            >
              <Package className="w-4 h-4" />
              Update Price
            </ButtonAny>

            <ButtonAny
              variant="outline"
              size="sm"
              onClick={() => onEdit(service)}
              className="w-full justify-start gap-2"
            >
              <Edit2 className="w-4 h-4" />
              Edit Service
            </ButtonAny>

            <ButtonAny
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
              onClick={() => serviceIdentifier && onDelete(serviceIdentifier)}
            >
              <Trash2 className="w-4 h-4" />
              Delete Service
            </ButtonAny>

            <div className="pt-2 mt-auto">
              <FormSelectAny
                label="Change Status"
                value={service.status}
                onChange={(event: any) => serviceIdentifier && onChangeStatus(serviceIdentifier, (event.target as HTMLSelectElement).value)}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' }
                ]}
                placeholder="Select status"
                labelClassName="text-xs text-gray-600"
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
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(false);

  const loadServices = async () => {
    if (!token) return;

    setLoading(true);
    try {
      const shopId = currentUser?.shop_id || currentUser?.shopId;
      const response = await getServices({
        token,
        searchParams: shopId ? { shopId } : {}
      });
      setServices(response.services || []);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, [token, currentUser?.shop_id, currentUser?.shopId]);

  const onDeleteService = async (serviceId: string | number) => {
    if (!token) return;

    const confirmed = window.confirm('Are you sure you want to delete this service?');
    if (!confirmed) return;

    try {
      await deleteService({ token, serviceId });
      setServices((previous) =>
        previous.filter((item) => (item.service_id || item._id) !== serviceId)
      );
      toast.success('Service deleted successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete service');
    }
  };

  const onChangeStatus = async (serviceId: string | number, status: string) => {
    if (!token) return;

    try {
      const response: any = await changeServiceStatus({ token, serviceId, status });
      setServices((previous) =>
        previous.map((item) => ((item.service_id || item._id) === serviceId ? response.service : item))
      );
      toast.success('Service status updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update service status');
    }
  };

  const onEditService = (service: Service) => {
    navigate(`/seller/services/${service.service_id || service._id}/edit`, {
      state: { service }
    });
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
    queryParams.set('serviceId', serviceIdentifier);
    if (alternateServiceId && alternateServiceId !== serviceIdentifier) {
      queryParams.set('altServiceId', alternateServiceId);
    }

    navigate(`/seller/services/pricing?${queryParams.toString()}`, {
      state: {
        highlightServiceId: serviceIdentifier,
        highlightServiceAltId: alternateServiceId || undefined,
        highlightServiceIds: [serviceIdentifier, alternateServiceId].filter(Boolean),
        highlightServiceName: service?.serviceName || ''
      }
    });
  };

  const activeCount = services.filter((item) => item.status === 'active').length;
  const inactiveCount = services.filter((item) => item.status === 'inactive').length;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <Package className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Services</h1>
                <p className="mt-1 text-sm text-gray-600">Manage and add services based on your seller subcategory.</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ButtonAny
                variant="outline"
                size="sm"
                onClick={loadServices}
                className="gap-2"
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </ButtonAny>
              <ButtonAny
                className="gap-2 bg-blue-600 hover:bg-blue-700"
                onClick={() => navigate('/seller/services/add')}
              >
                <Plus className="w-4 h-4" />
                Add Service
              </ButtonAny>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              icon={Package}
              label="Total Services"
              value={services.length}
              colorClass="bg-blue-100 text-blue-600"
            />
            <StatCard
              icon={CheckCircle}
              label="Active Services"
              value={activeCount}
              colorClass="bg-green-100 text-green-600"
            />
            <StatCard
              icon={XCircle}
              label="Inactive Services"
              value={inactiveCount}
              colorClass="bg-gray-100 text-gray-600"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border p-12 text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-gray-500">Loading services...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No services found</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Get started by adding your first service. Services help you showcase what you offer to customers.
            </p>
            <ButtonAny className="gap-2 bg-blue-600 hover:bg-blue-700" onClick={() => navigate('/seller/services/add')}>
              <Plus className="w-4 h-4" />
              Add Your First Service
            </ButtonAny>
          </div>
        ) : (
          <div className="space-y-4">
            {services.map((service) => (
              <ServiceCard
                key={service.service_id || service._id}
                service={service}
                onEdit={onEditService}
                onUpdatePrice={onUpdateServicePrice}
                onDelete={onDeleteService}
                onChangeStatus={onChangeStatus}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default dynamic(() => Promise.resolve(ServicesPage), { ssr: false });
