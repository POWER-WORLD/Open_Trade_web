import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Search, RefreshCw, PencilLine, Save, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  getPricePoliciesRows,
  upsertPricePoliciesByServiceId
} from '@/services/pricePoliciesManagementService';

const createEmptyPackage = () => ({
  package_name: '',
  description: '',
  price: 0,
  duration_days: 0,
  max_bookings: 0,
  is_active: true
});

const toNumber = (value: any, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

interface ServicePackage {
  package_name: string;
  description: string;
  price: number;
  duration_days: number;
  max_bookings: number;
  is_active: boolean;
}

interface PricePolicyRow {
  service_id: string;
  service_name?: string;
  service_category_id?: string;
  packages_count?: number;
  status?: string;
  packages?: ServicePackage[];
}

const ServicePackagesManagementPage: React.FC = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<PricePolicyRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [editingServiceId, setEditingServiceId] = useState('');
  const [statusValue, setStatusValue] = useState('active');
  const [packages, setPackages] = useState([createEmptyPackage()]);
  const [saving, setSaving] = useState(false);

  const activeRow = useMemo(
    () => rows.find((item) => item.service_id === editingServiceId) || null,
    [rows, editingServiceId]
  );

  const loadRows = async () => {
    if (!token) return;

    setLoading(true);
    try {
      const response = await getPricePoliciesRows({
        token,
        searchParams: {
          status: statusFilter,
          search: searchText
        }
      });

      setRows(Array.isArray(response?.rows) ? response.rows : []);
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to load package rows');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter]);

  const onSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    loadRows();
  };

  const onStartEdit = (row: PricePolicyRow) => {
    setEditingServiceId(row.service_id);
    setStatusValue(row.status || 'active');

    const nextPackages = Array.isArray(row.packages) && row.packages.length > 0
      ? row.packages.map((item) => ({
          package_name: item.package_name || '',
          description: item.description || '',
          price: toNumber(item.price, 0),
          duration_days: Math.max(0, Math.trunc(toNumber(item.duration_days, 0))),
          max_bookings: Math.max(0, Math.trunc(toNumber(item.max_bookings, 0))),
          is_active: typeof item.is_active === 'boolean' ? item.is_active : true
        }))
      : [createEmptyPackage()];

    setPackages(nextPackages);
  };

  const onCancelEdit = () => {
    setEditingServiceId('');
    setStatusValue('active');
    setPackages([createEmptyPackage()]);
  };

  const onPackageFieldChange = (index: number, key: keyof ServicePackage, value: any) => {
    setPackages((previous) =>
      previous.map((item, currentIndex) =>
        currentIndex === index
          ? {
              ...item,
              [key]: value
            }
          : item
      )
    );
  };

  const onAddPackage = () => {
    setPackages((previous) => [...previous, createEmptyPackage()]);
  };

  const onRemovePackage = (index: number) => {
    setPackages((previous) => {
      if (previous.length === 1) return previous;
      return previous.filter((_, currentIndex) => currentIndex !== index);
    });
  };

  const onSave = async () => {
    if (!token || !editingServiceId) return;

    const cleanedPackages = packages
      .map((item) => ({
        package_name: String(item.package_name || '').trim(),
        description: String(item.description || '').trim(),
        price: toNumber(item.price, 0),
        duration_days: Math.max(0, Math.trunc(toNumber(item.duration_days, 0))),
        max_bookings: Math.max(0, Math.trunc(toNumber(item.max_bookings, 0))),
        is_active: Boolean(item.is_active)
      }))
      .filter((item) => item.package_name.length > 0);

    if (cleanedPackages.length === 0) {
      toast.error('Add at least one package with name');
      return;
    }

    setSaving(true);
    try {
      await upsertPricePoliciesByServiceId({
        token,
        service_id: editingServiceId,
        payload: {
          packages: cleanedPackages,
          status: statusValue
        }
      });

      toast.success('Service packages updated');
      await loadRows();
      onCancelEdit();
    } catch (error) {
      toast.error((error as Error)?.message || 'Failed to update service packages');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Service Packages Management"
        subtitle="Create and update package plans mapped to each service."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Services', href: '/seller/services' },
          { label: 'Packages' }
        ]}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={loadRows}
            className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      <Card className="overflow-hidden rounded-3xl border-slate-200/80 shadow-sm">
        <CardContent className="p-4 md:p-6">
          <form onSubmit={onSearchSubmit} className="grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by service id, name, category"
                className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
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
                    <th className="text-left p-3 font-semibold text-gray-700">Category</th>
                    <th className="text-left p-3 font-semibold text-gray-700">Packages</th>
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
                      <td className="p-3">{row.service_category_id || '-'}</td>
                      <td className="p-3">{row.packages_count || 0}</td>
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
                <h2 className="text-lg font-semibold text-gray-900">Edit Packages: {activeRow.service_name}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{activeRow.service_id}</p>
              </div>
              <Button type="button" variant="outline" onClick={onCancelEdit}>Cancel</Button>
            </div>

            <label className="text-sm text-gray-700 block max-w-xs">
              Record Status
              <select
                value={statusValue}
                onChange={(event) => setStatusValue(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="draft">Draft</option>
              </select>
            </label>

            <div className="space-y-3">
              {packages.map((item, index) => (
                <div key={`package-${index}`} className="border rounded-lg p-3 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-gray-800">Package #{index + 1}</h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onRemovePackage(index)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Remove
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="text-sm text-gray-700">
                      Package Name
                      <input
                        type="text"
                        value={item.package_name}
                        onChange={(event) => onPackageFieldChange(index, 'package_name', event.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>
                    <label className="text-sm text-gray-700">
                      Price
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.price}
                        onChange={(event) => onPackageFieldChange(index, 'price', event.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="text-sm text-gray-700">
                      Duration (Days)
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={item.duration_days}
                        onChange={(event) => onPackageFieldChange(index, 'duration_days', event.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>
                    <label className="text-sm text-gray-700">
                      Max Bookings
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={item.max_bookings}
                        onChange={(event) => onPackageFieldChange(index, 'max_bookings', event.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                      />
                    </label>
                  </div>

                  <label className="text-sm text-gray-700 block">
                    Description
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(event) => onPackageFieldChange(index, 'description', event.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                    />
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={Boolean(item.is_active)}
                      onChange={(event) => onPackageFieldChange(index, 'is_active', event.target.checked)}
                    />
                    Package Active
                  </label>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Button type="button" variant="outline" onClick={onAddPackage}>
                <Plus className="w-4 h-4 mr-1" />
                Add Package
              </Button>

              <Button type="button" onClick={onSave} disabled={saving}>
                {saving ? <LoadingSpinner size="sm" className="mr-2 text-white" /> : <Save className="w-4 h-4 mr-2" />}
                Save Packages
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ServicePackagesManagementPage;

