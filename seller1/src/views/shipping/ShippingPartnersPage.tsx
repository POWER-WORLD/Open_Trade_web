'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-hot-toast';
import { Truck, ShieldCheck, Key, Settings, Calculator, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import { getDeliveryPartners, updateDeliveryPartner } from '@/services/shippingService';
import { formatCurrency } from '@/utils/formatters';

interface RateCalculatorProps {
  partners: any[];
}

const RateCalculator: React.FC<RateCalculatorProps> = ({ partners }) => {
  const [calcWeight, setCalcWeight] = useState<string>('1');
  const [calcResults, setCalcResults] = useState<any[]>([]);

  const handleCalculateRate = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedWeight = Number(calcWeight);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      toast.error('Parcel weight must be greater than zero');
      return;
    }

    const activePartners = partners.filter((p) => p.status === 'active');
    if (activePartners.length === 0) {
      toast.error('No active delivery partners configured. Activate at least one first.');
      return;
    }

    const results = activePartners.map((partner) => {
      const baseCharge = Number(partner.base_charge || 0);
      const ratePerKg = Number(partner.rate_per_kg || 0);
      const weightCharge = parsedWeight * ratePerKg;
      const total = baseCharge + weightCharge;

      return {
        id: partner.partner_id,
        name: partner.name,
        baseCharge,
        weightCharge,
        total
      };
    });

    setCalcResults(results);
  };

  return (
    <Card className="rounded-3xl border border-border shadow-sm overflow-hidden mt-6">
      <CardHeader className="bg-muted/30 border-b border-border flex flex-row items-center gap-3">
        <div className="p-2 rounded-2xl bg-indigo-50 text-indigo-600">
          <Calculator className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <CardTitle className="text-base font-bold text-foreground">Configured Rate Estimator</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Estimate shipment charges from your active partners&apos; base and per-kg rates.
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <form onSubmit={handleCalculateRate} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="calcWeight" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Parcel Weight (kg)
            </label>
            <input
              id="calcWeight"
              type="number"
              min="0.1"
              step="any"
              value={calcWeight}
              onChange={(e) => setCalcWeight(e.target.value)}
              className="w-full rounded-xl border border-input bg-background py-2.5 px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <Button type="submit" className="w-full rounded-xl">
              Estimate Partner Rates
            </Button>
          </div>
        </form>

        {calcResults.length > 0 && (
          <div className="mt-6 border-t border-border pt-6">
            <h4 className="text-sm font-bold text-foreground mb-4">Estimated Carrier Breakdown</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {calcResults.map((res) => (
                <div key={res.id} className="border border-border bg-muted/20 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="text-xs uppercase font-bold text-primary tracking-wider font-mono">{res.id}</span>
                    <h5 className="font-bold text-foreground text-sm mt-1">{res.name}</h5>
                    <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Base Charge:</span>
                        <span>{formatCurrency(res.baseCharge)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Weight Charge ({calcWeight} kg):</span>
                        <span>{formatCurrency(res.weightCharge)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-border pt-2 flex items-baseline justify-between">
                    <span className="text-xs text-muted-foreground">Estimated Total</span>
                    <span className="text-base font-extrabold text-foreground">{formatCurrency(res.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ShippingPartnersPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partners, setPartners] = useState<any[]>([]);

  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    status: 'inactive',
    api_key: '',
    base_charge: 0,
    rate_per_kg: 0
  });
  const [savingConfig, setSavingConfig] = useState(false);

  const fetchPartners = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getDeliveryPartners({ token });
      if (response?.status === 'success' && response.data) {
        setPartners(response.data);
      }
    } catch (err: any) {
      const message = err?.message || 'Failed to load delivery partners';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  const handleToggleStatus = async (partner: any) => {
    if (!token) return;
    const nextStatus = partner.status === 'active' ? 'inactive' : 'active';
    try {
      const payload = { status: nextStatus };
      await updateDeliveryPartner({ token, partner_id: partner.partner_id, payload });
      toast.success(`${partner.name} status updated to ${nextStatus}`);
      fetchPartners();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update partner status');
    }
  };

  const handleOpenConfigModal = (partner: any) => {
    setSelectedPartner(partner);
    setPartnerForm({
      status: partner.status,
      api_key: partner.api_key || '',
      base_charge: partner.base_charge || 0,
      rate_per_kg: partner.rate_per_kg || 0
    });
    setConfigModalOpen(true);
  };

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!token || !selectedPartner) return;
    setSavingConfig(true);
    try {
      await updateDeliveryPartner({
        token,
        partner_id: selectedPartner.partner_id,
        payload: {
          status: partnerForm.status,
          api_key: partnerForm.api_key,
          base_charge: Number(partnerForm.base_charge),
          rate_per_kg: Number(partnerForm.rate_per_kg)
        }
      });
      toast.success(`${selectedPartner.name} configuration updated successfully`);
      setConfigModalOpen(false);
      fetchPartners();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save configuration');
    } finally {
      setSavingConfig(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Delivery Partners - Seller Dashboard</title>
        <meta name="description" content="Manage external courier networks, API keys, credentials, local fleets, and estimate logistics shipping rates." />
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-12 animate-in fade-in duration-500">
        <PageHeader
          title="Delivery Partners"
          subtitle="Manage APIs and credentials for external courier networks, custom local fleets, and estimate shipping charges."
          onRefresh={fetchPartners}
          isRefreshing={loading}
        />

        {error && (
          <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchPartners} className="self-start sm:self-auto rounded-xl">
              Retry
            </Button>
          </div>
        )}

        {partners.length === 0 ? (
          <Card className="rounded-3xl border border-border">
            <CardContent className="py-12 text-center">
              <Truck className="mx-auto mb-3 h-8 w-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">No delivery partners configured</p>
              <p className="mt-1 text-xs text-muted-foreground">Delivery partner integrations will appear here once available.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {partners.map((partner) => {
              const isActive = partner.status === 'active';
              return (
                <Card
                  key={partner.partner_id}
                  className={`rounded-3xl border shadow-sm transition overflow-hidden ${
                    isActive ? 'border-primary/20 bg-card' : 'border-border bg-muted/30 opacity-85'
                  }`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="font-bold text-lg text-foreground flex flex-wrap items-center gap-1.5">
                          {partner.name}
                          {partner.is_custom && (
                            <span className="text-xs bg-amber-50 text-amber-700 font-semibold border border-amber-200 px-2 py-0.5 rounded-md">
                              Local Fleet
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-muted-foreground font-mono">{partner.partner_id}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        onClick={() => handleToggleStatus(partner)}
                        aria-label={`Toggle status for ${partner.name}`}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          isActive ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            isActive ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="mt-6 space-y-2 border-t border-border pt-4">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Base Charge</span>
                        <span className="font-semibold text-foreground">{formatCurrency(partner.base_charge)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Rate / kg</span>
                        <span className="font-semibold text-foreground">{formatCurrency(partner.rate_per_kg)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>API Integrations</span>
                        <span className="flex items-center gap-1 font-semibold text-foreground font-mono">
                          {partner.api_key ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" /> Connected
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" /> Pending Key
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleOpenConfigModal(partner)}
                        className="w-full gap-1.5 rounded-xl font-semibold"
                      >
                        <Settings className="w-4 h-4" aria-hidden="true" />
                        Configure Carrier
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <RateCalculator partners={partners} />

        <BaseModal
          isOpen={configModalOpen && Boolean(selectedPartner)}
          onClose={() => !savingConfig && setConfigModalOpen(false)}
          title={selectedPartner ? `Configure ${selectedPartner.name}` : 'Configure Carrier'}
          description="Edit credentials and custom rate multipliers."
          icon={Settings}
          iconColorClass="bg-muted text-foreground"
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfigModalOpen(false)}
                disabled={savingConfig}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => handleSaveConfig()}
                disabled={savingConfig}
                className="rounded-xl min-w-[100px]"
              >
                {savingConfig ? <LoadingSpinner size="sm" className="text-primary-foreground" /> : 'Save Config'}
              </Button>
            </>
          }
        >
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="partnerStatus" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Carrier Status
                </label>
                <select
                  id="partnerStatus"
                  value={partnerForm.status}
                  onChange={(e) => setPartnerForm({ ...partnerForm, status: e.target.value })}
                  className="w-full cursor-pointer rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="active">Active (Use for quotes)</option>
                  <option value="inactive">Inactive (Disabled)</option>
                </select>
              </div>
              <div>
                <label htmlFor="partnerApiKey" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  API Key / Token
                </label>
                <div className="relative">
                  <input
                    id="partnerApiKey"
                    type="password"
                    placeholder="carrier_api_key_*****"
                    value={partnerForm.api_key}
                    onChange={(e) => setPartnerForm({ ...partnerForm, api_key: e.target.value })}
                    className="w-full rounded-xl border border-input bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary font-mono"
                  />
                  <Key className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-4">
              <div>
                <label htmlFor="partnerBaseCharge" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Base Charge (INR) *
                </label>
                <input
                  id="partnerBaseCharge"
                  type="number"
                  min="0"
                  required
                  value={partnerForm.base_charge}
                  onChange={(e) => setPartnerForm({ ...partnerForm, base_charge: Number(e.target.value) })}
                  className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="partnerRatePerKg" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Rate per Kg (INR) *
                </label>
                <input
                  id="partnerRatePerKg"
                  type="number"
                  min="0"
                  required
                  value={partnerForm.rate_per_kg}
                  onChange={(e) => setPartnerForm({ ...partnerForm, rate_per_kg: Number(e.target.value) })}
                  className="w-full rounded-xl border border-input bg-background py-2 px-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </form>
        </BaseModal>
      </div>
    </>
  );
};

export default ShippingPartnersPage;
