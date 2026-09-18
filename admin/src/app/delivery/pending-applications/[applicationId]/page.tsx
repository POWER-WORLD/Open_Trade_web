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
        // backend returns { data: { application: { ... } } }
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
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          assignedRegions,
          reviewNotes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setApprovalResult({
          employeeId: data.data.employeeId,
          temporaryPassword: data.data.temporaryPassword,
        });
        (window as any).__PUSH_TOAST?.({
          title: 'Approved',
          description: `Employee ID: ${data.data.employeeId} | Temp password: ${data.data.temporaryPassword}`,
          kind: 'success',
        });
        setShowApprovalForm(false);
        setApprovalOpen(false);
      } else {
        (window as any).__PUSH_TOAST?.({ title: 'Approval failed', description: data.message || 'Unknown', kind: 'error' });
      }
    } catch (error) {
      console.error('Approval error:', error);
      (window as any).__PUSH_TOAST?.({ title: 'Approval error', description: 'Network or server error', kind: 'error' });
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionData.reason) {
      alert('Please provide a rejection reason');
      return;
    }

    setRejecting(true);
    try {
      const response = await fetch(`/api/admin/delivery/applications/${applicationId}/reject`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rejectionData),
      });

      const data = await response.json();

      if (data.success) {
        alert('Application rejected');
        router.push('/delivery/pending-applications');
      } else {
        alert('Failed to reject application');
      }
    } catch (error) {
      console.error('Rejection error:', error);
      alert('Error rejecting application');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Application not found</p>
        <Link href="/delivery/pending-applications" className="text-indigo-400 hover:text-indigo-300 mt-4 inline-block">
          Back to Applications
        </Link>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="space-y-6">
        {approvalResult ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-semibold">Delivery agent approved</p>
                <p className="mt-1 text-emerald-100/90">Employee ID: {approvalResult.employeeId}</p>
                <p className="mt-1 text-emerald-100/90">Temporary password: {approvalResult.temporaryPassword}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(approvalResult.temporaryPassword)}
                  className="rounded-lg border border-emerald-400/40 px-3 py-2 font-medium text-emerald-50 hover:bg-emerald-400/10"
                >
                  Copy password
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/delivery/pending-applications')}
                  className="rounded-lg bg-emerald-500 px-3 py-2 font-medium text-white hover:bg-emerald-400"
                >
                  Back to applications
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            href="/delivery/pending-applications"
            className="p-2 hover:bg-slate-800/50 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Application Review</h1>
            <p className="text-slate-400 mt-1">ID: {application.delivery_id || application.applicationId}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-400" />
                Personal Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm">Full Name</p>
                  <p className="text-slate-100 font-medium mt-1">{application.delivery_full_name || application.fullName || application.draft?.delivery_full_name || application.draft?.fullName}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Phone</p>
                  <p className="text-slate-100 font-medium mt-1 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-500" />
                    {application.delivery_phone_number || application.phone || application.draft?.delivery_phone_number || application.draft?.phone}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-400 text-sm">Email</p>
                  <p className="text-slate-100 font-medium mt-1 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-500" />
                    {application.delivery_email || application.email || application.draft?.delivery_email || application.draft?.email}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-400 text-sm">Address</p>
                  <p className="text-slate-100 font-medium mt-1">{application.address || application.draft?.address}</p>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-400" />
                Address Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm">City</p>
                  <p className="text-slate-100 font-medium mt-1">{application.city || application.draft?.city}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">State</p>
                  <p className="text-slate-100 font-medium mt-1">{application.state || application.draft?.state}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Country</p>
                  <p className="text-slate-100 font-medium mt-1">{application.country || application.draft?.country}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Pincode</p>
                  <p className="text-slate-100 font-medium mt-1">{application.address_pin_code || application.pincode || (application.draft as any)?.address_pin_code || application.draft?.pincode}</p>
                </div>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <Truck className="w-5 h-5 text-indigo-400" />
                Vehicle Details
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm">Vehicle Type</p>
                  <p className="text-slate-100 font-medium mt-1 capitalize">{application.delivery_vehicle_type || application.vehicleType || application.draft?.delivery_vehicle_type || application.draft?.vehicleType}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Vehicle Number</p>
                  <p className="text-slate-100 font-medium mt-1">{application.delivery_vehicle_number || application.vehicleNumber || application.draft?.delivery_vehicle_number || application.draft?.vehicleNumber}</p>
                </div>
                {(application.vehicleModel || application.draft?.vehicleModel) && (
                  <div className="col-span-2">
                    <p className="text-slate-400 text-sm">Vehicle Model</p>
                    <p className="text-slate-100 font-medium mt-1">{application.vehicleModel || application.draft?.vehicleModel}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Experience */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-indigo-400" />
                Delivery Experience & Preferences
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="text-slate-400 text-sm">Previous Delivery Experience</p>
                  <p className="text-slate-100 font-medium mt-1">{String(application.previousDeliveryExperience || application.draft?.previousDeliveryExperience || application.draft?.experience || '')}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Preferred Delivery Zones</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones ).length > 0 ? (
                      toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones || application.draft?.assignedRegions).map((zone) => (
                        <span key={zone} className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-sm border border-indigo-500/30">
                          {zone}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-sm italic">Not provided</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Language Preferences</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {toArray(application.languagePreferences || application.draft?.languagePreferences).length > 0 ? (
                      toArray(application.languagePreferences || application.draft?.languagePreferences).map((lang) => (
                        <span key={lang} className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm border border-purple-500/30">
                          {lang}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 text-sm italic">Not provided</span>
                    )}
                  </div>

                </div>
                <div>
                  <p className="text-slate-400 text-sm">Availability</p>
                  <p className="text-slate-100 font-medium mt-1 capitalize">{application.availability || application.draft?.availability}</p>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <Heart className="w-5 h-5 text-indigo-400" />
                Emergency Contact
              </h2>
              <p className="text-slate-100 font-medium">{application.emergencyContact || application.draft?.emergencyContact}</p>
            </div>

            {/* Documents */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4 flex items-center gap-2">
                <Files className="w-5 h-5 text-indigo-400" />
                Uploaded Documents
              </h2>
              <div className="space-y-3">
                {!application?.uploads || application.uploads.length === 0 ? (
                  <p className="text-slate-400">No documents uploaded</p>
                ) : (
                  application.uploads.map((upload, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg border border-slate-600/50">
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-indigo-400" />
                        <span className="text-slate-300 font-medium">{upload.fileName}</span>
                        <span className="text-xs text-slate-500 capitalize">({upload.type})</span>
                      </div>
                      <button onClick={() => { setLightboxIndex(idx); setLightboxOpen(true); }} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium" aria-label={`Open ${upload.fileName}`}>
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
              <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl p-6 space-y-4">
                <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  Approve Application
                </h3>

                {!showApprovalForm ? (
                  <div className="flex gap-2">
                    <button onClick={() => setApprovalOpen(true)} className="flex-1 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium">Open Approve Modal</button>
                    <button onClick={() => setShowApprovalForm(true)} className="flex-1 px-4 py-2.5 bg-slate-700 text-slate-200 rounded-lg">Inline Form</button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Assigned Regions
                      </label>
                      <div className="space-y-2">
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
                              className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-indigo-600 cursor-pointer"
                            />
                            <span className="text-slate-300">{region}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Password
                      </label>
                      <input
                        type="password"
                        value={approvalData.password}
                        onChange={(e) => setApprovalData({ ...approvalData, password: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                        placeholder="Set agent password"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        value={approvalData.confirmPassword}
                        onChange={(e) => setApprovalData({ ...approvalData, confirmPassword: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500/50"
                        placeholder="Confirm password"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Review Notes (Optional)
                      </label>
                      <textarea
                        value={approvalData.reviewNotes}
                        onChange={(e) => setApprovalData({ ...approvalData, reviewNotes: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 text-sm"
                        rows={3}
                        placeholder="Add any notes..."
                      ></textarea>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => void handleApprove()}
                        disabled={approving}
                        className="flex-1 px-4 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                      >
                        {approving ? 'Approving...' : 'Confirm Approval'}
                      </button>
                      <button
                        onClick={() => {
                          setShowApprovalForm(false);
                          setApprovalData({ password: '', confirmPassword: '', assignedRegions: [], reviewNotes: '' });
                        }}
                        className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium transition-colors"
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
              <div className="bg-gradient-to-br from-red-500/10 to-rose-500/10 border border-red-500/30 rounded-xl p-6 space-y-4">
                <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  Reject Application
                </h3>

                {!showRejectionForm ? (
                  <button
                    onClick={() => setShowRejectionForm(true)}
                    className="w-full px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Reject Application
                  </button>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Rejection Reason *
                      </label>
                      <textarea
                        value={rejectionData.reason}
                        onChange={(e) => setRejectionData({ ...rejectionData, reason: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                        rows={4}
                        placeholder="Explain why application is being rejected..."
                      ></textarea>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Request Resubmission For
                      </label>
                      <div className="space-y-2">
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
                              className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-red-600 cursor-pointer"
                            />
                            <span className="text-slate-300 capitalize">{doc.replace('_', ' ')}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleReject}
                        disabled={rejecting}
                        className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                      >
                        {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                      </button>
                      <button
                        onClick={() => {
                          setShowRejectionForm(false);
                          setRejectionData({ reason: '', resubmissionRequiredFor: [] });
                        }}
                        className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Info Card */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
              <p className="text-xs text-slate-400">
                <strong>Application Date:</strong> {new Date(application.submittedAt).toLocaleDateString()}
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

        <DeliveryApprovalModal open={approvalOpen} onClose={() => setApprovalOpen(false)} defaultRegions={toArray(application.preferredDeliveryZones || application.draft?.preferredDeliveryZones || application.draft?.assignedRegions)} onApprove={async ({ password, assignedRegions: r, reviewNotes: rn }) => {
          await handleApprove({
            password,
            assignedRegions: r,
            reviewNotes: rn ?? approvalData.reviewNotes,
          });
        }} />

        <ConfirmDialog open={confirmOpen} title="Request Changes" description="Send a request for changes to the applicant." onCancel={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); (window as any).__PUSH_TOAST?.({ title: 'Change request sent', kind: 'info' }); }} />

      </div>
    </ToastProvider>
  );
}
