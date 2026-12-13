'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Layers,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  ApplicationStatus,
  ApplicationStatusCounts,
  ApplicationUploadItem,
  NormalizedWorkforceApplication,
  TemporaryPasswordIssuance,
  WorkforceRole,
  fetchWorkforceApplicationCounts,
  fetchWorkforceApplications,
  submitWorkforceApplication,
} from '@/services/workforceService';
import {
  ApplicationVerificationModal,
  DecisionCompletionInfo,
} from '@/components/workforce/ApplicationVerificationModal';
import {
  WorkforceDocumentUploadsField,
  resolveAuthoritativeTrustScore,
} from '@/components/workforce/WorkforceOnboardingUtils';
import {
  APPLICATION_STATUS_META,
  WORKFORCE_ROLE_CONFIG,
} from '@/components/workforce/workforceConfig';
import {
  TemporaryPasswordBanner,
  TemporaryPasswordModal,
  WorkforceKpiGrid,
  WorkforceKpiItem,
  WorkforcePagination,
} from '@/components/workforce/WorkforceSharedPrimitives';
import { cn } from '@/lib/utils';

type StatusTabFilter = ApplicationStatus | 'all';

const STATUS_TABS: { id: StatusTabFilter; label: string }[] = [
  { id: 'pending', label: 'Pending Review' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'resubmission_required', label: 'Resubmission' },
  { id: 'approved', label: 'Approved & Active' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All Applications' },
];

const INITIAL_COUNTS: ApplicationStatusCounts = {
  all: 0,
  pending: 0,
  under_review: 0,
  resubmission_required: 0,
  approved: 0,
  rejected: 0,
};

// ─── Role-Parameterized Manual Onboarding Modal ───────────────────────────────

interface ManualOnboardModalProps {
  role: WorkforceRole;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  token: string;
}

const ManualOnboardModal: React.FC<ManualOnboardModalProps> = ({
  role,
  isOpen,
  onClose,
  onSuccess,
  token,
}) => {
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const isDelivery = role === 'delivery-agent';
  const formId = `manual-onboard-form-${role}`;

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
    vehicleType: 'Bike',
    vehicleNumber: '',
    skills: '',
    yearsOfExperience: '',
    certifications: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const missingRoleField = isDelivery ? !formData.vehicleNumber.trim() : !formData.skills.trim();
    if (
      !formData.fullName.trim() ||
      !formData.phone.trim() ||
      !formData.email.trim() ||
      !formData.city.trim() ||
      missingRoleField
    ) {
      toast.error('Please complete all required candidate fields');
      return;
    }

    setSubmitting(true);
    try {
      const payload = isDelivery
        ? {
            ...formData,
            delivery_full_name: formData.fullName.trim(),
            delivery_phone_number: formData.phone.trim(),
            delivery_email: formData.email.trim(),
            address_line_1: formData.address.trim(),
            address_pin_code: formData.pincode.trim(),
            delivery_vehicle_type: formData.vehicleType,
            delivery_vehicle_number: formData.vehicleNumber.trim(),
            uploads,
          }
        : {
            ...formData,
            provider_name: formData.fullName.trim(),
            provider_phone_number: formData.phone.trim(),
            provider_email: formData.email.trim(),
            address_line_1: formData.address.trim(),
            address_pin_code: formData.pincode.trim(),
            uploads,
          };

      await submitWorkforceApplication(role, payload, token);
      toast.success(`${cfg.singularTitle} candidate registered successfully`);
      setUploads([]);
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        state: '',
        country: 'India',
        pincode: '',
        vehicleType: 'Bike',
        vehicleNumber: '',
        skills: '',
        yearsOfExperience: '',
        certifications: '',
      });
      onSuccess();
      onClose();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => !submitting && onClose()}
      closeDisabled={submitting}
      title={cfg.applicationsCopy.manualOnboardTitle}
      description={cfg.applicationsCopy.manualOnboardDescription}
      icon={cfg.icon}
      iconColorClass={cfg.theme.iconBox}
      maxWidthClass="max-w-lg"
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="rounded-xl">
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={submitting} className="rounded-xl bg-slate-900 text-white hover:bg-slate-800">
            {submitting ? 'Registering...' : 'Register Candidate'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label htmlFor={`${formId}-name`} className="mb-1 block font-semibold text-foreground">
              Full Legal Name *
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Candidate Full Name"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-phone`} className="mb-1 block font-semibold text-foreground">
              Phone Number *
            </label>
            <input
              id={`${formId}-phone`}
              type="tel"
              name="phone"
              required
              value={formData.phone}
              onChange={handleChange}
              placeholder="10-digit phone"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-email`} className="mb-1 block font-semibold text-foreground">
              Email Address *
            </label>
            <input
              id={`${formId}-email`}
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="name@email.com"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="col-span-2">
            <label htmlFor={`${formId}-address`} className="mb-1 block font-semibold text-foreground">
              Street Address
            </label>
            <input
              id={`${formId}-address`}
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Door No, Street"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-city`} className="mb-1 block font-semibold text-foreground">
              City *
            </label>
            <input
              id={`${formId}-city`}
              type="text"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              placeholder="City"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${formId}-pincode`} className="mb-1 block font-semibold text-foreground">
              Pincode
            </label>
            <input
              id={`${formId}-pincode`}
              type="text"
              name="pincode"
              value={formData.pincode}
              onChange={handleChange}
              placeholder="Postal code"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
            />
          </div>

          {isDelivery ? (
            <>
              <div>
                <label htmlFor={`${formId}-vehicleType`} className="mb-1 block font-semibold text-foreground">
                  Vehicle Type *
                </label>
                <select
                  id={`${formId}-vehicleType`}
                  name="vehicleType"
                  value={formData.vehicleType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
                >
                  <option value="Bike">Bike / Motorcycle</option>
                  <option value="Scooter">Scooter / EV</option>
                  <option value="Van">Delivery Van</option>
                  <option value="Bicycle">Bicycle</option>
                </select>
              </div>
              <div>
                <label htmlFor={`${formId}-vehicleNumber`} className="mb-1 block font-semibold text-foreground">
                  Registration Plate *
                </label>
                <input
                  id={`${formId}-vehicleNumber`}
                  type="text"
                  name="vehicleNumber"
                  required
                  value={formData.vehicleNumber}
                  onChange={handleChange}
                  placeholder="Registration number"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
                />
              </div>
            </>
          ) : (
            <>
              <div className="col-span-2">
                <label htmlFor={`${formId}-skills`} className="mb-1 block font-semibold text-foreground">
                  Primary Trade & Skills *
                </label>
                <input
                  id={`${formId}-skills`}
                  type="text"
                  name="skills"
                  required
                  value={formData.skills}
                  onChange={handleChange}
                  placeholder="e.g. AC Repair, Electrical Wiring, Plumbing"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label htmlFor={`${formId}-exp`} className="mb-1 block font-semibold text-foreground">
                  Years of Experience
                </label>
                <input
                  id={`${formId}-exp`}
                  type="number"
                  name="yearsOfExperience"
                  value={formData.yearsOfExperience}
                  onChange={handleChange}
                  placeholder="e.g. 3"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label htmlFor={`${formId}-certs`} className="mb-1 block font-semibold text-foreground">
                  Certifications
                </label>
                <input
                  id={`${formId}-certs`}
                  type="text"
                  name="certifications"
                  value={formData.certifications}
                  onChange={handleChange}
                  placeholder="e.g. ITI, Brand Certified"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 focus:ring-2 focus:ring-ring"
                />
              </div>
            </>
          )}
        </div>

        <WorkforceDocumentUploadsField
          slots={cfg.documentSlots}
          uploads={uploads}
          onChange={setUploads}
          disabled={submitting}
        />
      </form>
    </BaseModal>
  );
};

// ─── Unified Application Card ─────────────────────────────────────────────────

const ApplicationCard: React.FC<{
  application: NormalizedWorkforceApplication;
  onSelect: (app: NormalizedWorkforceApplication) => void;
}> = ({ application, onSelect }) => {
  const cfg = WORKFORCE_ROLE_CONFIG[application.role];
  const Icon = cfg.icon;
  const isDelivery = application.role === 'delivery-agent';
  const style = APPLICATION_STATUS_META[application.status] || APPLICATION_STATUS_META.pending;

  const trustScore = useMemo(
    () => resolveAuthoritativeTrustScore(application.raw, application.role),
    [application.raw, application.role]
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(application)}
      className={cn(
        'group flex w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:shadow-lg',
        style.hoverBorder
      )}
    >
      <div className="w-full">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-sm transition-transform group-hover:scale-105',
                cfg.theme.iconGradient
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className={cn('truncate text-sm font-bold text-slate-900 transition-colors', cfg.theme.hoverText)}>
                {application.fullName}
              </h3>
              <p className="truncate font-mono text-[11px] text-slate-400">{application.applicationId}</p>
            </div>
          </div>
          <span className={cn('inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', style.badgeClass)}>
            {style.shortLabel}
          </span>
        </div>

        <div className="mt-3 space-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{application.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{application.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">
              {[application.city, application.state].filter(Boolean).join(', ') || '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {isDelivery ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-semibold capitalize text-slate-800">
                  <Truck className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  {application.vehicleType || 'Vehicle unassigned'}
                </span>
                <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                  {application.vehicleNumber || '—'}
                </span>
              </>
            ) : (
              <>
                <span className="truncate font-semibold capitalize text-slate-800">
                  {application.skills || 'General Service Technician'}
                </span>
                <span className="shrink-0 rounded border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[11px] text-teal-800">
                  Exp: {application.experienceYears ?? '2+'}y
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust: {trustScore}%
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            <FileText className="h-3 w-3" aria-hidden="true" />
            {application.uploads.length} docs
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-bold text-slate-800 group-hover:underline">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Inspect
        </span>
      </div>
    </button>
  );
};

// ─── Main Shared View ─────────────────────────────────────────────────────────

export const WorkforceApplicationsView: React.FC<{ role: WorkforceRole }> = ({ role }) => {
  const { token, loading: authLoading } = useAuth() as { token?: string; loading?: boolean };
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const isDelivery = role === 'delivery-agent';
  const Icon = cfg.icon;

  const [applications, setApplications] = useState<NormalizedWorkforceApplication[]>([]);
  const [counts, setCounts] = useState<ApplicationStatusCounts>(INITIAL_COUNTS);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Default to 'pending' so verified applications NEVER appear in the default Pending Applications view
  const [statusFilter, setStatusFilter] = useState<StatusTabFilter>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [roleExtraFilter, setRoleExtraFilter] = useState('');

  // Modals & Credential Issuance State
  const [selectedApplication, setSelectedApplication] = useState<NormalizedWorkforceApplication | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [latestIssuance, setLatestIssuance] = useState<TemporaryPasswordIssuance | null>(null);
  const [modalIssuance, setModalIssuance] = useState<TemporaryPasswordIssuance | null>(null);

  const loadData = useCallback(
    async (page: number, skipCache = false) => {
      if (!token) {
        if (!authLoading) setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [listResult, countsResult] = await Promise.all([
          fetchWorkforceApplications(role, {
            token,
            page,
            limit: 12,
            status: statusFilter,
            q: searchQuery.trim() || undefined,
            city: cityFilter.trim() || undefined,
            vehicleType: isDelivery ? roleExtraFilter.trim() || undefined : undefined,
            categories: !isDelivery ? roleExtraFilter.trim() || undefined : undefined,
            skipCache,
          }),
          fetchWorkforceApplicationCounts(role, token, skipCache),
        ]);

        setApplications(listResult.applications);
        setTotal(listResult.total);
        setPages(listResult.pages);
        setCounts(countsResult);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to load applications';
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [authLoading, token, role, statusFilter, searchQuery, cityFilter, roleExtraFilter, isDelivery]
  );

  useEffect(() => {
    void loadData(currentPage, false);
  }, [loadData, currentPage]);

  const handleRefresh = () => {
    setCurrentPage(1);
    void loadData(1, true);
    toast.success('Applications refreshed');
  };

  const handleDecisionComplete = useCallback(
    (info?: DecisionCompletionInfo) => {
      setSelectedApplication(null);

      if (info) {
        // Optimistic immediate removal/update so verified apps vanish from pending instantaneously
        setApplications((prev) => {
          if (statusFilter !== 'all' && statusFilter !== info.nextStatus) {
            return prev.filter((item) => item.applicationId !== info.applicationId);
          }
          return prev.map((item) =>
            item.applicationId === info.applicationId
              ? { ...item, status: info.nextStatus }
              : item
          );
        });

        setCounts((prev) => {
          const next = { ...prev };
          if (statusFilter !== 'all' && next[statusFilter] > 0) {
            next[statusFilter] = Math.max(0, next[statusFilter] - 1);
          }
          next[info.nextStatus] = (next[info.nextStatus] || 0) + 1;
          return next;
        });

        if (info.issuance) {
          setLatestIssuance(info.issuance);
          setModalIssuance(info.issuance);
        }
      }

      // Authoritative uncached re-fetch to guarantee DB parity
      void loadData(currentPage, true);
    },
    [statusFilter, currentPage, loadData]
  );

  const kpiItems: WorkforceKpiItem[] = useMemo(
    () => [
      {
        id: 'pending',
        label: 'Pending Review',
        value: counts.pending,
        helper: 'Awaiting seller audit',
        icon: Clock,
        toneClass: 'border-amber-200/80 bg-amber-50/30',
        iconBgClass: 'bg-amber-100 text-amber-800',
      },
      {
        id: 'under_review',
        label: 'Under Review',
        value: counts.under_review,
        helper: 'In progress checks',
        icon: Eye,
        toneClass: 'border-sky-200/80 bg-sky-50/30',
        iconBgClass: 'bg-sky-100 text-sky-800',
      },
      {
        id: 'resubmission',
        label: 'Action Required',
        value: counts.resubmission_required,
        helper: 'Doc resubmissions',
        icon: RotateCcw,
        toneClass: 'border-purple-200/80 bg-purple-50/30',
        iconBgClass: 'bg-purple-100 text-purple-800',
      },
      {
        id: 'approved',
        label: 'Approved & Active',
        value: counts.approved,
        helper: 'Verified workforce',
        icon: ShieldCheck,
        toneClass: 'border-emerald-200/80 bg-emerald-50/30',
        iconBgClass: 'bg-emerald-100 text-emerald-800',
      },
      {
        id: 'rejected',
        label: 'Rejected / Declined',
        value: counts.rejected,
        helper: `${counts.all} total received`,
        icon: XCircle,
        toneClass: 'border-slate-200/90',
        iconBgClass: 'bg-slate-100 text-slate-700',
      },
    ],
    [counts]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.applicationsCopy.title}
        description={cfg.applicationsCopy.description}
        onRefresh={handleRefresh}
        isRefreshing={loading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link href={cfg.routes.directory} className="inline-flex items-center gap-1.5">
                <Icon className="h-4 w-4" aria-hidden="true" />
                Active {cfg.pluralTitle}
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsNewModalOpen(true)}
              className="rounded-xl gap-1.5 bg-slate-900 text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Onboard Candidate
            </Button>
          </div>
        }
      />

      <TemporaryPasswordBanner
        issuance={latestIssuance}
        onDismiss={() => setLatestIssuance(null)}
      />

      <WorkforceKpiGrid items={kpiItems} />

      {/* ── Status Tabs ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-2">
        {STATUS_TABS.map((tab) => {
          const tabCount = counts[tab.id];
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setCurrentPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-all',
                isActive
                  ? cfg.theme.activeTab
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                )}
              >
                {tabCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Search & Filters ────────────────────────────────────────────────── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setCurrentPage(1);
          void loadData(1, true);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isDelivery
                ? 'Search candidate name, phone, email, application ID...'
                : 'Search technician name, phone, skills, application ID...'
            }
            className={cn(
              'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2',
              cfg.theme.focusRing
            )}
          />
        </div>

        <div className="relative w-full sm:w-44">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter city..."
            className={cn(
              'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2',
              cfg.theme.focusRing
            )}
          />
        </div>

        <div className="relative w-full sm:w-52">
          {isDelivery ? (
            <Truck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          ) : (
            <Layers className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          )}
          <input
            type="text"
            value={roleExtraFilter}
            onChange={(e) => setRoleExtraFilter(e.target.value)}
            placeholder={isDelivery ? 'Vehicle (Bike, EV)...' : 'Filter trade / category...'}
            className={cn(
              'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2',
              cfg.theme.focusRing
            )}
          />
        </div>

        <div className="flex gap-2">
          <Button type="submit" className={cn('rounded-xl px-5', cfg.theme.primaryButton)}>
            Search
          </Button>
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh applications"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </form>

      {error && (
        <ErrorState
          message={error}
          onRetry={() => void loadData(currentPage, true)}
          retrying={loading}
          compact
        />
      )}

      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{applications.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span>{' '}
          {statusFilter === 'all' ? 'total' : APPLICATION_STATUS_META[statusFilter].shortLabel.toLowerCase()} application
          {total !== 1 ? 's' : ''}
        </p>
      )}

      {/* ── Grid ────────────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Icon}
          title={cfg.applicationsCopy.emptyTitle}
          description={cfg.applicationsCopy.emptyDescription}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {statusFilter !== 'all' && counts.all > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setCurrentPage(1);
                  }}
                  className="rounded-xl"
                >
                  View All Applications ({counts.all})
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => setIsNewModalOpen(true)}
                className="rounded-xl gap-1.5 bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Onboard Candidate Manually
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {applications.map((app) => (
            <ApplicationCard
              key={app.applicationId}
              application={app}
              onSelect={setSelectedApplication}
            />
          ))}
        </div>
      )}

      <WorkforcePagination
        currentPage={currentPage}
        totalPages={pages}
        onPageChange={setCurrentPage}
      />

      {/* Verification Dossier Modal */}
      <ApplicationVerificationModal
        isOpen={Boolean(selectedApplication)}
        onClose={() => setSelectedApplication(null)}
        role={role}
        application={selectedApplication ? selectedApplication.raw : null}
        token={token || ''}
        onDecisionComplete={handleDecisionComplete}
      />

      {/* Manual Onboarding Modal */}
      <ManualOnboardModal
        role={role}
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={() => void loadData(1, true)}
        token={token || ''}
      />

      {/* Post-Approval Single-Use Temporary Password Modal */}
      <TemporaryPasswordModal
        issuance={modalIssuance}
        onClose={() => setModalIssuance(null)}
      />
    </div>
  );
};
