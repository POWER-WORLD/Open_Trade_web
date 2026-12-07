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
  Calendar,
  ExternalLink,
  RotateCcw,
  ZoomIn,
  Award,
  DollarSign,
  Send,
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
  DeliveryApplication,
  ServiceApplication,
  ApplicationUploadItem,
  approveDeliveryApplication,
  rejectDeliveryApplication,
  requestResubmissionDeliveryApplication,
  approveServiceApplication,
  rejectServiceApplication,
  requestResubmissionServiceApplication,
} from '@/services/workforceService';
import { resolveAuthoritativeTrustScore } from '@/components/workforce/WorkforceOnboardingUtils';

// ─── Interfaces & Types ───────────────────────────────────────────────────────

export type VerificationRole = 'delivery-agent' | 'service-executor';

export interface ApplicationVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: VerificationRole;
  application: DeliveryApplication | ServiceApplication | null;
  token: string;
  onDecisionComplete: () => void;
}

type TabType = 'overview' | 'documents' | 'checklist' | 'terms';

// ─── Status Visual Helpers ───────────────────────────────────────────────────

const STATUS_BADGES: Record<string, { label: string; bg: string; text: string; border: string }> = {
  pending: { label: 'Pending Review', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  under_review: { label: 'Under Review', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  resubmission_required: { label: 'Resubmission Requested', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  approved: { label: 'Approved & Active', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  rejected: { label: 'Rejected', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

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

  const isDelivery = role === 'delivery-agent';
  const deliveryApp = isDelivery ? (application as DeliveryApplication) : null;
  const serviceApp = !isDelivery ? (application as ServiceApplication) : null;

  // Resolved applicant info
  const fullName = application.fullName || (application as any).delivery_full_name || (application as any).provider_name || 'Applicant';
  const email = application.email || (application as any).delivery_email || (application as any).provider_email || '—';
  const phone = application.phone || (application as any).delivery_phone_number || (application as any).provider_phone_number || '—';
  const rawStatus = (application.status || (application as any).delivery_status || (application as any).provider_status || 'pending').toLowerCase();
  const statusInfo = STATUS_BADGES[rawStatus] || STATUS_BADGES.pending;

  // Draft extraction
  const draft = (application.draft as Record<string, any>) || {};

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
  const [checklist, setChecklist] = useState({
    identityVerified: Boolean(application.verificationChecklist?.idVerified),
    licenseOrTradeVerified: Boolean(application.verificationChecklist?.licenseVerified || application.verificationChecklist?.tradeVerified),
    vehicleVerified: Boolean(application.verificationChecklist?.vehicleVerified),
    addressVerified: Boolean(application.verificationChecklist?.addressVerified),
    backgroundVerified: Boolean(application.verificationChecklist?.backgroundVerified),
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
    isDelivery ? '₹45 per completed delivery' : '85% payout to executor (15% platform fee)'
  );

  const generateRandomTemporaryPassword = useCallback(() => {
    const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return `OPENTRADE@${rand}${Math.floor(1000 + Math.random() * 9000)}`;
  }, []);

  const [tempPassword, setTempPassword] = useState<string>(() => {
    const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return `OPENTRADE@${rand}${Math.floor(1000 + Math.random() * 9000)}`;
  });
  const [showTempPassword, setShowTempPassword] = useState<boolean>(false);

  const handleGenerateRandomPassword = useCallback(() => {
    const newPwd = generateRandomTemporaryPassword();
    setTempPassword(newPwd);
    toast.success('Generated new random temporary password');
  }, [generateRandomTemporaryPassword]);

  const [sellerNotes, setSellerNotes] = useState<string>('');

  // Rejection & Resubmission form states
  const [rejectionReason, setRejectionReason] = useState<string>('Failed Background & Compliance Verification');
  const [rejectionNotes, setRejectionNotes] = useState<string>('');
  const [resubmissionDefects, setResubmissionDefects] = useState<string[]>(['driving_license']);
  const [resubmissionInstructions, setResubmissionInstructions] = useState<string>('');
  const [testUnverifiedOverride, setTestUnverifiedOverride] = useState<boolean>(false);
  const [overrideReason, setOverrideReason] = useState<string>('');

  // Authoritative Trust Score (matches queue card)
  const calculatedTrustScore = useMemo(
    () => resolveAuthoritativeTrustScore(application, role),
    [application, role]
  );

  // Checklist completion percentage
  const checklistCompletion = useMemo(() => {
    const keys = Object.keys(checklist) as (keyof typeof checklist)[];
    const total = keys.length;
    const completed = keys.filter((k) => checklist[k]).length;
    return Math.round((completed / total) * 100);
  }, [checklist]);

  // Uploaded docs list from application or draft (never invent mock verification files)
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
  const canSubmitApproval = meetsStandardVerification || (testUnverifiedOverride && overrideReason.trim().length >= 5);

  // ─── Actions Handlers ───────────────────────────────────────────────────────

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
        review_notes: sellerNotes || (testUnverifiedOverride
          ? `QA Override: ${overrideReason.trim()}`
          : 'Approved by shop owner after verified document audit.'),
        assigned_regions: assignedRegions.split(',').map((r) => r.trim()).filter(Boolean),
        categories: categoriesInput.split(',').map((c) => c.trim()).filter(Boolean),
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

      const result = isDelivery
        ? await approveDeliveryApplication(application.applicationId, payload, token)
        : await approveServiceApplication(application.applicationId, payload, token);

      const approvedData = result?.data as
        | { employee_id?: string; deliver_agent_id?: string; executor_id?: string; employeeId?: string }
        | undefined;
      const workerId =
        approvedData?.employee_id ||
        approvedData?.deliver_agent_id ||
        approvedData?.executor_id ||
        approvedData?.employeeId;
      toast.success(
        workerId
          ? `${isDelivery ? 'Delivery Agent' : 'Service Executor'} approved (${workerId})!`
          : `${isDelivery ? 'Delivery Agent' : 'Service Executor'} approved & activated successfully!`
      );
      setShowApproveConfirm(false);
      onDecisionComplete();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve application');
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
      const payload = {
        reason: rejectionReason,
        reviewNotes: rejectionNotes || rejectionReason,
      };

      if (isDelivery) {
        await rejectDeliveryApplication(application.applicationId, payload, token);
      } else {
        await rejectServiceApplication(application.applicationId, payload, token);
      }

      toast.success('Application rejected.');
      setShowRejectDialog(false);
      onDecisionComplete();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject application');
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
      const payload = {
        reason: resubmissionInstructions || 'Please re-upload clearer, legible copies of the selected documents.',
        resubmissionRequiredFor: resubmissionDefects,
        reviewNotes: resubmissionInstructions,
      };

      if (isDelivery) {
        await requestResubmissionDeliveryApplication(application.applicationId, payload, token);
      } else {
        await requestResubmissionServiceApplication(application.applicationId, payload, token);
      }

      toast.success('Resubmission request sent to applicant.');
      setShowResubmitDialog(false);
      onDecisionComplete();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to request resubmission');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Upload parsing completed above; render dialog below

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col transform transition-all">
        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className={`p-6 text-white relative ${isDelivery ? 'bg-gradient-to-r from-orange-600 via-amber-600 to-amber-700' : 'bg-gradient-to-r from-teal-700 via-emerald-600 to-teal-800'}`}>
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all backdrop-blur-sm"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-12">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-inner flex-shrink-0 text-white">
                {isDelivery ? <Truck className="w-8 h-8" /> : <Wrench className="w-8 h-8" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{fullName}</h2>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-white/20 text-white border border-white/30 backdrop-blur-sm`}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {statusInfo.label}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs opacity-90 mt-1 font-mono">
                  <span>ID: {application.applicationId}</span>
                  <span>•</span>
                  <span>Applied: {application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : 'Recent'}</span>
                </div>
              </div>
            </div>

            {/* Trust Meter Widget */}
            <div className="bg-white/15 backdrop-blur-md border border-white/25 px-4 py-2.5 rounded-2xl flex items-center gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider block opacity-80">Automated Trust Score</span>
                <span className="text-xl font-extrabold">{calculatedTrustScore}%</span>
              </div>
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs text-white border border-white/40">
                {calculatedTrustScore >= 80 ? 'HIGH' : calculatedTrustScore >= 50 ? 'MED' : 'LOW'}
              </div>
            </div>
          </div>

          {/* ── Navigation Tabs ──────────────────────────────────────────────── */}
          <div className="flex items-center gap-1 sm:gap-2 mt-6 border-b border-white/20 pb-0 overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-t-xl transition-all border-b-2 ${
                activeTab === 'overview'
                  ? 'bg-white text-slate-900 border-white shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10 border-transparent'
              }`}
            >
              <User className="w-4 h-4" />
              Candidate Dossier
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-t-xl transition-all border-b-2 ${
                activeTab === 'documents'
                  ? 'bg-white text-slate-900 border-white shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10 border-transparent'
              }`}
            >
              <FileText className="w-4 h-4" />
              Document Vault ({uploads.length})
            </button>
            <button
              onClick={() => setActiveTab('checklist')}
              className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-t-xl transition-all border-b-2 ${
                activeTab === 'checklist'
                  ? 'bg-white text-slate-900 border-white shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10 border-transparent'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Due Diligence Checklist ({checklistCompletion}%)
            </button>
            <button
              onClick={() => setActiveTab('terms')}
              className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-t-xl transition-all border-b-2 ${
                activeTab === 'terms'
                  ? 'bg-white text-slate-900 border-white shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10 border-transparent'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Onboarding Terms
            </button>
          </div>
        </div>

        {/* ── Content Area ────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: OVERVIEW & CANDIDATE DOSSIER */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Contact & Residential Dossier */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-700" /> Personal Identity & Contact
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Legal Name</span>
                      <span className="font-semibold text-slate-900">{fullName}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Contact Number</span>
                      <a href={`tel:${phone}`} className="font-semibold text-orange-600 hover:underline flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {phone}
                      </a>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Email Address</span>
                      <a href={`mailto:${email}`} className="font-semibold text-orange-600 hover:underline flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {email}
                      </a>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-500">Emergency Contact</span>
                      <span className="font-medium text-slate-900">{application.emergencyContact || draft.emergencyContact || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-700" /> Registered Location & Coverage
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Residential Address</span>
                      <span className="font-medium text-slate-900 text-right max-w-[200px] truncate">
                        {application.address || draft.address || '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">City / District</span>
                      <span className="font-semibold text-slate-900">{application.city || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">State / Region</span>
                      <span className="font-medium text-slate-900">{application.state || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-500">Pincode</span>
                      <span className="font-mono font-semibold text-slate-900">{application.address_pin_code || application.pincode || draft.pincode || '—'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specifics for Delivery Agent */}
              {isDelivery && (
                <div className="bg-gradient-to-br from-amber-50/50 to-orange-50/50 border border-amber-200/80 rounded-2xl p-5 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-orange-600" /> Logistics & Vehicle Specifications
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-amber-200/60">
                      <span className="text-slate-400 block text-[11px]">Vehicle Type</span>
                      <span className="font-bold text-slate-900 capitalize text-sm">
                        {deliveryApp?.delivery_vehicle_type || draft.delivery_vehicle_type || deliveryApp?.vehicleType || 'Two Wheeler'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-amber-200/60">
                      <span className="text-slate-400 block text-[11px]">Registration Plate</span>
                      <span className="font-bold text-slate-900 font-mono text-sm">
                        {deliveryApp?.delivery_vehicle_number || draft.delivery_vehicle_number || deliveryApp?.vehicleNumber || '—'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-amber-200/60">
                      <span className="text-slate-400 block text-[11px]">Work Availability</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {application.availability || draft.availability || 'Full-time'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-amber-200/60">
                      <span className="text-slate-400 block text-[11px]">Languages</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {draft.languagePreferences || 'Hindi, English'}
                      </span>
                    </div>
                  </div>

                  {(draft.previousDeliveryExperience || draft.preferredDeliveryZones) && (
                    <div className="bg-white p-4 rounded-xl border border-amber-200/60 space-y-2 text-xs">
                      {draft.previousDeliveryExperience && (
                        <div>
                          <span className="font-semibold text-slate-700">Prior Logistics Experience: </span>
                          <span className="text-slate-600">{draft.previousDeliveryExperience}</span>
                        </div>
                      )}
                      {draft.preferredDeliveryZones && (
                        <div>
                          <span className="font-semibold text-slate-700">Target Delivery Zones: </span>
                          <span className="text-slate-600">{draft.preferredDeliveryZones}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Specifics for Service Executor */}
              {!isDelivery && (
                <div className="bg-gradient-to-br from-teal-50/50 to-emerald-50/50 border border-teal-200/80 rounded-2xl p-5 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-teal-600" /> Trade Specialization & Experience
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-teal-200/60">
                      <span className="text-slate-400 block text-[11px]">Years of Experience</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {serviceApp?.experienceYears || draft.yearsOfExperience || draft.experienceYears || '2+ years'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-teal-200/60">
                      <span className="text-slate-400 block text-[11px]">Availability Mode</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {application.availability || draft.availability || 'Flexible / On-demand'}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-teal-200/60">
                      <span className="text-slate-400 block text-[11px]">Operating Radius</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {draft.preferredWorkingZones || 'Local City Wide'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-teal-200/60 space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700 block mb-1">Core Skills & Subcategories:</span>
                      <p className="text-slate-800 font-medium">{draft.skills || 'General Installation and Maintenance'}</p>
                    </div>
                    {draft.certifications && (
                      <div className="pt-2 border-t border-slate-100">
                        <span className="font-semibold text-slate-700 block mb-1">Trade Certifications:</span>
                        <p className="text-slate-600">{draft.certifications}</p>
                      </div>
                    )}
                    {draft.portfolioNote && (
                      <div className="pt-2 border-t border-slate-100">
                        <span className="font-semibold text-slate-700 block mb-1">Portfolio & Past Work:</span>
                        <p className="text-slate-600 italic">{draft.portfolioNote}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DOCUMENT AUDIT VAULT */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Uploaded Credentials & Identity Documents</h3>
                  <p className="text-xs text-slate-500">Inspect documents for visual clarity, seal authenticity, and matching identity.</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 rounded-lg text-slate-700">
                  {uploads.length} File{uploads.length !== 1 ? 's' : ''} Stored
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {uploads.map((doc, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-2xl p-4 bg-slate-50 hover:bg-white hover:border-orange-300 transition-all shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900 capitalize block">{doc.label}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{doc.fileName}</span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                          Uploaded
                        </span>
                      </div>

                      {/* Preview Thumbnail */}
                      <div
                        onClick={() => setInspectingDoc(doc)}
                        className="relative h-32 rounded-xl bg-slate-200 overflow-hidden cursor-pointer group mb-3"
                      >
                        <img
                          src={buildCloudinaryUrl(doc.url, { width: 480 })}
                          alt={doc.label}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-semibold text-xs">
                          <Eye className="w-4 h-4" /> Click to Inspect
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                      <span className="text-[11px] text-slate-400">{(doc.size / 1024).toFixed(0)} KB</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-orange-600 font-medium text-[11px]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Full Size
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: DUE DILIGENCE CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-5">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Verification Readiness Checklist</h3>
                    <p className="text-xs text-slate-500">Check off each verification step before approving the applicant.</p>
                  </div>
                  <span className="text-sm font-extrabold text-orange-600 font-mono">{checklistCompletion}% Complete</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-orange-500 to-emerald-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${checklistCompletion}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={checklist.identityVerified}
                    onChange={(e) => setChecklist({ ...checklist, identityVerified: e.target.checked })}
                    className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">1. Government Identity Verification</span>
                    <span className="text-xs text-slate-500">
                      Matched legal name ({fullName}) and DOB against Aadhaar, Passport, or National Identity Card.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={checklist.licenseOrTradeVerified}
                    onChange={(e) => setChecklist({ ...checklist, licenseOrTradeVerified: e.target.checked })}
                    className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">
                      2. {isDelivery ? 'Commercial / Personal Driving License Valid' : 'Trade Qualification & Skills Verified'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {isDelivery
                        ? 'Confirmed driving license is active, non-expired, and matches transport vehicle class.'
                        : 'Confirmed technical competency, trade license, or hands-on repair proficiency.'}
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={checklist.vehicleVerified}
                    onChange={(e) => setChecklist({ ...checklist, vehicleVerified: e.target.checked })}
                    className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">
                      3. {isDelivery ? 'Vehicle Registration & Roadworthiness' : 'Equipment & Tooling Readiness'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {isDelivery
                        ? `Confirmed vehicle registration number (${deliveryApp?.delivery_vehicle_number || draft.delivery_vehicle_number || 'on file'}) is roadworthy.`
                        : 'Confirmed technician possesses required diagnostic tools and safety equipment.'}
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={checklist.addressVerified}
                    onChange={(e) => setChecklist({ ...checklist, addressVerified: e.target.checked })}
                    className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">4. Operational Radius & Pincode Feasibility</span>
                    <span className="text-xs text-slate-500">
                      Confirmed candidate resides within reachable delivery/service distance ({application.city}, {application.address_pin_code || 'local'}).
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={checklist.backgroundVerified}
                    onChange={(e) => setChecklist({ ...checklist, backgroundVerified: e.target.checked })}
                    className="mt-1 w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
                  />
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">5. Background Pre-screening & Telephonic Audit</span>
                    <span className="text-xs text-slate-500">
                      No adverse police records noted, candidate acknowledged code of conduct and customer privacy rules.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* TAB 4: ONBOARDING TERMS & CONTRACT */}
          {activeTab === 'terms' && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Define Operational Onboarding Terms</h3>
                <p className="text-slate-500">These parameters will be provisioned directly into the workforce profile upon approval.</p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">
                      {isDelivery ? 'Assigned Delivery Zones / Pin Codes' : 'Assigned Service Coverage Zones'}
                    </label>
                    <input
                      type="text"
                      value={assignedRegions}
                      onChange={(e) => setAssignedRegions(e.target.value)}
                      placeholder="e.g. Koramangala, Indiranagar, 560001"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-white text-slate-900"
                    />
                  </div>

                  {!isDelivery && (
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Assigned Service Categories</label>
                      <input
                        type="text"
                        value={categoriesInput}
                        onChange={(e) => setCategoriesInput(e.target.value)}
                        placeholder="e.g. AC Repair, Electrical, Plumbing"
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-white text-slate-900"
                      />
                    </div>
                  )}

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Compensation / Payout Agreement</label>
                    <input
                      type="text"
                      value={compensationRate}
                      onChange={(e) => setCompensationRate(e.target.value)}
                      placeholder="e.g. ₹50 / delivery or 85% commission"
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-white text-slate-900"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-semibold text-slate-700 text-sm">Initial Temporary Portal Password</label>
                      <button
                        type="button"
                        onClick={handleGenerateRandomPassword}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate Random Password</span>
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showTempPassword ? 'text' : 'password'}
                          value={tempPassword}
                          onChange={(e) => setTempPassword(e.target.value)}
                          placeholder="Custom password or click Generate Random"
                          className="w-full pl-3 pr-10 py-2.5 border border-slate-300 rounded-xl font-mono text-slate-900 bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowTempPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                          title={showTempPassword ? 'Hide password' : 'Show password'}
                        >
                          {showTempPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!tempPassword) return;
                          navigator.clipboard.writeText(tempPassword);
                          toast.success('Temporary password copied');
                        }}
                        className="p-2.5 border border-slate-300 rounded-xl hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
                        title="Copy password"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateRandomPassword}
                        className="px-3.5 py-2.5 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 transition-colors shadow-xs"
                        title="Generate a secure random password"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Random</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      The applicant will see this temporary password when tracking application status. They can log in once and will be required to update it.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Internal Seller Review Notes (Audit Trail)</label>
                  <textarea
                    rows={2}
                    value={sellerNotes}
                    onChange={(e) => setSellerNotes(e.target.value)}
                    placeholder="Enter confidential notes regarding document validity, candidate interview, or trial periods..."
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none bg-white text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer Actions ──────────────────────────────────────────────────── */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Info className="w-4 h-4 text-slate-400" />
            <span>Decisions immediately notify the candidate on the Deliver3 portal.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              onClick={() => setShowRejectDialog(true)}
              className="px-4 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-colors"
            >
              Reject Candidate
            </button>
            <button
              onClick={() => setShowResubmitDialog(true)}
              className="px-4 py-2 border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-xl transition-colors"
            >
              Request Resubmission
            </button>
            <button
              onClick={() => setShowApproveConfirm(true)}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Verify & Approve
            </button>
          </div>
        </div>
      </div>

      {/* ── Document Full Inspector Modal ────────────────────────────────────── */}
      {inspectingDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{inspectingDoc.label}</h3>
                <p className="text-xs text-slate-400 font-mono">{inspectingDoc.fileName}</p>
              </div>
              <button
                onClick={() => setInspectingDoc(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-hidden rounded-2xl bg-slate-100 flex items-center justify-center border">
              <img
                src={buildCloudinaryUrl(inspectingDoc.url, { width: 1200 })}
                alt={inspectingDoc.label}
                loading="lazy"
                decoding="async"
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-xs pt-2">
              <span className="text-slate-500 font-medium">Uploaded to secure cloud vault</span>
              <a
                href={inspectingDoc.url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-slate-900 text-white rounded-xl font-semibold hover:bg-black inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open in New Tab
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Confirm Approve Modal ────────────────────────────────────────────── */}
      {showApproveConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Confirm Candidate Approval</h3>
              <p className="text-xs text-slate-500 mt-1">
                You are about to officially onboard <strong>{fullName}</strong> to your {isDelivery ? 'Delivery Fleet' : 'Service Workforce'}.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 space-y-1">
              <p>• Official Employee ID will be generated</p>
              <p>• Temporary password ({tempPassword}) assigned</p>
              <p>• Linked to your shop ({application.shopName || 'Active Store'})</p>
              <p>• Uploaded documents: {uploads.length} • Checklist: {checklistCompletion}%</p>
            </div>

            {!meetsStandardVerification && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs space-y-3">
                <div className="flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-bold">Standard Verification Incomplete</p>
                    <p className="mt-0.5 text-amber-800">
                      Standard approval requires at least 1 supporting document ({uploads.length} uploaded) and a 100% Due Diligence Checklist ({checklistCompletion}% complete).
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2 font-semibold text-amber-950 cursor-pointer pt-1 border-t border-amber-200">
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
                    <label htmlFor="qa-override-reason" className="block font-semibold text-amber-950 mb-1">
                      Audited Override Reason *
                    </label>
                    <input
                      id="qa-override-reason"
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="e.g. QA synthetic worker verification test"
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowApproveConfirm(false)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || !canSubmitApproval}
                onClick={handleApprove}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? 'Onboarding...'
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
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Reject Application</h3>
              <p className="text-xs text-slate-500 mt-1">
                Please provide a compliance reason for declining <strong>{fullName}</strong>.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Reason Categories</label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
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
                <label className="font-semibold text-slate-700 block mb-1">Additional Guidance / Internal Notes</label>
                <textarea
                  rows={3}
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="Enter details on why this application was declined..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRejectDialog(false)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleReject}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
              >
                {isSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Request Resubmission Modal ───────────────────────────────────────── */}
      {showResubmitDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Request Document Resubmission</h3>
              <p className="text-xs text-slate-500 mt-1">
                Applicant will be asked to re-upload flagged files via the Deliver3 portal.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-2">Select Defective Documents</label>
                <div className="space-y-1.5">
                  {[
                    { id: 'driving_license', label: isDelivery ? 'Driving License (Blurry / Expired)' : 'Trade Certification (Missing / Expired)' },
                    { id: 'government_id', label: 'Government ID (Aadhaar / National ID)' },
                    { id: 'profile_photo', label: 'Profile Photo / Live Face Verification' },
                    { id: 'vehicle_details', label: isDelivery ? 'Vehicle RC & Registration' : 'Work Proof / Portfolio Images' },
                  ].map((item) => (
                    <label key={item.id} className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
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
                        className="rounded text-purple-600 border-slate-300"
                      />
                      <span className="font-medium text-slate-800">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Clear Instructions to Candidate</label>
                <textarea
                  rows={3}
                  value={resubmissionInstructions}
                  onChange={(e) => setResubmissionInstructions(e.target.value)}
                  placeholder="e.g. Please upload high-resolution photo showing license expiration date clearly..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResubmitDialog(false)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleRequestResubmission}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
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
