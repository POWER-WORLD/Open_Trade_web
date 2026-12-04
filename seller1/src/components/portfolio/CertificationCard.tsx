import React from 'react';
import { Certification } from '@/types/portfolio';
import { Award, ShieldCheck, ExternalLink, Edit2, Trash2, Calendar } from 'lucide-react';

interface CertificationCardProps {
  cert: Certification;
  onEdit: (cert: Certification) => void;
  onDelete: (id: string) => void;
}

export const CertificationCard: React.FC<CertificationCardProps> = ({ cert, onEdit, onDelete }) => {
  const isVerified = cert.verificationStatus === 'verified';

  return (
    <div className="relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-sm">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                {cert.issuingOrganization}
              </span>
              <h3 className="text-base font-bold text-slate-900 line-clamp-1">{cert.name}</h3>
            </div>
          </div>

          {/* Verification Badge */}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isVerified
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isVerified ? 'Verified' : 'Pending Verification'}
          </span>
        </div>

        {/* Details List */}
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
              <Calendar className="h-3.5 w-3.5 text-slate-400" /> Issue Date:
            </span>
            <span className="font-semibold text-slate-800">{cert.issueDate || 'N/A'}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Validity:</span>
            <span className="font-semibold text-slate-800">
              {cert.hasNoExpiration
                ? 'No Expiration'
                : cert.expirationDate
                ? `Expires ${cert.expirationDate}`
                : 'N/A'}
            </span>
          </div>

          {cert.credentialId && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Credential ID:</span>
              <span className="font-mono font-medium text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                {cert.credentialId}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
        {cert.credentialUrl ? (
          <a
            href={cert.credentialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>Verify Credential</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="text-xs text-slate-400">No URL</span>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Edit Certification"
            aria-label={`Edit certification ${cert.name}`}
            onClick={() => onEdit(cert)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-primary transition-colors"
          >
            <Edit2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Delete Certification"
            aria-label={`Delete certification ${cert.name}`}
            onClick={() => onDelete(cert.id)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-destructive transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
