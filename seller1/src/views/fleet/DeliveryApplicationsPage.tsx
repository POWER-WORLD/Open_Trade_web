import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Truck,
  MapPin,
  Mail,
  Phone,
  Plus,
  X,
  FileText,
  UserCheck,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Award,
  Filter,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import { Button } from '@/components/ui/button';
import {
  fetchDeliveryApplications,
  submitDeliveryApplication,
  DeliveryApplication,
  ApplicationUploadItem,
} from '@/services/workforceService';
import { ApplicationVerificationModal } from '@/components/workforce/ApplicationVerificationModal';
import {
  resolveAuthoritativeTrustScore,
  WorkforceDocumentUploadsField,
} from '@/components/workforce/WorkforceOnboardingUtils';

// ─── Status Styles ────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, { badge: string; border: string; label: string }> = {
  pending: { badge: 'bg-amber-50 text-amber-700 border-amber-200', border: 'hover:border-amber-400', label: 'Pending Review' },
  under_review: { badge: 'bg-blue-50 text-blue-700 border-blue-200', border: 'hover:border-blue-400', label: 'Under Review' },
  resubmission_required: { badge: 'bg-purple-50 text-purple-700 border-purple-200', border: 'hover:border-purple-400', label: 'Resubmission Requested' },
  approved: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', border: 'hover:border-emerald-400', label: 'Approved & Active' },
  rejected: { badge: 'bg-rose-50 text-rose-700 border-rose-200', border: 'hover:border-rose-400', label: 'Rejected' },
};

// ─── Application Card ─────────────────────────────────────────────────────────

function ApplicationCard({
  application,
  onSelect,
}: {
  application: DeliveryApplication;
  onSelect: (app: DeliveryApplication) => void;
}) {
  const status = (application.status || application.delivery_status || 'pending').toLowerCase();
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  const fullName = application.fullName || application.delivery_full_name || 'Applicant';
  const email = application.email || application.delivery_email || '—';
  const phone = application.phone || application.delivery_phone_number || '—';
  const vehicle = application.vehicleType || application.delivery_vehicle_type || 'Vehicle unassigned';
  const vehicleNumber = application.vehicleNumber || application.delivery_vehicle_number || (application.draft as any)?.vehicleNumber || '—';

  // Authoritative Trust Score (identical across queue card and dossier)
  const trustScore = useMemo(
    () => resolveAuthoritativeTrustScore(application, 'delivery-agent'),
    [application]
  );

  return (
    <div
      onClick={() => onSelect(application)}
      className={`group bg-white border border-slate-200/90 rounded-2xl shadow-sm hover:shadow-xl ${style.border} transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center flex-shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm group-hover:text-orange-600 transition-colors">
                {fullName}
              </h3>
              <p className="text-xs text-slate-400 font-mono">{application.applicationId}</p>
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${style.badge}`}>
            {style.label}
          </span>
        </div>

        <div className="space-y-2 text-xs text-slate-600 mt-3">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{[application.city, application.state].filter(Boolean).join(', ') || '—'}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
              <span className="capitalize font-semibold text-slate-800">{vehicle}</span>
            </div>
            <span className="font-mono text-[11px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
              {vehicleNumber}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Trust: {trustScore}%</span>
        </div>
        <span className="text-orange-600 font-bold group-hover:underline flex items-center gap-1">
          Inspect & Verify →
        </span>
      </div>
    </div>
  );
}

// ─── Manual Onboard Modal ─────────────────────────────────────────────────────

