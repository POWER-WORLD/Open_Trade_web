import React, { useEffect, useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-hot-toast';
import { Truck, ShieldCheck, Key, Settings, Calculator, AlertCircle, Play } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { getDeliveryPartners, updateDeliveryPartner } from '@/services/shippingService';
import { formatCurrency } from '@/utils/formatters';

interface RateCalculatorProps {
  partners: any[];
}

const RateCalculator: React.FC<RateCalculatorProps> = ({ partners }) => {
  const [calcOriginZip, setCalcOriginZip] = useState('400001');
  const [calcDestZip, setCalcDestZip] = useState('560001');
  const [calcWeight, setCalcWeight] = useState(2);
  const [calcResults, setCalcResults] = useState<any[]>([]);
  const [calculating, setCalculating] = useState(false);

  const handleCalculateRate = (e: React.FormEvent) => {
    e.preventDefault();

    // Strict Zip code regex validation
    const zipRegex = /^\d+$/;
    if (!zipRegex.test(calcOriginZip.trim()) || !zipRegex.test(calcDestZip.trim())) {
      toast.error('Origin and Destination ZIP codes must contain only numbers');
      return;
    }

    if (calcWeight <= 0) {
      toast.error('Parcel weight must be greater than zero');
      return;
    }

    const activePartners = partners.filter((p) => p.status === 'active');
    if (activePartners.length === 0) {
      toast.error('No active delivery partners configured. Activate at least one first!');
      return;
    }

    setCalculating(true);
    // Simulate API request to fetch carrier live quotes
    setTimeout(() => {
      try {
        const results = activePartners.map((partner) => {
          const originVal = parseInt(calcOriginZip, 10);
          const destVal = parseInt(calcDestZip, 10);

          if (isNaN(originVal) || isNaN(destVal)) {
            throw new Error('Invalid Zip values after parsing');
          }

          // Simple formula: base charge + (weight * rate_per_kg)
          const zipDistanceFactor = Math.abs(originVal - destVal) % 15;
          const subtotal = (partner.base_charge || 0) + calcWeight * (partner.rate_per_kg || 0);
          const distanceSurge = zipDistanceFactor * 8;
          const total = subtotal + distanceSurge;
          const transitDays = partner.partner_id === 'dp_dhl' ? '1-2 Days' : partner.partner_id === 'dp_fedex' ? '2-3 Days' : partner.partner_id === 'dp_custom' ? 'Same Day' : '3-5 Days';

          return {
            id: partner.partner_id,
            name: partner.name,
            baseRate: subtotal,
            surge: distanceSurge,
            total: total,
            transit: transitDays
          };
        });

        setCalcResults(results);
        toast.success('Live shipping quotes simulated successfully');
      } catch (error: any) {
        toast.error(error.message || 'An error occurred during rate simulation');
      } finally {
        setCalculating(false);
      }
    }, 800);
  };

  return (
    <Card className="rounded-3xl border border-slate-100 shadow-sm overflow-hidden mt-6">
      <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center gap-3">
        <div className="p-2 rounded-2xl bg-indigo-50 text-indigo-600">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <CardTitle className="text-base font-bold text-slate-800">Live Logistics Quotation Calculator</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Calculate and verify shipment costs across your configured shipping partners</p>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <form onSubmit={handleCalculateRate} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="calcOriginZip" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Origin ZIP Code</label>
            <input
              id="calcOriginZip"
              type="text"
              placeholder="400001"
              value={calcOriginZip}
              onChange={(e) => setCalcOriginZip(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="calcDestZip" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Destination ZIP Code</label>
            <input
              id="calcDestZip"
              type="text"
              placeholder="560001"
              value={calcDestZip}
              onChange={(e) => setCalcDestZip(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="calcWeight" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Parcel Weight (kg)</label>
            <input
              id="calcWeight"
              type="number"
              min="0.1"
              step="any"
              value={calcWeight}
              onChange={(e) => setCalcWeight(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          <div>
            <Button
              type="submit"
              disabled={calculating}
              className="cursor-pointer w-full bg-slate-950 text-white hover:bg-slate-800 font-bold flex items-center justify-center gap-1.5 rounded-xl py-2.5"
            >
              {calculating ? <LoadingSpinner size="sm" className="text-white" /> : <Play className="w-4 h-4 fill-white" />}
              Get Live Quotes
            </Button>
          </div>
        </form>

        {/* Calculator Results */}
        {calcResults.length > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6 animate-in slide-in-from-bottom duration-300">
            <h4 className="text-sm font-bold text-slate-800 mb-4">Simulated Active Carrier Rates</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {calcResults.map((res) => (
                <div key={res.id} className="border border-indigo-50 bg-indigo-50/20 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider font-mono">{res.id}</span>
                    <h5 className="font-bold text-slate-800 text-sm mt-1">{res.name}</h5>
                    <div className="mt-3 space-y-1 text-xs text-slate-500">
                      <div className="flex justify-between">
                        <span>Base + Weight Rate:</span>
                        <span>{formatCurrency(res.baseRate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Geo Distance Surge:</span>
                        <span>{formatCurrency(res.surge)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-indigo-50/50 pt-2 flex items-baseline justify-between">
                    <span className="text-[10px] text-slate-400">Est: {res.transit}</span>
                    <span className="text-base font-extrabold text-slate-900">{formatCurrency(res.total)}</span>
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
  const [partners, setPartners] = useState<any[]>([]);

  // Config modal state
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
    try {
      const response = await getDeliveryPartners({ token });
      if (response?.status === 'success' && response.data) {
        setPartners(response.data);
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load delivery partners');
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
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update partner status');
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

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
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
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save configuration');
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
        <meta name="description" content="Manage external courier networks, API keys, credentials, local fleets, and calculate logistics shipping quotes." />
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-12 animate-in fade-in duration-500">
        <PageHeader
          title="Delivery Partners"
          subtitle="Manage APIs and credentials for external courier networks, custom local fleets, and calculate logistics quotes."
          badgeText="Integrations Hub"
          badgeIcon={<Truck className="h-3.5 w-3.5" />}
          breadcrumbs={[{ label: 'Home', href: '/seller' }, { label: 'Logistics' }, { label: 'Partners' }]}
        />

        {/* Grid of Partners */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {partners.map((partner) => {
            const isActive = partner.status === 'active';
            return (
              <Card
                key={partner.partner_id}
                className={`rounded-3xl border shadow-sm transition overflow-hidden ${
                  isActive ? 'border-indigo-100 bg-white' : 'border-slate-100 bg-slate-50/40 opacity-80'
                }`}
              >
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <h3 className="font-bold text-lg text-slate-800 flex items-center gap-1.5">
                        {partner.name}
                        {partner.is_custom && (
                          <span className="text-[10px] bg-amber-50 text-amber-700 font-bold border border-amber-200 px-1.5 py-0.5 rounded-md">
                            Local Fleet
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">{partner.partner_id}</p>
                    </div>
                    {/* Status Toggle */}
                    <button
                      onClick={() => handleToggleStatus(partner)}
                      aria-label={`Toggle status for ${partner.name}`}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 ${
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

                  <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Base Charge</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(partner.base_charge)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Rate / kg</span>
                      <span className="font-semibold text-slate-800">{formatCurrency(partner.rate_per_kg)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>API Integrations</span>
                      <span className="flex items-center gap-1 font-semibold text-slate-800 font-mono">
                        {partner.api_key ? (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Connected
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Pending Key
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Button
                      onClick={() => handleOpenConfigModal(partner)}
                      className="cursor-pointer w-full text-slate-700 bg-slate-100 hover:bg-slate-200 font-bold flex items-center justify-center gap-1.5 rounded-xl py-2"
                    >
                      <Settings className="w-4 h-4" />
                      Configure Carrier
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Live Rate Calculator */}
        <RateCalculator partners={partners} />

        {/* CARRIER CONFIG MODAL */}
        {configModalOpen && selectedPartner && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
            <form
              onSubmit={handleSaveConfig}
              className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200 relative"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500" />
              <div className="p-6 border-b border-slate-100 flex items-center gap-2.5">
                <div className="p-1.5 rounded-xl bg-slate-100 text-slate-600">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Configure {selectedPartner.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Edit credentials and custom rate multipliers.</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Carrier Status</label>
                    <select
                      value={partnerForm.status}
                      onChange={(e) => setPartnerForm({ ...partnerForm, status: e.target.value })}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                    >
                      <option value="active">Active (Use for quotes)</option>
                      <option value="inactive">Inactive (Disabled)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">API Key / Token</label>
                    <div className="relative">
                      <input
                        type="password"
                        placeholder="carrier_api_key_*****"
                        value={partnerForm.api_key}
                        onChange={(e) => setPartnerForm({ ...partnerForm, api_key: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono"
                      />
                      <Key className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Base Charge (INR) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={partnerForm.base_charge}
                      onChange={(e) => setPartnerForm({ ...partnerForm, base_charge: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Rate per Kg (INR) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={partnerForm.rate_per_kg}
                      onChange={(e) => setPartnerForm({ ...partnerForm, rate_per_kg: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
              <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
                <Button type="button" variant="outline" onClick={() => setConfigModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={savingConfig} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold min-w-[90px]">
                  {savingConfig ? <LoadingSpinner size="sm" className="text-white" /> : 'Save Config'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
};

export default ShippingPartnersPage;
