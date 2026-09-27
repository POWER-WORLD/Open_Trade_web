"use client";

import { use, useState, useEffect } from 'react';
import { ExecutorStatusBadge } from '../../../../components/service/ExecutorStatusBadge';
import LightboxViewer from '../../../../components/ui/LightboxViewer';
import ServiceApprovalModal from '../../../../components/ui/ServiceApprovalModal';
import { ToastProvider } from '../../../../components/ui/ToastProvider';
import ConfirmDialog from '../../../../components/ui/ConfirmDialog';

interface ApplicationDetail {
  _id: string;
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  dob?: string;
  address?: string;
  city?: string;
  state?: string;
  address_pin_code?: string;
  serviceCategories?: string[];
  experienceYears?: number;
  certifications?: Array<{ name: string; fileUrl: string }>;
  documents?: Array<{ name: string; fileUrl: string }>;
  portfolio?: string[];
  emergencyContact?: { name: string; phone: string };
  preferredZones?: string[];
  submittedAt: string;
  status: string;
}

export default function ApplicationDetailPage({ params }: { params: Promise<{ applicationId: string }> }) {
  const { applicationId } = use(params);
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [password, setPassword] = useState('');
  const [assignedZones, setAssignedZones] = useState<string[]>([]);
  const [assignedCategories, setAssignedCategories] = useState<string[]>([]);
  const [rejectReason, setRejectReason] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const serviceCategories = detail?.serviceCategories ?? [];
  const certifications = detail?.certifications ?? [];
  const documents = detail?.documents ?? [];
  const portfolio = detail?.portfolio ?? [];

  useEffect(() => {
    fetchDetail();
  }, [applicationId]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/service-applications/${applicationId}`);
      const json = await res.json();
      if (json.success) setDetail(json.data.application);
    } catch (err) {
      console.error('[Admin/ServiceApplications] Failed to fetch application detail:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (override?: { password?: string; assignedZones?: string[]; assignedCategories?: string[] }) => {
    const nextPassword = override?.password ?? password;
    const nextAssignedZones = override?.assignedZones ?? assignedZones;
    const nextAssignedCategories = override?.assignedCategories ?? assignedCategories;

    if (!nextPassword || nextAssignedZones.length === 0 || nextAssignedCategories.length === 0) {
      (window as any).__PUSH_TOAST?.({
        title: 'Approval failed',
        description: 'Password, zones, and categories are required',
        kind: 'error'
      });
      return;
    }

    setApproving(true);
    try {
      const res = await fetch(`/api/admin/service-applications/${applicationId}/approve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: nextPassword, assignedZones: nextAssignedZones, assignedCategories: nextAssignedCategories }),
      });
      const json = await res.json();
      if (json.success) {
        (window as any).__PUSH_TOAST?.({ title: 'Application approved', description: `Employee ID: ${json.data.employeeId}`, kind: 'success' });
        fetchDetail();
      } else {
        (window as any).__PUSH_TOAST?.({ title: 'Approval failed', description: json.message || 'Unknown error', kind: 'error' });
      }
    } catch (err) {
      console.error('[Admin/ServiceApplications] Approval request failed:', err);
      (window as any).__PUSH_TOAST?.({ title: 'Approval error', description: 'Network or server error', kind: 'error' });
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason) {
      (window as any).__PUSH_TOAST?.({ title: 'Rejected', description: 'Provide a rejection reason', kind: 'error' });
      return;
    }
    setRejecting(true);
    try {
      const res = await fetch(`/api/admin/service-applications/${applicationId}/reject`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason }),
      });
      const json = await res.json();
      if (json.success) {
        (window as any).__PUSH_TOAST?.({ title: 'Application rejected', kind: 'info' });
        fetchDetail();
      } else (window as any).__PUSH_TOAST?.({ title: 'Reject failed', description: json.message || 'Unknown', kind: 'error' });
    } catch (err) {
      console.error('[Admin/ServiceApplications] Rejection request failed:', err);
      (window as any).__PUSH_TOAST?.({ title: 'Reject error', description: 'Network or server error', kind: 'error' });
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
  if (!detail) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
        <p className="text-zinc-500">Application not found</p>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">{detail.fullName}</h1>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">ID: {detail.applicationId} • Submitted: {new Date(detail.submittedAt).toLocaleString()}</p>
          </div>
          <ExecutorStatusBadge status={detail.status} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <section className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h3 className="text-base font-bold text-zinc-900 mb-3">Personal Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">Email</span>
                  <span className="text-zinc-900 font-medium">{detail.email}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">Phone</span>
                  <span className="text-zinc-900 font-medium">{detail.phone}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">DOB</span>
                  <span className="text-zinc-900 font-medium">{detail.dob || '—'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">Address</span>
                  <span className="text-zinc-900 font-medium">{detail.address ? `${detail.address}, ${detail.city}, ${detail.state} ${detail.address_pin_code || ''}`.trim() : '—'}</span>
                </div>
              </div>
            </section>

            <section className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h3 className="text-base font-bold text-zinc-900 mb-3">Service Skills & Experience</h3>
              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">Categories</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {serviceCategories.length > 0 ? (
                      serviceCategories.map((c) => (
                        <span key={c} className="px-2 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded text-xs">
                          {c}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-400">Not provided yet</span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold">Experience</span>
                  <span className="text-zinc-900 font-medium">{detail.experienceYears ?? 0} years</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[11px] font-semibold mb-1">Certifications</span>
                  <ul className="space-y-1">
                    {certifications.length > 0 ? certifications.map((c) => (
                      <li key={c.name} className="text-zinc-800">
                        <a href={c.fileUrl} target="_blank" rel="noreferrer" className="text-zinc-900 underline font-medium hover:text-black">
                          {c.name}
                        </a>
                      </li>
                    )) : <li className="text-zinc-400 text-xs">No certifications uploaded</li>}
                  </ul>
                </div>
              </div>
            </section>

            <section className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
              <h3 className="text-base font-bold text-zinc-900 mb-3">Portfolio</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {portfolio.length === 0 ? (
                  <p className="text-zinc-400 text-xs col-span-full">No portfolio images uploaded</p>
                ) : (
                  portfolio.map((url, idx) => (
                    <button key={idx} onClick={() => { setLightboxIndex(idx); setLightboxOpen(true); }} className="block rounded-lg overflow-hidden border border-zinc-200" aria-label={`Open portfolio image ${idx + 1}`}>
                      <img src={url} alt={`portfolio-${idx}`} className="w-full h-24 object-cover" />
                    </button>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-3">
              <h4 className="font-bold text-zinc-900 text-sm sm:text-base">Approval</h4>
              <p className="text-zinc-500 text-xs leading-relaxed">Use the approval modal to set password, assign zones and categories.</p>
              <div className="flex flex-col gap-2 pt-1">
                <button onClick={() => setApprovalOpen(true)} className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer">Open Approval Modal</button>
                <button onClick={() => setConfirmOpen(true)} className="w-full px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer">Request Changes</button>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-3">
              <h4 className="font-bold text-zinc-900 text-sm sm:text-base">Reject</h4>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
                rows={3}
              />
              <div className="flex flex-col gap-2">
                <button onClick={handleReject} disabled={rejecting} className="w-full px-4 py-2 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer">
                  {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-2">
              <h4 className="font-bold text-zinc-900 text-sm">Emergency Contact</h4>
              <p className="text-zinc-700 text-xs">{detail.emergencyContact?.name || '—'} • {detail.emergencyContact?.phone || '—'}</p>
              <p className="text-zinc-400 text-[11px] pt-1 border-t border-zinc-100">Application timeline available in activity logs</p>
            </div>
          </aside>
        </div>

        <LightboxViewer images={portfolio} initialIndex={lightboxIndex} open={lightboxOpen} onClose={() => setLightboxOpen(false)} />

        <ServiceApprovalModal
          open={approvalOpen}
          onClose={() => setApprovalOpen(false)}
          defaultZones={detail.preferredZones}
          defaultCategories={detail.serviceCategories}
          onApprove={async ({ password, assignedZones: z, assignedCategories: c }) => {
            await handleApprove({ password, assignedZones: z, assignedCategories: c });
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
