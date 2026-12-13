'use client';

import React, { useState, useMemo, useCallback, useEffect, useId } from 'react';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Truck,
  Wrench,
  ShieldCheck,
  User,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  RotateCcw,
  DollarSign,
  Eye,
  EyeOff,
  Check,
  Copy,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import {
  ApplicationStatus,
  ApplicationUploadItem,
  DeliveryApplication,
  ServiceApplication,
  TemporaryPasswordIssuance,
  WorkforceRole,
  approveWorkforceApplication,
  markWorkforceApplicationUnderReview,
  rejectWorkforceApplication,
  requestWorkforceResubmission,
  resolveRawApplicationStatus,
} from '@/services/workforceService';
import { resolveAuthoritativeTrustScore } from '@/components/workforce/WorkforceOnboardingUtils';
import {
  APPLICATION_STATUS_META,
  WORKFORCE_ROLE_CONFIG,
} from '@/components/workforce/workforceConfig';

// ─── Interfaces & Types ───────────────────────────────────────────────────────

export type VerificationRole = WorkforceRole;

export interface DecisionCompletionInfo {
  applicationId: string;
  nextStatus: ApplicationStatus;
  issuance?: TemporaryPasswordIssuance;
}

export interface ApplicationVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: VerificationRole;
  application: DeliveryApplication | ServiceApplication | null;
  token: string;
  onDecisionComplete: (info?: DecisionCompletionInfo) => void;
}

type TabType = 'overview' | 'documents' | 'checklist' | 'terms';

