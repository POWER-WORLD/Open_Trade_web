/**
 * Application Detail/Review Page
 * Complete application information and approval/rejection workflow
 */

'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, FileText, User, MapPin, Truck, Phone, Mail, Heart, Trophy, Files } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import LightboxViewer from '../../../../components/ui/LightboxViewer';
import DeliveryApprovalModal from '../../../../components/ui/DeliveryApprovalModal';
import { ToastProvider } from '../../../../components/ui/ToastProvider';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';

interface ApplicationDetail {
  delivery_id?: string;
  applicationId: string;
  delivery_full_name?: string;
  fullName: string;
  delivery_email?: string;
  email: string;
  delivery_phone_number?: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  address_pin_code?: string;
  pincode: string;
  delivery_vehicle_type?: string;
  vehicleType: string;
  delivery_vehicle_number?: string;
  vehicleNumber: string;
  vehicleModel?: string;
  previousDeliveryExperience: string;
  preferredDeliveryZones: string[];
  languagePreferences: string[];
  availability: string;
  emergencyContact: string;
  uploads: Array<{
    type: string;
    fileName: string;
    url: string;
  }>;
  submittedAt: string;
  draft?: (Partial<Omit<ApplicationDetail, 'draft'>> & Record<string, unknown>);
}

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const router = useRouter();
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [applicationId, setApplicationId] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [approvalResult, setApprovalResult] = useState<{ employeeId: string; temporaryPassword: string } | null>(null);

  // Form states
  const [approvalData, setApprovalData] = useState({
    password: '',
    confirmPassword: '',
    assignedRegions: [] as string[],
    reviewNotes: '',
  });

  const [rejectionData, setRejectionData] = useState({
    reason: '',
    resubmissionRequiredFor: [] as string[],
  });

  const regions = ['North', 'South', 'East', 'West', 'Central', 'Northeast', 'Northwest'];
  const documentTypes = ['profile_photo', 'government_id', 'driving_license'];

  const toArray = (v: any): string[] => {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') return v.split(/[;,\s]+/).map((s) => s.trim()).filter(Boolean);
    return [];
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      (window as any).__PUSH_TOAST?.({ title: 'Copied', description: 'Temporary password copied to clipboard.', kind: 'success' });
    } catch (error) {
      console.error('Failed to copy text:', error);
      (window as any).__PUSH_TOAST?.({ title: 'Copy failed', description: 'Copy the password manually.', kind: 'error' });
    }
  };

  useEffect(() => {
    (async () => {
      const { applicationId: id } = await params;
      setApplicationId(id);
      fetchApplication(id);
    })();
  }, [params]);

  const fetchApplication = async (id: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/delivery/applications/${id}`);
      const data = await response.json();

      if (data.success) {
        setApplication(data.data?.application || data.data);
      }
    } catch (error) {
      console.error('Failed to fetch application:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (override?: { password?: string; assignedRegions?: string[]; reviewNotes?: string }) => {
    const password = override?.password ?? approvalData.password;
    const assignedRegions = override?.assignedRegions ?? approvalData.assignedRegions;
    const reviewNotes = override?.reviewNotes ?? approvalData.reviewNotes;

    if (!password) {
      alert('Please provide a temporary password');
      return;
    }

    if (!override?.password && password !== approvalData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (assignedRegions.length === 0) {
      alert('Please select at least one region');
      return;
    }

    setApproving(true);
    try {
      const response = await fetch(`/api/admin/delivery/applications/${applicationId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          temporaryPassword: password,
          assignedRegions,
          reviewNotes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setApprovalResult({
          employeeId: data.data.employeeId,
          temporaryPassword: data.data.temporaryPassword || password,
        });
        (window as any).__PUSH_TOAST?.({
          title: 'Application Approved',
          description: `Employee ID: ${data.data.employeeId}`,
          kind: 'success',
        });
      } else {
        alert(data.error || 'Failed to approve application');
      }
    } catch (error) {
      console.error('Failed to approve application:', error);
      alert('Failed to approve application');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionData.reason) {
      alert('Please provide a reason for rejection');
      return;
    }

    setRejecting(true);
    try {
      const response = await fetch(`/api/admin/delivery/applications/${applicationId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(rejectionData),
      });

      const data = await response.json();

      if (data.success) {
        (window as any).__PUSH_TOAST?.({
          title: 'Application Rejected',
          description: 'The applicant has been notified.',
          kind: 'error',
        });
        setTimeout(() => {
          router.push('/delivery/pending-applications');
        }, 1500);
      } else {
        alert(data.error || 'Failed to reject application');
      }
    } catch (error) {
      console.error('Failed to reject application:', error);
      alert('Failed to reject application');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
        <p className="text-zinc-500">Application not found</p>
        <Link href="/delivery/pending-applications" className="mt-4 inline-block text-zinc-900 underline font-medium">
          Back to Applications
        </Link>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="space-y-6">
        {approvalResult ? (
          <div className="rounded-xl border border-zinc-900 bg-zinc-900 p-5 text-white shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-zinc-400">Application Approved</p>
                <h2 className="text-lg sm:text-xl font-bold mt-0.5">Delivery Agent Created Successfully</h2>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                  <span className="rounded bg-zinc-800 px-2.5 py-1">Employee ID: <strong className="font-mono text-white">{approvalResult.employeeId}</strong></span>
                  <span className="rounded bg-zinc-800 px-2.5 py-1">Temporary Password: <strong className="font-mono text-white">{approvalResult.temporaryPassword}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(approvalResult.temporaryPassword)}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-zinc-700 cursor-pointer"
                >
                  Copy password
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/delivery/pending-applications')}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  Back to applications
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            href="/delivery/pending-applications"
            className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-700 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Application Review</h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5 font-mono">ID: {application.delivery_id || application.applicationId}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-zinc-900" />
                Personal Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Full Name</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.delivery_full_name || application.fullName || application.draft?.delivery_full_name || application.draft?.fullName}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Phone</p>
                  <p className="text-zinc-900 font-medium mt-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-zinc-400" />
                    {application.delivery_phone_number || application.phone || application.draft?.delivery_phone_number || application.draft?.phone}
                  </p>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Email</p>
                  <p className="text-zinc-900 font-medium mt-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-zinc-400" />
                    {application.delivery_email || application.email || application.draft?.delivery_email || application.draft?.email}
                  </p>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Address</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.address || application.draft?.address}</p>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-zinc-900" />
                Address Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">City</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.city || application.draft?.city}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">State</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.state || application.draft?.state}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Country</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.country || application.draft?.country}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Pincode</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.address_pin_code || application.pincode || (application.draft as any)?.address_pin_code || application.draft?.pincode}</p>
                </div>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <Truck className="w-4 h-4 text-zinc-900" />
                Vehicle Details
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Vehicle Type</p>
                  <p className="text-zinc-900 font-medium mt-1 capitalize">{application.delivery_vehicle_type || application.vehicleType || application.draft?.delivery_vehicle_type || application.draft?.vehicleType}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Vehicle Number</p>
                  <p className="text-zinc-900 font-medium mt-1">{application.delivery_vehicle_number || application.vehicleNumber || application.draft?.delivery_vehicle_number || application.draft?.vehicleNumber}</p>
                </div>
                {(application.vehicleModel || application.draft?.vehicleModel) && (
                  <div className="col-span-2">
                    <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Vehicle Model</p>
                    <p className="text-zinc-900 font-medium mt-1">{application.vehicleModel || application.draft?.vehicleModel}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Experience */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-zinc-900" />
                Delivery Experience & Preferences
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Previous Delivery Experience</p>
                  <p className="text-zinc-900 font-medium mt-1">{String(application.previousDeliveryExperience || application.draft?.previousDeliveryExperience || application.draft?.experience || 'None')}</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Preferred Delivery Zones</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones).length > 0 ? (
                      toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones || application.draft?.assignedRegions).map((zone) => (
                        <span key={zone} className="px-2.5 py-0.5 bg-zinc-100 text-zinc-800 rounded border border-zinc-200 text-xs font-medium">
                          {zone}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400 text-xs italic">Not provided</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Language Preferences</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {toArray(application.languagePreferences || application.draft?.languagePreferences).length > 0 ? (
                      toArray(application.languagePreferences || application.draft?.languagePreferences).map((lang) => (
                        <span key={lang} className="px-2.5 py-0.5 bg-zinc-100 text-zinc-800 rounded border border-zinc-200 text-xs font-medium">
                          {lang}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400 text-xs italic">Not provided</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Availability</p>
                  <p className="text-zinc-900 font-medium mt-1 capitalize">{application.availability || application.draft?.availability}</p>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <Heart className="w-4 h-4 text-zinc-900" />
                Emergency Contact
              </h2>
              <p className="text-zinc-900 font-medium">{application.emergencyContact || application.draft?.emergencyContact || 'None'}</p>
            </div>

            {/* Documents */}
            <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                <Files className="w-4 h-4 text-zinc-900" />
                Uploaded Documents
              </h2>
              <div className="space-y-2.5">
                {!application?.uploads || application.uploads.length === 0 ? (
                  <p className="text-zinc-400 text-sm">No documents uploaded</p>
                ) : (
                  application.uploads.map((upload, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-zinc-700" />
                        <span className="text-zinc-900 font-medium text-xs sm:text-sm">{upload.fileName}</span>
                        <span className="text-xs text-zinc-500 capitalize">({upload.type})</span>
                      </div>
                      <button onClick={() => { setLightboxIndex(idx); setLightboxOpen(true); }} className="text-zinc-900 hover:underline text-xs font-semibold" aria-label={`Open ${upload.fileName}`}>
                        View
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Actions */}
          <div className="space-y-4">
            {/* Approval Form */}
            {!showRejectionForm && (
              <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4">
                <h3 className="font-bold text-zinc-900 text-sm sm:text-base flex items-center gap-2">
                  <span className="w-2 h-2 bg-zinc-900 rounded-full"></span>
                  Approve Application
                </h3>

                {!showApprovalForm ? (
                  <div className="flex flex-col gap-2">
                    <button onClick={() => setApprovalOpen(true)} className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer">Open Approval Modal</button>
                    <button onClick={() => setShowApprovalForm(true)} className="w-full px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs sm:text-sm font-medium transition-colors shadow-sm cursor-pointer">Inline Form</button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                        Assigned Regions
                      </label>
                      <div className="space-y-1.5">
                        {regions.map(region => (
                          <label key={region} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={approvalData.assignedRegions.includes(region)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setApprovalData({
                                    ...approvalData,
                                    assignedRegions: [...approvalData.assignedRegions, region],
                                  });
                                } else {
                                  setApprovalData({
                                    ...approvalData,
                                    assignedRegions: approvalData.assignedRegions.filter(r => r !== region),
                                  });
                                }
                              }}
                              className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                            />
                            <span className="text-zinc-700 text-xs sm:text-sm">{region}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Temporary Password
                      </label>
                      <input
                        type="password"
                        value={approvalData.password}
                        onChange={(e) => setApprovalData({ ...approvalData, password: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                        placeholder="Set agent password"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        value={approvalData.confirmPassword}
                        onChange={(e) => setApprovalData({ ...approvalData, confirmPassword: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                        placeholder="Confirm password"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Review Notes (Optional)
                      </label>
                      <textarea
                        value={approvalData.reviewNotes}
                        onChange={(e) => setApprovalData({ ...approvalData, reviewNotes: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                        rows={2}
                        placeholder="Add any notes..."
                      ></textarea>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => void handleApprove()}
                        disabled={approving}
                        className="flex-1 px-3 py-2 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                      >
                        {approving ? 'Approving...' : 'Confirm Approval'}
                      </button>
                      <button
                        onClick={() => {
                          setShowApprovalForm(false);
                          setApprovalData({ password: '', confirmPassword: '', assignedRegions: [], reviewNotes: '' });
                        }}
                        className="flex-1 px-3 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Rejection Form */}
            {!showApprovalForm && (
              <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4">
                <h3 className="font-bold text-zinc-900 text-sm sm:text-base flex items-center gap-2">
                  <span className="w-2 h-2 bg-zinc-400 rounded-full"></span>
                  Reject Application
                </h3>

                {!showRejectionForm ? (
                  <button
                    onClick={() => setShowRejectionForm(true)}
                    className="w-full px-4 py-2 bg-white border border-zinc-300 hover:bg-zinc-100 text-zinc-800 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-sm"
                  >
                    Reject Application
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Rejection Reason *
                      </label>
                      <textarea
                        value={rejectionData.reason}
                        onChange={(e) => setRejectionData({ ...rejectionData, reason: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                        rows={3}
                        placeholder="Explain why application is being rejected..."
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Request Resubmission For
                      </label>
                      <div className="space-y-1.5">
                        {documentTypes.map(doc => (
                          <label key={doc} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rejectionData.resubmissionRequiredFor.includes(doc)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setRejectionData({
                                    ...rejectionData,
                                    resubmissionRequiredFor: [...rejectionData.resubmissionRequiredFor, doc],
                                  });
                                } else {
                                  setRejectionData({
                                    ...rejectionData,
                                    resubmissionRequiredFor: rejectionData.resubmissionRequiredFor.filter(d => d !== doc),
                                  });
                                }
                              }}
                              className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                            />
                            <span className="text-zinc-700 text-xs sm:text-sm capitalize">{doc.replace('_', ' ')}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={handleReject}
                        disabled={rejecting}
                        className="flex-1 px-3 py-2 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                      >
                        {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                      </button>
                      <button
                        onClick={() => {
                          setShowRejectionForm(false);
                          setRejectionData({ reason: '', resubmissionRequiredFor: [] });
                        }}
                        className="flex-1 px-3 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Info Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-sm">
              <p className="text-xs text-zinc-500">
                <strong className="text-zinc-900">Application Date:</strong> {new Date(application.submittedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        <LightboxViewer
          images={(application?.uploads || []).map(u => u.url)}
          initialIndex={lightboxIndex}
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />

        <DeliveryApprovalModal
          open={approvalOpen}
          onClose={() => setApprovalOpen(false)}
          defaultRegions={toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones || application.draft?.assignedRegions)}
          onApprove={async ({ password, assignedRegions: r, reviewNotes: rn }) => {
            await handleApprove({
              password,
              assignedRegions: r,
              reviewNotes: rn ?? approvalData.reviewNotes,
            });
          }}
        />

        <ConfirmDialog
          open={confirmOpen}
          title="Request Changes"
          description="Send a request for changes to the applicant."
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            (window as any).__PUSH_TOAST?.({ title: 'Change request sent', kind: 'info' });
          }}
        />
      </div>
    </ToastProvider>
  );
}
