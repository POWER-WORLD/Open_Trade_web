'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { MapPin, Plus, Trash2, Globe, Check, AlertCircle, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { getShopSettings, updateShopSettings, StoreAddress } from '@/services/calendarService';

const ServiceAreas: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [newArea, setNewArea] = useState('');
  const [currentAddress, setCurrentAddress] = useState<StoreAddress>({});

  const loadSettings = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await getShopSettings({ token });
      const address = response?.shop?.store_address || {};
      setCurrentAddress(address);
      setServiceAreas(address.serviceAreas || []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load service areas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [token]);

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newArea.trim();
    if (!clean) return;

    if (serviceAreas.some((a) => a.toLowerCase() === clean.toLowerCase())) {
      toast.error('This service area is already added');
      return;
    }

    setServiceAreas([...serviceAreas, clean]);
    setNewArea('');
    toast.success(`Added "${clean}" to list. Click save to persist.`);
  };

  const handleRemoveArea = (area: string) => {
    setServiceAreas(serviceAreas.filter((a) => a !== area));
    toast.success(`Removed "${area}". Click save to persist.`);
  };

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const updatedAddress: StoreAddress = {
        ...currentAddress,
        serviceAreas
      };

      await updateShopSettings({
        token,
        payload: {
          store_address: updatedAddress
        }
      });

      toast.success('Service coverage areas updated successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save service areas');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Areas"
        subtitle="Specify the cities, neighborhoods, or pincodes where your services are available to buyers."
        breadcrumbs={[
          { label: 'Catalog' },
          { label: 'Service Management', href: '/seller/services' },
          { label: 'Service Areas' }
        ]}
        onRefresh={loadSettings}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/services">All Services</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="lg:col-span-3 flex h-[250px] items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/50 shadow-inner">
            <div className="flex flex-col items-center gap-2">
              <LoadingSpinner className="h-8 w-8 text-blue-600 animate-spin" />
              <span className="text-xs text-slate-500 font-medium animate-pulse">Loading service areas...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Coverage Editor */}
            <Card className="lg:col-span-2 shadow-sm border-slate-100 overflow-hidden">
              <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <MapPin className="h-4.5 w-4.5 text-blue-600" />
                  Coverage Area Manager
                </h3>
              </div>
              <CardContent className="p-6 space-y-6">
                {/* Add new Area Form */}
                <form onSubmit={handleAddArea} className="flex gap-3">
              <input
                type="text"
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                placeholder="Enter city name or pincode (e.g. Mumbai, 110001)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2"
              >
                <Plus className="h-4 w-4" /> Add Area
              </Button>
            </form>

            <hr className="border-slate-100" />

            {/* Active Areas List */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Active Service Zones ({serviceAreas.length})
              </label>

              {serviceAreas.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl text-slate-400 space-y-2">
                  <Globe className="h-8 w-8 mx-auto text-slate-200" />
                  <p className="text-xs">No active service areas. Enter a location above to get started!</p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {serviceAreas.map((area) => (
                    <span
                      key={area}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/30 pl-3.5 pr-2 py-1.5 text-xs font-semibold text-blue-800"
                    >
                      {area}
                      <button
                        type="button"
                        onClick={() => handleRemoveArea(area)}
                        className="h-4.5 w-4.5 rounded-full hover:bg-blue-100/80 flex items-center justify-center text-blue-600 hover:text-blue-800 transition-colors shrink-0"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Save Buttons */}
            {serviceAreas.length > 0 && (
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-2.5 px-6 font-semibold"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Coverage Areas'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Instructions / Coverage Policy Card */}
        <Card className="shadow-sm border-slate-100 overflow-hidden h-fit">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Globe className="h-4.5 w-4.5 text-blue-600" />
              Service Rules
            </h3>
          </div>
          <CardContent className="p-6 space-y-4">
            <div className="space-y-3.5 text-sm">
              <div className="flex gap-3">
                <Check className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-slate-800 block">Postal Codes Restriction</span>
                  <span className="text-slate-500 text-xs leading-normal block">
                    Use specific pincodes or zip codes for narrow high-accuracy service matching (e.g. `110001`, `400001`).
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Check className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-slate-800 block">City-Wide Coverage</span>
                  <span className="text-slate-500 text-xs leading-normal block">
                    Enter the name of full municipal areas to open coverage for the whole city (e.g. `New York`, `Delhi`).
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-slate-800 block">Buyer Validation</span>
                  <span className="text-slate-500 text-xs leading-normal block">
                    When buyers checkout, the system verifies their shipping address postal code or city matches your list.
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default ServiceAreas;