function generateSecureTemporaryPassword(): string {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return `OPENTRADE@${rand}${Math.floor(1000 + Math.random() * 9000)}`;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export const ApplicationVerificationModal: React.FC<ApplicationVerificationModalProps> = (props) => {
  if (!props.isOpen || !props.application) return null;
  return (
    <ApplicationVerificationModalContent
      {...props}
      application={props.application}
    />
  );
};

interface ApplicationVerificationModalContentProps
  extends Omit<ApplicationVerificationModalProps, 'application'> {
  application: DeliveryApplication | ServiceApplication;
}

const ApplicationVerificationModalContent: React.FC<ApplicationVerificationModalContentProps> = ({
  onClose,
  role,
  application,
  token,
  onDecisionComplete,
}) => {
  const titleId = useId();
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const isDelivery = role === 'delivery-agent';

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const deliveryApp = isDelivery ? (application as DeliveryApplication) : null;
  const serviceApp = !isDelivery ? (application as ServiceApplication) : null;
  const rawRecord = application as unknown as Record<string, any>;
  const draft = (application.draft as Record<string, any>) || {};

  // Resolved applicant info
  const fullName =
    application.fullName ||
    rawRecord.delivery_full_name ||
    rawRecord.provider_name ||
    draft.fullName ||
    'Applicant';
  const email =
    application.email ||
    rawRecord.delivery_email ||
    rawRecord.provider_email ||
    draft.email ||
    '—';
  const phone =
    application.phone ||
    rawRecord.delivery_phone_number ||
    rawRecord.provider_phone_number ||
    draft.phone ||
    '—';

  const currentStatus = resolveRawApplicationStatus(rawRecord);
  const statusInfo = APPLICATION_STATUS_META[currentStatus];
  const isAlreadyApproved = currentStatus === 'approved';

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Sub-action Dialog states
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showResubmitDialog, setShowResubmitDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Document Zoom / Inspection Modal
  const [inspectingDoc, setInspectingDoc] = useState<ApplicationUploadItem | null>(null);

  // Verification Checklist State
  const existingChecklist = application.verificationChecklist || application.verification_checklist;
  const [checklist, setChecklist] = useState({
    identityVerified: Boolean(existingChecklist?.idVerified),
    licenseOrTradeVerified: Boolean(existingChecklist?.licenseVerified || existingChecklist?.tradeVerified),
    vehicleVerified: Boolean(existingChecklist?.vehicleVerified),
    addressVerified: Boolean(existingChecklist?.addressVerified),
    backgroundVerified: Boolean(existingChecklist?.backgroundVerified),
  });

  // Onboarding Terms & Form State
  const [assignedRegions, setAssignedRegions] = useState<string>(
    deliveryApp?.preferredDeliveryZones ||
      (draft.preferredDeliveryZones as string) ||
      (draft.preferredWorkingZones as string) ||
      `${application.city || 'Central Zone'}, 5km radius`
  );
  const [categoriesInput, setCategoriesInput] = useState<string>(
    (serviceApp?.categories || []).join(', ') || (draft.categories as string) || 'General Service'
  );
  const [compensationRate, setCompensationRate] = useState<string>(
    application.compensationRate
      ? String(application.compensationRate)
      : isDelivery
        ? '₹45 per completed delivery'
        : '85% payout to executor (15% platform fee)'
  );

  const [tempPassword, setTempPassword] = useState<string>(() => generateSecureTemporaryPassword());
  const [showTempPassword, setShowTempPassword] = useState<boolean>(false);

  const handleGenerateRandomPassword = useCallback(() => {
    const newPwd = generateSecureTemporaryPassword();
    setTempPassword(newPwd);
    toast.success('Generated new random single-use password');
  }, []);

  const [sellerNotes, setSellerNotes] = useState<string>(application.reviewNotes || '');

  // Rejection & Resubmission form states
  const [rejectionReason, setRejectionReason] = useState<string>('Failed Background & Compliance Verification');
  const [rejectionNotes, setRejectionNotes] = useState<string>('');
  const [resubmissionDefects, setResubmissionDefects] = useState<string[]>([
    isDelivery ? 'driving_license' : 'certification',
  ]);
  const [resubmissionInstructions, setResubmissionInstructions] = useState<string>('');
  const [testUnverifiedOverride, setTestUnverifiedOverride] = useState<boolean>(false);
  const [overrideReason, setOverrideReason] = useState<string>('');

  const calculatedTrustScore = useMemo(
    () => resolveAuthoritativeTrustScore(application, role),
    [application, role]
  );

  const checklistCompletion = useMemo(() => {
    const keys = Object.keys(checklist) as (keyof typeof checklist)[];
    const completed = keys.filter((k) => checklist[k]).length;
    return Math.round((completed / keys.length) * 100);
  }, [checklist]);

  const uploads: ApplicationUploadItem[] = useMemo(() => {
    if (Array.isArray(application.uploads) && application.uploads.length > 0) {
      return application.uploads;
    }
    if (Array.isArray(draft.uploads) && draft.uploads.length > 0) {
      return draft.uploads as ApplicationUploadItem[];
    }
    return [];
  }, [application.uploads, draft.uploads]);

  const meetsStandardVerification = uploads.length > 0 && checklistCompletion === 100;
  const canSubmitApproval =
    meetsStandardVerification || (testUnverifiedOverride && overrideReason.trim().length >= 5);

  const applicationId = application.applicationId || rawRecord.application_id || '';

  // ─── Action Handlers ────────────────────────────────────────────────────────

  const handleApprove = async () => {
    const cleanPassword = tempPassword.trim();
    if (!cleanPassword || cleanPassword.length < 6) {
      toast.error('Temporary password must be at least 6 characters.');
      return;
    }

    if (!meetsStandardVerification) {
      if (!testUnverifiedOverride) {
        toast.error('Standard approval requires supporting documents and 100% due-diligence checklist completion.');
        return;
      }
      if (overrideReason.trim().length < 5) {
        toast.error('Please enter an audit reason (minimum 5 characters) for Test / Unverified QA Override.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        temporary_password: cleanPassword,
        review_notes:
          sellerNotes ||
          (testUnverifiedOverride
            ? `QA Override: ${overrideReason.trim()}`
            : 'Approved by shop owner after verified document audit.'),
        assigned_regions: assignedRegions.split(',').map((r) => r.trim()).filter(Boolean),
        categories: !isDelivery ? categoriesInput.split(',').map((c) => c.trim()).filter(Boolean) : undefined,
        compensation_rate: compensationRate,
        verification_checklist: {
          idVerified: checklist.identityVerified,
          licenseVerified: isDelivery ? checklist.licenseOrTradeVerified : undefined,
          tradeVerified: !isDelivery ? checklist.licenseOrTradeVerified : undefined,
          vehicleVerified: checklist.vehicleVerified,
          addressVerified: checklist.addressVerified,
          backgroundVerified: checklist.backgroundVerified,
        },
        trust_score: calculatedTrustScore,
        ...(testUnverifiedOverride && !meetsStandardVerification
          ? {
              test_unverified_override: true,
              override_reason: overrideReason.trim(),
            }
          : {}),
      };

      const result = await approveWorkforceApplication(role, applicationId, payload, token);
      const approvedData = result?.data;
      const workerId =
        approvedData?.employee_id ||
        approvedData?.deliver_agent_id ||
        approvedData?.executor_id ||
        approvedData?.employeeId ||
        applicationId;

      const issuedPassword =
        approvedData?.temporary_password ||
        approvedData?.temporaryPassword ||
        cleanPassword;

      const emailSent = Boolean(
        approvedData?.email_dispatched ?? approvedData?.email_sent ?? approvedData?.emailSent
      );
      const notificationSent = Boolean(
        approvedData?.notification_sent ?? approvedData?.notificationSent ?? emailSent
      );

      const issuance: TemporaryPasswordIssuance = {
        workerId,
        workerName: fullName,
        email,
        role,
        temporaryPassword: issuedPassword,
        singleUse: Boolean(approvedData?.single_use_temp_password ?? true),
        mustChangePassword: Boolean(approvedData?.must_change_password ?? approvedData?.mustChangePassword ?? true),
        emailSent,
        notificationSent,
        deliveryChannelLabel: emailSent
          ? 'Emailed & Portal Notification Sent'
          : notificationSent
            ? 'Deliver3 Portal Notified'
            : 'Ready to Share with Worker',
        issuedAt: new Date().toISOString(),
        expiresAt: approvedData?.expires_at || approvedData?.expiresAt,
      };

      toast.success(`${cfg.singularTitle} approved (${workerId})!`);
      setShowApproveConfirm(false);
      onDecisionComplete({
        applicationId,
        nextStatus: 'approved',
        issuance,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to approve application';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason) {
      toast.error('Please select a rejection reason');
      return;
    }
    setIsSubmitting(true);
    try {
      await rejectWorkforceApplication(
        role,
        applicationId,
        {
          reason: rejectionReason,
          reviewNotes: rejectionNotes || rejectionReason,
        },
        token
      );
      toast.success('Application rejected.');
      setShowRejectDialog(false);
      onDecisionComplete({
        applicationId,
        nextStatus: 'rejected',
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reject application';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestResubmission = async () => {
    if (resubmissionDefects.length === 0) {
      toast.error('Please select at least one document requiring resubmission');
      return;
    }
    setIsSubmitting(true);
    try {
      await requestWorkforceResubmission(
        role,
        applicationId,
        {
          reason:
            resubmissionInstructions ||
            'Please re-upload clearer, legible copies of the selected documents.',
          resubmissionRequiredFor: resubmissionDefects,
          reviewNotes: resubmissionInstructions,
        },
        token
      );
      toast.success('Resubmission request sent to applicant.');
      setShowResubmitDialog(false);
      onDecisionComplete({
        applicationId,
        nextStatus: 'resubmission_required',
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to request resubmission';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkUnderReview = async () => {
    setIsSubmitting(true);
    try {
      await markWorkforceApplicationUnderReview(
        role,
        applicationId,
        { review_notes: sellerNotes || 'Moved to under review by seller.' },
        token
      );
      toast.success('Application moved to Under Review');
      onDecisionComplete({
        applicationId,
        nextStatus: 'under_review',
      });
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to move to under review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl">
        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div
          className={`relative p-6 text-white ${
            isDelivery
              ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700'
              : 'bg-gradient-to-r from-teal-700 via-emerald-600 to-teal-800'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm transition-all hover:bg-white/20"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-col justify-between gap-4 pr-12 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-inner backdrop-blur-md">
                {isDelivery ? <Truck className="h-8 w-8" /> : <Wrench className="h-8 w-8" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id={titleId} className="text-xl font-bold tracking-tight sm:text-2xl">
                    {fullName}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/20 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {statusInfo.label}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 font-mono text-xs opacity-90">
                  <span>ID: {applicationId}</span>
                  <span>•</span>
                  <span>
                    Applied:{' '}
                    {application.submittedAt
                      ? new Date(application.submittedAt).toLocaleDateString()
                      : 'Recent'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 backdrop-blur-md">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">
                  Automated Trust Score
                </span>
                <span className="text-xl font-extrabold">{calculatedTrustScore}%</span>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/20 text-xs font-bold text-white">
                {calculatedTrustScore >= 80 ? 'HIGH' : calculatedTrustScore >= 50 ? 'MED' : 'LOW'}
              </div>
            </div>
          </div>

          {/* ── Navigation Tabs ──────────────────────────────────────────────── */}
          <div className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-white/20 pb-0 sm:gap-2">
            {(
              [
                { id: 'overview', label: 'Candidate Dossier', icon: User },
                { id: 'documents', label: `Document Vault (${uploads.length})`, icon: FileText },
                { id: 'checklist', label: `Due Diligence (${checklistCompletion}%)`, icon: ShieldCheck },
                { id: 'terms', label: 'Onboarding & Password', icon: DollarSign },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-t-xl border-b-2 px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    activeTab === tab.id
                      ? 'border-white bg-white text-slate-900 shadow-sm'
                      : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Content Area ────────────────────────────────────────────────────── */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <User className="h-3.5 w-3.5 text-slate-700" /> Personal Identity & Contact
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">Legal Name</span>
                      <span className="font-semibold text-slate-900">{fullName}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">Contact Number</span>
                      <a href={`tel:${phone}`} className="flex items-center gap-1 font-semibold text-amber-700 hover:underline">
                        <Phone className="h-3 w-3" /> {phone}
                      </a>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">Email Address</span>
                      <a href={`mailto:${email}`} className="flex items-center gap-1 font-semibold text-amber-700 hover:underline">
                        <Mail className="h-3 w-3" /> {email}
                      </a>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-500">Emergency Contact</span>
                      <span className="font-medium text-slate-900">{application.emergencyContact || draft.emergencyContact || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-700" /> Registered Location & Coverage
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">Residential Address</span>
                      <span className="max-w-[200px] truncate text-right font-medium text-slate-900">
                        {application.address || draft.address || '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">City / District</span>
                      <span className="font-semibold text-slate-900">{application.city || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-200/60 py-1">
                      <span className="text-slate-500">State / Region</span>
                      <span className="font-medium text-slate-900">{application.state || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-500">Pincode</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {application.address_pin_code || application.pincode || draft.pincode || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {isDelivery ? (
                <div className="space-y-4 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 to-orange-50/50 p-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                    <Truck className="h-4 w-4 text-orange-600" /> Logistics & Vehicle Specifications
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div className="rounded-xl border border-amber-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Vehicle Type</span>
                      <span className="text-sm font-bold capitalize text-slate-900">
                        {deliveryApp?.delivery_vehicle_type || draft.delivery_vehicle_type || deliveryApp?.vehicleType || 'Two Wheeler'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-amber-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Registration Plate</span>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {deliveryApp?.delivery_vehicle_number || draft.delivery_vehicle_number || deliveryApp?.vehicleNumber || '—'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-amber-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Work Availability</span>
                      <span className="text-sm font-bold text-slate-900">
                        {application.availability || draft.availability || 'Full-time'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-amber-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Languages</span>
                      <span className="text-sm font-bold text-slate-900">
                        {draft.languagePreferences || 'Hindi, English'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/50 to-emerald-50/50 p-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-800">
                    <Wrench className="h-4 w-4 text-teal-600" /> Trade Specialization & Experience
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-xl border border-teal-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Years of Experience</span>
                      <span className="text-sm font-bold text-slate-900">
                        {serviceApp?.experienceYears || draft.yearsOfExperience || draft.experienceYears || '2+ years'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-teal-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Availability Mode</span>
                      <span className="text-sm font-bold text-slate-900">
                        {application.availability || draft.availability || 'Flexible / On-demand'}
                      </span>
                    </div>
                    <div className="rounded-xl border border-teal-200/60 bg-white p-3">
                      <span className="block text-[11px] text-slate-400">Operating Radius</span>
                      <span className="text-sm font-bold text-slate-900">
                        {draft.preferredWorkingZones || 'Local City Wide'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 rounded-xl border border-teal-200/60 bg-white p-4 text-xs">
                    <div>
                      <span className="mb-1 block font-semibold text-slate-700">Core Skills & Subcategories:</span>
                      <p className="font-medium text-slate-800">{serviceApp?.skills || draft.skills || 'General Installation and Maintenance'}</p>
                    </div>
                    {(serviceApp?.certifications || draft.certifications) && (
                      <div className="border-t border-slate-100 pt-2">
                        <span className="mb-1 block font-semibold text-slate-700">Trade Certifications:</span>
                        <p className="text-slate-600">{serviceApp?.certifications || draft.certifications}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Uploaded Credentials & Identity Documents</h3>
                  <p className="text-xs text-slate-500">Inspect documents for visual clarity, seal authenticity, and matching identity.</p>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {uploads.length} File{uploads.length !== 1 ? 's' : ''} Stored
                </span>
              </div>

              {uploads.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
                  No verification documents uploaded by this applicant yet. Use Request Resubmission or QA Override if testing.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {uploads.map((doc, idx) => (
                    <div
                      key={`${doc.type}-${idx}`}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm transition-all hover:border-amber-300 hover:bg-white"
                    >
                      <div>
                        <div className="mb-3 flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                              <FileText className="h-5 w-5" />
                            </div>
                            <div>
                              <span className="block text-xs font-bold capitalize text-slate-900">{doc.label}</span>
                              <span className="font-mono text-[10px] text-slate-400">{doc.fileName}</span>
                            </div>
                          </div>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Uploaded
                          </span>
                        </div>

                        <div
                          onClick={() => setInspectingDoc(doc)}
                          className="group relative mb-3 h-32 cursor-pointer overflow-hidden rounded-xl bg-slate-200"
                        >
                          <img
                            src={buildCloudinaryUrl(doc.url, { width: 480 })}
                            alt={doc.label}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-950/40 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <Eye className="h-4 w-4" /> Click to Inspect
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200/60 pt-2 text-xs">
                        <span className="text-[11px] text-slate-400">{Math.round((doc.size || 0) / 1024)} KB</span>
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-amber-700"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Full Size
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'checklist' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Verification Readiness Checklist</h3>
                    <p className="text-xs text-slate-500">Verify every step before onboarding the applicant.</p>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-amber-700">{checklistCompletion}% Complete</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                    style={{ width: `${checklistCompletion}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'identityVerified' as const,
                    title: '1. Government Identity Verification',
                    desc: `Matched legal name (${fullName}) against Government ID.`,
                  },
                  {
                    key: 'licenseOrTradeVerified' as const,
                    title: `2. ${isDelivery ? 'Driving License Valid' : 'Trade Qualification & Skills Verified'}`,
                    desc: isDelivery
                      ? 'Confirmed driving license is active, non-expired, and matches vehicle class.'
                      : 'Confirmed technical competency, trade license, or repair proficiency.',
                  },
                  {
                    key: 'vehicleVerified' as const,
                    title: `3. ${isDelivery ? 'Vehicle Registration & Roadworthiness' : 'Equipment & Tooling Readiness'}`,
                    desc: isDelivery
                      ? `Confirmed vehicle plate (${deliveryApp?.delivery_vehicle_number || draft.delivery_vehicle_number || 'on file'}) is valid.`
                      : 'Confirmed technician possesses required diagnostic tools and safety equipment.',
                  },
                  {
                    key: 'addressVerified' as const,
                    title: '4. Operational Radius & Pincode Feasibility',
                    desc: `Confirmed candidate operates within reachable distance (${application.city || 'local'}).`,
                  },
                  {
                    key: 'backgroundVerified' as const,
                    title: '5. Background Pre-screening & Conduct Audit',
                    desc: 'Candidate acknowledged platform code of conduct and customer OTP verification rules.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 transition-colors hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checklist[item.key]}
                      onChange={(e) => setChecklist({ ...checklist, [item.key]: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <div>
                      <span className="block text-sm font-bold text-slate-900">{item.title}</span>
                      <span className="text-xs text-slate-500">{item.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-4 text-xs">
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-sm font-bold text-slate-900">Onboarding Terms & Single-Use Portal Password</h3>
                <p className="text-slate-500">These parameters are provisioned directly into the worker profile upon approval.</p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      {isDelivery ? 'Assigned Delivery Zones / Pin Codes' : 'Assigned Service Coverage Zones'}
                    </label>
                    <input
                      type="text"
                      value={assignedRegions}
                      onChange={(e) => setAssignedRegions(e.target.value)}
                      placeholder="e.g. Koramangala, Indiranagar, 560001"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  {!isDelivery && (
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Assigned Service Categories</label>
                      <input
                        type="text"
                        value={categoriesInput}
                        onChange={(e) => setCategoriesInput(e.target.value)}
                        placeholder="e.g. AC Repair, Electrical, Plumbing"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Compensation / Payout Agreement</label>
                    <input
                      type="text"
                      value={compensationRate}
                      onChange={(e) => setCompensationRate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-semibold text-slate-700">Single-Use Temporary Password</label>
                      <button
                        type="button"
                        onClick={handleGenerateRandomPassword}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Generate</span>
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showTempPassword ? 'text' : 'password'}
                          value={tempPassword}
                          onChange={(e) => setTempPassword(e.target.value)}
                          placeholder="Custom or generated password"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-10 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowTempPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                          title={showTempPassword ? 'Hide password' : 'Show password'}
                        >
                          {showTempPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!tempPassword) return;
                          navigator.clipboard.writeText(tempPassword);
                          toast.success('Temporary password copied');
                        }}
                        className="flex shrink-0 items-center justify-center rounded-xl border border-slate-300 p-2.5 text-slate-600 hover:bg-slate-100"
                        title="Copy password"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateRandomPassword}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                        title="Generate random password"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      Single-use credential. Worker is forced to set a permanent password immediately upon first login on Deliver3.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Internal Seller Review Notes (Audit Trail)</label>
                  <textarea
                    rows={2}
                    value={sellerNotes}
                    onChange={(e) => setSellerNotes(e.target.value)}
                    placeholder="Confidential notes regarding document validity or onboarding terms..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer Actions ──────────────────────────────────────────────────── */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Info className="h-4 w-4 text-slate-400" />
            <span>
              {isAlreadyApproved
                ? 'This candidate has already been verified and provisioned.'
                : 'Decisions immediately sync across Seller1 and Deliver3.'}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            {!isAlreadyApproved && (
              <>
                {currentStatus === 'pending' && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleMarkUnderReview}
                    className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 disabled:opacity-50"
                  >
                    Mark Under Review
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowRejectDialog(true)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                >
                  Reject Candidate
                </button>
                <button
                  type="button"
                  onClick={() => setShowResubmitDialog(true)}
                  className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-700 transition-colors hover:bg-purple-100"
                >
                  Request Resubmission
                </button>
                <button
                  type="button"
                  onClick={() => setShowApproveConfirm(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" />
                  Verify & Approve
                </button>
              </>
            )}
            {isAlreadyApproved && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Close Dossier
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Document Full Inspector Modal ────────────────────────────────────── */}
      {inspectingDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-3xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{inspectingDoc.label}</h3>
                <p className="font-mono text-xs text-slate-400">{inspectingDoc.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingDoc(null)}
                className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex max-h-[60vh] items-center justify-center overflow-hidden rounded-2xl border bg-slate-100">
              <img
                src={buildCloudinaryUrl(inspectingDoc.url, { width: 1200 })}
                alt={inspectingDoc.label}
                loading="lazy"
                decoding="async"
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="font-medium text-slate-500">Uploaded to secure cloud vault</span>
              <a
                href={inspectingDoc.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-black"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open in New Tab
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Confirm Approve Modal ────────────────────────────────────────────── */}
      {showApproveConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Confirm Candidate Approval</h3>
              <p className="mt-1 text-xs text-slate-500">
                You are about to verify and activate <strong>{fullName}</strong> in your {cfg.domainTitle}.
              </p>
            </div>
            <div className="space-y-1 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <p>• Official {cfg.workerIdLabel} will be generated</p>
              <p>• Single-use temporary password assigned & ready to copy</p>
              <p>• Candidate will move out of Pending Applications immediately</p>
              <p>• Uploaded documents: {uploads.length} • Checklist: {checklistCompletion}%</p>
            </div>

            {!meetsStandardVerification && (
              <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs">
                <div className="flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Standard Verification Incomplete</p>
                    <p className="mt-0.5 text-amber-800">
                      Standard approval requires at least 1 supporting document ({uploads.length} uploaded) and a 100% Due Diligence Checklist ({checklistCompletion}% complete).
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 border-t border-amber-200 pt-1 font-semibold text-amber-950">
                  <input
                    type="checkbox"
                    checked={testUnverifiedOverride}
                    onChange={(e) => setTestUnverifiedOverride(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Test / Unverified QA Override</span>
                </label>

                {testUnverifiedOverride && (
                  <div>
                    <label htmlFor="qa-override-reason" className="mb-1 block font-semibold text-amber-950">
                      Audited Override Reason *
                    </label>
                    <input
                      id="qa-override-reason"
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="e.g. QA synthetic worker verification test"
                      className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowApproveConfirm(false)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !canSubmitApproval}
                onClick={handleApprove}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting
                  ? 'Provisioning...'
                  : !meetsStandardVerification && testUnverifiedOverride
                    ? 'Confirm QA Override Approval'
                    : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Modal ────────────────────────────────────────────────────── */}
      {showRejectDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Reject Application</h3>
              <p className="mt-1 text-xs text-slate-500">
                Please provide a compliance reason for declining <strong>{fullName}</strong>.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Reason Categories</label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                >
                  <option value="Failed Background & Compliance Verification">Failed Background & Compliance Verification</option>
                  <option value="Invalid or Illegible Driving License / Credentials">Invalid or Illegible Driving License / Credentials</option>
                  <option value="Residential Address Outside Serviceable Radius">Residential Address Outside Serviceable Radius</option>
                  <option value="Vehicle / Equipment Specifications Do Not Match">Vehicle / Equipment Specifications Do Not Match</option>
                  <option value="Insufficient Technical Experience for Role">Insufficient Technical Experience for Role</option>
                  <option value="Current Workforce Fleet Capacity Reached">Current Workforce Fleet Capacity Reached</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Additional Guidance / Internal Notes</label>
                <textarea
                  rows={3}
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="Enter details on why this application was declined..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRejectDialog(false)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleReject}
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Request Resubmission Modal ───────────────────────────────────────── */}
      {showResubmitDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Request Document Resubmission</h3>
              <p className="mt-1 text-xs text-slate-500">
                Applicant will be asked to re-upload flagged files via the Deliver3 portal.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-2 block font-semibold text-slate-700">Select Defective Documents</label>
                <div className="space-y-1.5">
                  {[
                    {
                      id: isDelivery ? 'driving_license' : 'certification',
                      label: isDelivery
                        ? 'Driving License (Blurry / Expired)'
                        : 'Trade Certification (Missing / Expired)',
                    },
                    { id: 'government_id', label: 'Government ID (Aadhaar / National ID)' },
                    { id: 'profile_photo', label: 'Profile Photo / Live Face Verification' },
                    {
                      id: 'vehicle_details',
                      label: isDelivery ? 'Vehicle RC & Registration' : 'Work Proof / Portfolio Images',
                    },
                  ].map((item) => (
                    <label key={item.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <input
                        type="checkbox"
                        checked={resubmissionDefects.includes(item.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setResubmissionDefects([...resubmissionDefects, item.id]);
                          } else {
                            setResubmissionDefects(resubmissionDefects.filter((d) => d !== item.id));
                          }
                        }}
                        className="rounded border-slate-300 text-purple-600"
                      />
                      <span className="font-medium text-slate-800">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Clear Instructions to Candidate</label>
                <textarea
                  rows={3}
                  value={resubmissionInstructions}
                  onChange={(e) => setResubmissionInstructions(e.target.value)}
                  placeholder="e.g. Please upload high-resolution photo showing license expiration date clearly..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResubmitDialog(false)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleRequestResubmission}
                className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:bg-purple-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Sending Request...' : 'Send Resubmission Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