interface NewApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function NewApplicationModal({ isOpen, onClose, onSuccess }: NewApplicationModalProps) {
  const { token } = useAuth() as any;
  const [submitting, setSubmitting] = useState(false);
  const [uploads, setUploads] = useState<ApplicationUploadItem[]>([]);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    emergencyContact: '',
    availability: 'full_time',
    vehicleType: 'Bike',
    vehicleNumber: '',
    previousDeliveryExperience: '',
    preferredDeliveryZones: '',
    languagePreferences: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!formData.fullName || !formData.phone || !formData.email || !formData.city || !formData.vehicleNumber) {
      toast.error('Please complete all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await submitDeliveryApplication(
        {
          ...formData,
          delivery_full_name: formData.fullName,
          delivery_phone_number: formData.phone,
          delivery_email: formData.email,
          address_line_1: formData.address,
          address_pin_code: formData.pincode,
          delivery_vehicle_type: formData.vehicleType,
          delivery_vehicle_number: formData.vehicleNumber,
          uploads,
        },
        token
      );
      toast.success('Delivery application submitted successfully');
      setUploads([]);
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => !submitting && onClose()}
      closeDisabled={submitting}
      title="Manual Agent Onboarding"
      description="Directly register an applicant for your fleet"
      icon={Truck}
      iconColorClass="bg-orange-50 text-orange-600"
      maxWidthClass="max-w-lg"
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="rounded-xl">
            Cancel
          </Button>
          <Button type="submit" form="manual-agent-onboard-form" disabled={submitting} className="rounded-xl">
            {submitting ? 'Registering...' : 'Register Candidate'}
          </Button>
        </>
      }
    >
      <form id="manual-agent-onboard-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label htmlFor="agentFullName" className="block text-foreground font-semibold mb-1">Full Legal Name *</label>
              <input
                id="agentFullName"
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Candidate Full Name"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="agentPhone" className="block text-foreground font-semibold mb-1">Phone Number *</label>
              <input
                id="agentPhone"
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="10-digit phone"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="agentEmail" className="block text-foreground font-semibold mb-1">Email Address *</label>
              <input
                id="agentEmail"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="name@email.com"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="col-span-2">
              <label htmlFor="agentAddress" className="block text-foreground font-semibold mb-1">Street Address</label>
              <input
                id="agentAddress"
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Door No, Street"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="agentCity" className="block text-foreground font-semibold mb-1">City *</label>
              <input
                id="agentCity"
                type="text"
                name="city"
                required
                value={formData.city}
                onChange={handleChange}
                placeholder="City"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="agentPincode" className="block text-foreground font-semibold mb-1">Pincode</label>
              <input
                id="agentPincode"
                type="text"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                placeholder="Postal code"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="agentVehicleType" className="block text-foreground font-semibold mb-1">Vehicle Type *</label>
              <select
                id="agentVehicleType"
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-input rounded-xl focus:ring-2 focus:ring-ring bg-background"
              >
                <option value="Bike">Bike / Motorcycle</option>
                <option value="Scooter">Scooter / EV</option>
                <option value="Van">Delivery Van</option>
                <option value="Bicycle">Bicycle</option>
              </select>
            </div>
            <div>
              <label htmlFor="agentVehicleNumber" className="block text-foreground font-semibold mb-1">Registration Plate *</label>
              <input
                id="agentVehicleNumber"
                type="text"
                name="vehicleNumber"
                required
                value={formData.vehicleNumber}
                onChange={handleChange}
                placeholder="Registration number"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <WorkforceDocumentUploadsField
            slots={[
              { type: 'profile_photo', label: 'Profile Photo' },
              { type: 'government_id', label: 'Government ID' },
              { type: 'driving_license', label: 'Driving License' },
            ]}
            uploads={uploads}
            onChange={setUploads}
            disabled={submitting}
          />
      </form>
    </BaseModal>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const DeliveryApplicationsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [applications, setApplications] = useState<DeliveryApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [city, setCity] = useState('');
  const [vehicleType, setVehicleType] = useState('');

  // Modals
  const [selectedApplication, setSelectedApplication] = useState<DeliveryApplication | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  const loadApplications = useCallback(
    async (page: number) => {
      if (!token) return;
      setLoading(true);
      try {
        const response = await fetchDeliveryApplications({
          token,
          page,
          limit: 12,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          q: searchQuery || undefined,
          city: city || undefined,
          delivery_vehicle_type: vehicleType || undefined,
        });
        const data = response?.data as any;
        setApplications(data?.applications || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } catch (error: any) {
        toast.error(error?.message || 'Failed to load applications');
      } finally {
        setLoading(false);
      }
    },
    [token, statusFilter, searchQuery, city, vehicleType]
  );

  useEffect(() => {
    loadApplications(currentPage);
  }, [loadApplications, currentPage]);

  const handleRefresh = () => {
    setCurrentPage(1);
    loadApplications(1);
    toast.success('Applications refreshed');
  };

  // Metrics summary
  const metrics = useMemo(() => {
    const pendingCount = applications.filter((a) => (a.status || a.delivery_status) === 'pending').length;
    const approvedCount = applications.filter((a) => (a.status || a.delivery_status) === 'approved').length;
    const resubmitCount = applications.filter((a) => (a.status || a.delivery_status) === 'resubmission_required').length;
    return { pendingCount, approvedCount, resubmitCount, totalCount: total };
  }, [applications, total]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Fleet Applications"
        description="Verify and audit incoming delivery partner applications submitted via the Deliver3 platform"
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link to="/seller/fleet/agents" className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" aria-hidden="true" />
                Active Fleet
              </Link>
            </Button>
            <Button type="button" size="sm" onClick={() => setIsNewModalOpen(true)} className="rounded-xl gap-1.5">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Onboard Agent
            </Button>
          </>
        }
      />

      {/* ── KPI & Verification Metrics Bar ──────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Total Received</span>
            <span className="text-2xl font-extrabold text-slate-900">{metrics.totalCount}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between bg-amber-50/30">
          <div>
            <span className="text-xs text-amber-700 font-semibold uppercase tracking-wider block">Pending Review</span>
            <span className="text-2xl font-extrabold text-amber-900">{metrics.pendingCount}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-purple-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between bg-purple-50/30">
          <div>
            <span className="text-xs text-purple-700 font-semibold uppercase tracking-wider block">Action Required</span>
            <span className="text-2xl font-extrabold text-purple-900">{metrics.resubmitCount}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
            <RotateCcw className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between bg-emerald-50/30">
          <div>
            <span className="text-xs text-emerald-700 font-semibold uppercase tracking-wider block">Approved Fleet</span>
            <span className="text-2xl font-extrabold text-emerald-900">{metrics.approvedCount}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Status Tabs ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'all', label: 'All Applications' },
          { id: 'pending', label: 'Pending Review' },
          { id: 'under_review', label: 'Under Review' },
          { id: 'resubmission_required', label: 'Resubmission Requested' },
          { id: 'approved', label: 'Approved & Active' },
          { id: 'rejected', label: 'Rejected' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setStatusFilter(tab.id);
              setCurrentPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              statusFilter === tab.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Search and Filter Controls ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setCurrentPage(1);
                loadApplications(1);
              }
            }}
            placeholder="Search candidate name, phone, email, application ID..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white shadow-sm"
          />
        </div>

        <div className="relative w-full sm:w-48">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter city..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white shadow-sm"
          />
        </div>

        <div className="relative w-full sm:w-48">
          <Truck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
            placeholder="Vehicle (Bike, EV)..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white shadow-sm"
          />
        </div>

        <button
          onClick={() => {
            setCurrentPage(1);
            loadApplications(1);
          }}
          className="px-5 py-2.5 bg-orange-600 text-white text-sm rounded-xl hover:bg-orange-700 transition-colors font-semibold shadow-sm"
        >
          Search
        </button>
        <button
          onClick={handleRefresh}
          className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors bg-white shadow-sm"
          title="Refresh applications"
        >
          <RefreshCw className="w-4 h-4 text-slate-600" />
        </button>
      </div>

      {/* Counter */}
      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{applications.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> candidate application{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : applications.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mb-4">
              <Truck className="w-8 h-8" />
            </div>
            <h3 className="font-bold text-slate-800 text-base mb-1">No candidate applications found</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              {searchQuery || city || vehicleType || statusFilter !== 'all'
                ? 'No delivery agent applications match your current active filters.'
                : 'There are currently no delivery partner applications received for your shop.'}
            </p>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-semibold hover:bg-orange-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Onboard Candidate Manually
            </button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {applications.map((app) => (
            <ApplicationCard
              key={app.applicationId}
              application={app}
              onSelect={setSelectedApplication}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <span className="text-xs font-semibold text-slate-600 px-3">
            Page {currentPage} of {pages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
            disabled={currentPage === pages}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      )}

      {/* ── Advanced Verification Dossier Modal ─────────────────────────────── */}
      <ApplicationVerificationModal
        isOpen={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        role="delivery-agent"
        application={selectedApplication}
        token={token}
        onDecisionComplete={() => {
          setSelectedApplication(null);
          loadApplications(currentPage);
        }}
      />

      {/* Manual Onboarding Modal */}
      <NewApplicationModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={() => loadApplications(1)}
      />
    </div>
  );
};

export default DeliveryApplicationsPage;
