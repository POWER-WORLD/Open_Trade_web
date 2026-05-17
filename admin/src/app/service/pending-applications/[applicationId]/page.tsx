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
  postalCode?: string;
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
  const preferredZones = detail?.preferredZones ?? [];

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
      console.error(err);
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
      console.error(err);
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
      console.error(err);
      (window as any).__PUSH_TOAST?.({ title: 'Reject error', description: 'Network or server error', kind: 'error' });
    } finally {
      setRejecting(false);
    }
  };

  if (loading) return <div className="text-slate-400">Loading...</div>;
  if (!detail) return <div className="text-slate-400">Application not found</div>;

  return (
    <ToastProvider>
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">{detail.fullName}</h1>
          <p className="text-slate-400">{detail.applicationId} • Submitted: {new Date(detail.submittedAt).toLocaleString()}</p>
        </div>
        <ExecutorStatusBadge status={detail.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <section className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="font-semibold text-slate-200">Personal Information</h3>
            <div className="mt-3 text-slate-300">
              <p><strong>Email:</strong> {detail.email}</p>
              <p><strong>Phone:</strong> {detail.phone}</p>
              <p><strong>DOB:</strong> {detail.dob || '—'}</p>
              <p><strong>Address:</strong> {detail.address}, {detail.city}, {detail.state} {detail.postalCode}</p>
            </div>
          </section>

          <section className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="font-semibold text-slate-200">Service Skills & Experience</h3>
            <div className="mt-3 text-slate-300">
              <p className="font-medium">Categories: {serviceCategories.length > 0 ? serviceCategories.join(', ') : 'Not provided yet'}</p>
              <p className="mt-2">Experience: {detail.experienceYears ?? 0} years</p>
              <div className="mt-3">
                <h4 className="text-sm text-slate-300 font-semibold">Certifications</h4>
                <ul className="mt-2 space-y-2">
                  {certifications.length > 0 ? certifications.map((c) => (
                    <li key={c.name} className="text-slate-300">
                      <a href={c.fileUrl} target="_blank" className="text-indigo-400 underline">{c.name}</a>
                    </li>
                  )) : <li className="text-slate-400">No certifications uploaded</li>}
                </ul>
              </div>
            </div>
          </section>

          <section className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="font-semibold text-slate-200">Portfolio</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {portfolio.length === 0 ? (
                <p className="text-slate-400">No portfolio images uploaded</p>
              ) : (
                portfolio.map((url, idx) => (
                  <button key={idx} onClick={() => { setLightboxIndex(idx); setLightboxOpen(true); }} className="block rounded overflow-hidden" aria-label={`Open portfolio image ${idx + 1}`}>
                    <img src={url} alt={`portfolio-${idx}`} className="w-full h-28 object-cover" />
                  </button>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h4 className="font-semibold text-slate-200">Approval</h4>
            <div className="mt-3">
              <p className="text-slate-300">Use the approval modal to set password, assign zones and categories.</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setApprovalOpen(true)} className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded">Open Approve Modal</button>
                <button onClick={() => setConfirmOpen(true)} className="flex-1 px-4 py-2 bg-slate-700 text-slate-200 rounded">Request Changes</button>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h4 className="font-semibold text-slate-200">Reject</h4>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection" className="w-full mt-2 px-3 py-2 rounded bg-slate-700/40 text-slate-100" />
            <div className="flex gap-2 mt-3">
              <button onClick={handleReject} disabled={rejecting} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded">{rejecting ? 'Rejecting...' : 'Reject'}</button>
              <button onClick={() => {}} className="flex-1 px-4 py-2 bg-slate-700 text-slate-200 rounded">Ask for Resubmission</button>
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h4 className="font-semibold text-slate-200">Contact</h4>
            <p className="text-slate-300">Emergency: {detail.emergencyContact?.name || '—'} • {detail.emergencyContact?.phone || '—'}</p>
            <p className="mt-2 text-slate-400 text-xs">Application timeline available in activity logs</p>
          </div>
        </aside>
      </div>
        <LightboxViewer images={portfolio} initialIndex={lightboxIndex} open={lightboxOpen} onClose={() => setLightboxOpen(false)} />

        <ServiceApprovalModal open={approvalOpen} onClose={() => setApprovalOpen(false)} defaultZones={detail.preferredZones} defaultCategories={detail.serviceCategories} onApprove={async ({ password, assignedZones: z, assignedCategories: c }) => {
          await handleApprove({ password, assignedZones: z, assignedCategories: c });
        }} />

        <ConfirmDialog open={confirmOpen} title="Request Changes" description="Send a request for changes to the applicant." onCancel={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); (window as any).__PUSH_TOAST?.({ title: 'Change request sent', kind: 'info' }); }} />

      </div>
    </ToastProvider>
  );
}
