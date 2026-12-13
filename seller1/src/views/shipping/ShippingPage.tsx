'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Settings, MapPin, Globe, Box, Plus, Trash2, Edit2, Save, ArrowRight, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import ErrorState from '@/components/common/ErrorState';
import { getShippingSettings, updateShippingSettings } from '@/services/shippingService';
import { formatCurrency } from '@/utils/formatters';

const ShippingPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(0);
  const [flatRate, setFlatRate] = useState(0);
  const [handlingFee, setHandlingFee] = useState(0);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [zip, setZip] = useState('');

  const [zones, setZones] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);

  // Modals for editing zones and packaging
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneIndex, setEditingZoneIndex] = useState<number | null>(null);
  const [zoneForm, setZoneForm] = useState({ name: '', rate: 0, estimated_days: '', countries: 'India' });

  const [packageModalOpen, setPackageModalOpen] = useState(false);
  const [editingPackageIndex, setEditingPackageIndex] = useState<number | null>(null);
  const [packageForm, setPackageForm] = useState({ name: '', length: 0, width: 0, height: 0, max_weight: 0 });

  const [pendingDeleteZoneIndex, setPendingDeleteZoneIndex] = useState<number | null>(null);
  const [pendingDeletePackageIndex, setPendingDeletePackageIndex] = useState<number | null>(null);

  const fetchSettings = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getShippingSettings({ token });
      if (response?.status === 'success' && response.data) {
        const settings = response.data;
        setFreeShippingThreshold(settings.free_shipping_threshold || 0);
        setFlatRate(settings.flat_rate || 0);
        setHandlingFee(settings.handling_fee || 0);
        setStreet(settings.origin_address?.street || '');
        setCity(settings.origin_address?.city || '');
        setState(settings.origin_address?.state || '');
        setCountry(settings.origin_address?.country || 'India');
        setZip(settings.origin_address?.zip || '');
        setZones(settings.shipping_zones || []);
        setPackages(settings.package_sizes || []);
      }
    } catch (err: any) {
      const message = err?.message || 'Failed to load shipping settings';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [token]);

  const handleSaveSettings = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!token) return;
    setSaving(true);
    try {
      const payload = {
        free_shipping_threshold: Number(freeShippingThreshold),
        flat_rate: Number(flatRate),
        handling_fee: Number(handlingFee),
        origin_address: { street, city, state, country, zip },
        shipping_zones: zones,
        package_sizes: packages
      };

      await updateShippingSettings({ token, payload });
      toast.success('Shipping settings saved successfully');
      fetchSettings();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Shipping Zones handlers
  const handleOpenZoneModal = (index: number | null = null) => {
    if (index !== null) {
      const zone = zones[index];
      setZoneForm({
        name: zone.name,
        rate: zone.rate,
        estimated_days: zone.estimated_days || '',
        countries: (zone.countries || []).join(', ')
      });
      setEditingZoneIndex(index);
    } else {
      setZoneForm({ name: '', rate: 0, estimated_days: '2-4 days', countries: 'India' });
      setEditingZoneIndex(null);
    }
    setZoneModalOpen(true);
  };

  const handleSaveZone = () => {
    if (!zoneForm.name.trim()) {
      toast.error('Zone name is required');
      return;
    }

    const countryList = zoneForm.countries
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const newZone = {
      name: zoneForm.name.trim(),
      rate: Number(zoneForm.rate),
      estimated_days: zoneForm.estimated_days.trim(),
      countries: countryList
    };

    const updatedZones = [...zones];
    if (editingZoneIndex !== null) {
      updatedZones[editingZoneIndex] = newZone;
      toast.success('Shipping zone updated locally');
    } else {
      updatedZones.push(newZone);
      toast.success('Shipping zone added locally');
    }

    setZones(updatedZones);
    setZoneModalOpen(false);
  };

  const handleConfirmDeleteZone = () => {
    if (pendingDeleteZoneIndex === null) return;
    setZones(zones.filter((_, i) => i !== pendingDeleteZoneIndex));
    setPendingDeleteZoneIndex(null);
    toast.success('Zone removed. Click Save All Settings to apply changes.');
  };

  // Packaging handlers
  const handleOpenPackageModal = (index: number | null = null) => {
    if (index !== null) {
      const pkg = packages[index];
      setPackageForm({
        name: pkg.name,
        length: pkg.length,
        width: pkg.width,
        height: pkg.height,
        max_weight: pkg.max_weight
      });
      setEditingPackageIndex(index);
    } else {
      setPackageForm({ name: '', length: 0, width: 0, height: 0, max_weight: 0 });
      setEditingPackageIndex(null);
    }
    setPackageModalOpen(true);
  };

  const handleSavePackage = () => {
    if (!packageForm.name.trim()) {
      toast.error('Package name is required');
      return;
    }

    const newPkg = {
      name: packageForm.name.trim(),
      length: Number(packageForm.length),
      width: Number(packageForm.width),
      height: Number(packageForm.height),
      max_weight: Number(packageForm.max_weight)
    };

    const updatedPackages = [...packages];
    if (editingPackageIndex !== null) {
      updatedPackages[editingPackageIndex] = newPkg;
      toast.success('Package profile updated locally');
    } else {
      updatedPackages.push(newPkg);
      toast.success('Package profile added locally');
    }

    setPackages(updatedPackages);
    setPackageModalOpen(false);
  };

  const handleConfirmDeletePackage = () => {
    if (pendingDeletePackageIndex === null) return;
    setPackages(packages.filter((_, i) => i !== pendingDeletePackageIndex));
    setPendingDeletePackageIndex(null);
    toast.success('Package profile removed. Click Save All Settings to apply changes.');
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Shipping Settings"
        subtitle="Manage global rates, warehouse pickup location, standard packaging sizes, and geo-delivery zones."
        onRefresh={fetchSettings}
        isRefreshing={loading}
        actions={
          <Button
            type="button"
            size="sm"
            onClick={handleSaveSettings}
            disabled={saving}
            className="gap-1.5 rounded-xl"
          >
            {saving ? <LoadingSpinner size="sm" className="text-white" /> : <Save className="w-4 h-4" aria-hidden="true" />}
            Save All Settings
          </Button>
        }
      />

      {error && (
        <ErrorState message={error} onRetry={fetchSettings} retrying={loading} compact />
      )}

      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: General Rates & Origin Address */}
        <div className="lg:col-span-1 space-y-6">
          {/* Global Rates Card */}
          <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Box className="w-4 h-4 text-indigo-500" />
                Global Shipping Charges
              </CardTitle>
              <p className="text-xs text-slate-500 mt-1">Default shipping settings applied to orders</p>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Flat Shipping Fee *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    required
                    value={flatRate}
                    onChange={(e) => setFlatRate(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-8 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">₹</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Free Shipping Threshold</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    value={freeShippingThreshold}
                    onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-8 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">₹</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Set to 0 to disable free shipping threshold.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Handling / Processing Fee</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    value={handlingFee}
                    onChange={(e) => setHandlingFee(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-8 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">₹</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Warehouse Origin Address Card */}
          <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-500" />
                Warehouse Origin
              </CardTitle>
              <p className="text-xs text-slate-500 mt-1">Used to calculate carrier shipping quotes and arrange pickups</p>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. Plot 102, Phase 1, Industrial Area"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">City</label>
                  <input
                    type="text"
                    placeholder="Mumbai"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">State</label>
                  <input
                    type="text"
                    placeholder="Maharashtra"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">ZIP Code</label>
                  <input
                    type="text"
                    placeholder="400001"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Country</label>
                  <input
                    type="text"
                    placeholder="India"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Shipping Zones & Package Sizes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping Zones Card */}
          <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-violet-500" />
                  Custom Shipping Zones
                </CardTitle>
                <p className="text-xs text-slate-500 mt-1">Setup region-specific pricing and delivery timelines</p>
              </div>
              <Button
                type="button"
                onClick={() => handleOpenZoneModal(null)}
                className="cursor-pointer bg-white text-slate-800 hover:bg-slate-50 border border-slate-200 text-xs flex items-center gap-1 rounded-lg py-1.5 px-3 font-semibold"
              >
                <Plus className="w-3.5 h-3.5 text-slate-500" />
                Add Zone
              </Button>
            </CardHeader>
            <CardContent className="p-6">
              {zones.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">
                  <Info className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  No custom shipping zones created. Default charges will apply.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {zones.map((zone, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-100 bg-slate-50/50 rounded-2xl p-4 flex flex-col justify-between hover:border-slate-200 transition"
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <h4 className="font-bold text-slate-800 text-sm">{zone.name}</h4>
                          <span className="text-indigo-600 bg-indigo-50 font-bold px-2.5 py-0.5 rounded-lg text-xs">
                            {formatCurrency(zone.rate)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          <ArrowRight className="w-3 h-3 text-slate-400" /> {zone.estimated_days || 'Standard transit'}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {zone.countries?.map((c: string, ci: number) => (
                            <span key={ci} className="text-[10px] font-medium text-slate-600 bg-slate-200/60 px-2 py-0.5 rounded-md">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 border-t border-slate-100/80 mt-4 pt-2">
                        <button
                          type="button"
                          aria-label={`Edit shipping zone ${zone.name}`}
                          onClick={() => handleOpenZoneModal(idx)}
                          className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete shipping zone ${zone.name}`}
                          onClick={() => setPendingDeleteZoneIndex(idx)}
                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Standard Package Configurations Card */}
          <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Box className="w-4 h-4 text-amber-500" />
                  Package Sizing Profiles
                </CardTitle>
                <p className="text-xs text-slate-500 mt-1">Predetermined package sizing profiles for fast package loading</p>
              </div>
              <Button
                type="button"
                onClick={() => handleOpenPackageModal(null)}
                className="cursor-pointer bg-white text-slate-800 hover:bg-slate-50 border border-slate-200 text-xs flex items-center gap-1 rounded-lg py-1.5 px-3 font-semibold"
              >
                <Plus className="w-3.5 h-3.5 text-slate-500" />
                Add Package
              </Button>
            </CardHeader>
            <CardContent className="p-6">
              {packages.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">
                  <Info className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  No parcel box profiles registered.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="text-xs uppercase bg-slate-100/50 text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-4 font-bold">Box Name</th>
                        <th className="py-2.5 px-4 font-bold">Dimensions (L × W × H)</th>
                        <th className="py-2.5 px-4 font-bold">Max Weight</th>
                        <th className="py-2.5 px-4 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {packages.map((pkg, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/40">
                          <td className="py-3 px-4 font-semibold text-slate-800">{pkg.name}</td>
                          <td className="py-3 px-4">
                            {pkg.length} × {pkg.width} × {pkg.height} cm
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-600">{pkg.max_weight} kg</td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                aria-label={`Edit package ${pkg.name}`}
                                onClick={() => handleOpenPackageModal(idx)}
                                className="p-1.5 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete package ${pkg.name}`}
                                onClick={() => setPendingDeletePackageIndex(idx)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </form>

      <BaseModal
        isOpen={zoneModalOpen}
        onClose={() => setZoneModalOpen(false)}
        title={editingZoneIndex !== null ? 'Edit Shipping Zone' : 'Create Shipping Zone'}
        description="Configure special geo-location delivery pricing rules."
        icon={Globe}
        iconColorClass="bg-violet-50 text-violet-600"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setZoneModalOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveZone} className="rounded-xl">
              Apply Zone
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="shippingZoneName" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Zone Name *</label>
            <input
              id="shippingZoneName"
              type="text"
              required
              placeholder="e.g. Zone C - North East"
              value={zoneForm.name}
              onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
              className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="shippingZoneRate" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Zone Cost *</label>
              <div className="relative">
                <input
                  id="shippingZoneRate"
                  type="number"
                  min="0"
                  required
                  value={zoneForm.rate}
                  onChange={(e) => setZoneForm({ ...zoneForm, rate: Number(e.target.value) })}
                  className="w-full rounded-xl border border-input bg-background py-2 pl-3 pr-8 text-sm outline-none focus:border-primary"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
              </div>
            </div>
            <div>
              <label htmlFor="shippingZoneTransit" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Transit Time</label>
              <input
                id="shippingZoneTransit"
                type="text"
                placeholder="e.g. 3-5 business days"
                value={zoneForm.estimated_days}
                onChange={(e) => setZoneForm({ ...zoneForm, estimated_days: e.target.value })}
                className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label htmlFor="shippingZoneCountries" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Countries (comma separated)</label>
            <input
              id="shippingZoneCountries"
              type="text"
              placeholder="India, Nepal, Bangladesh"
              value={zoneForm.countries}
              onChange={(e) => setZoneForm({ ...zoneForm, countries: e.target.value })}
              className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </BaseModal>

      <BaseModal
        isOpen={packageModalOpen}
        onClose={() => setPackageModalOpen(false)}
        title={editingPackageIndex !== null ? 'Edit Package Profile' : 'Create Package Profile'}
        description="Configure box profile dimensions for automated carrier rate checks."
        icon={Box}
        iconColorClass="bg-amber-50 text-amber-600"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setPackageModalOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button type="button" onClick={handleSavePackage} className="rounded-xl">
              Apply Package
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="shippingPackageName" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Profile Name *</label>
            <input
              id="shippingPackageName"
              type="text"
              required
              placeholder="e.g. Heavy Duty Wooden Pallet"
              value={packageForm.name}
              onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
              className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="shippingPackageLength" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Length (cm)</label>
              <input
                id="shippingPackageLength"
                type="number"
                min="0"
                value={packageForm.length}
                onChange={(e) => setPackageForm({ ...packageForm, length: Number(e.target.value) })}
                className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="shippingPackageWidth" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Width (cm)</label>
              <input
                id="shippingPackageWidth"
                type="number"
                min="0"
                value={packageForm.width}
                onChange={(e) => setPackageForm({ ...packageForm, width: Number(e.target.value) })}
                className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="shippingPackageHeight" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Height (cm)</label>
              <input
                id="shippingPackageHeight"
                type="number"
                min="0"
                value={packageForm.height}
                onChange={(e) => setPackageForm({ ...packageForm, height: Number(e.target.value) })}
                className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label htmlFor="shippingPackageWeight" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Max Weight Capacity (kg)</label>
            <input
              id="shippingPackageWeight"
              type="number"
              min="0"
              value={packageForm.max_weight}
              onChange={(e) => setPackageForm({ ...packageForm, max_weight: Number(e.target.value) })}
              className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </BaseModal>

      <ConfirmationModal
        isOpen={pendingDeleteZoneIndex !== null}
        onClose={() => setPendingDeleteZoneIndex(null)}
        onConfirm={handleConfirmDeleteZone}
        title="Delete Shipping Zone"
        message="Delete this shipping zone? Remember to click Save All Settings to apply changes."
        confirmText="Delete Zone"
        variant="destructive"
      />

      <ConfirmationModal
        isOpen={pendingDeletePackageIndex !== null}
        onClose={() => setPendingDeletePackageIndex(null)}
        onConfirm={handleConfirmDeletePackage}
        title="Delete Package Profile"
        message="Delete this package profile? Remember to click Save All Settings to apply changes."
        confirmText="Delete Package"
        variant="destructive"
      />
    </div>
  );
};

export default ShippingPage;
