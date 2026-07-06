import React, { useState, useEffect } from 'react';
import { BaseModal } from '@/components/common/BaseModal';
import { Certification, CertificationInput } from '@/types/portfolio';
import { Upload, X, ShieldCheck } from 'lucide-react';

interface CertificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (cert: CertificationInput & { id?: string }) => Promise<void>;
  initialData?: Certification | null;
}

export const CertificationModal: React.FC<CertificationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [formData, setFormData] = useState<CertificationInput>({
    name: '',
    issuingOrganization: '',
    issueDate: '',
    expirationDate: '',
    hasNoExpiration: false,
    credentialId: '',
    credentialUrl: '',
    certificateImage: '',
    verificationStatus: 'verified'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        issuingOrganization: initialData.issuingOrganization || '',
        issueDate: initialData.issueDate || '',
        expirationDate: initialData.expirationDate || '',
        hasNoExpiration: initialData.hasNoExpiration || false,
        credentialId: initialData.credentialId || '',
        credentialUrl: initialData.credentialUrl || '',
        certificateImage: initialData.certificateImage || '',
        verificationStatus: initialData.verificationStatus || 'verified'
      });
    } else {
      setFormData({
        name: '',
        issuingOrganization: '',
        issueDate: '2024-01',
        expirationDate: '2027-01',
        hasNoExpiration: false,
        credentialId: '',
        credentialUrl: '',
        certificateImage: '',
        verificationStatus: 'verified'
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, certificateImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Certification name is required.');
      return;
    }
    if (!formData.issuingOrganization.trim()) {
      setError('Issuing organization is required.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSave({
        ...formData,
        expirationDate: formData.hasNoExpiration ? null : formData.expirationDate,
        id: initialData?.id
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save certification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Certification' : 'Add New Certification'}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-1">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Certification Name */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Certification / License Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. AWS Certified Solutions Architect"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Issuing Organization */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Issuing Organization / Authority *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Amazon Web Services, Scrum Alliance"
            value={formData.issuingOrganization}
            onChange={(e) => setFormData({ ...formData, issuingOrganization: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Issue Date
            </label>
            <input
              type="month"
              value={formData.issueDate || ''}
              onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Expiration Date
            </label>
            <input
              type="month"
              disabled={formData.hasNoExpiration}
              value={formData.hasNoExpiration ? '' : formData.expirationDate || ''}
              onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>
        </div>

        {/* No Expiration Checkbox */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="hasNoExpiration"
            checked={formData.hasNoExpiration}
            onChange={(e) => setFormData({ ...formData, hasNoExpiration: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="hasNoExpiration" className="cursor-pointer text-xs font-medium text-slate-700">
            This certification does not expire
          </label>
        </div>

        {/* Credential ID & URL */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Credential ID / License No.
            </label>
            <input
              type="text"
              placeholder="e.g. AWS-88192-X"
              value={formData.credentialId || ''}
              onChange={(e) => setFormData({ ...formData, credentialId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Verification URL
            </label>
            <input
              type="url"
              placeholder="https://verify.example.com/cert/123"
              value={formData.credentialUrl || ''}
              onChange={(e) => setFormData({ ...formData, credentialUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Certificate Document Upload / Image */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Certificate File / Image
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              placeholder="Certificate Image URL (https://...)"
              value={formData.certificateImage || ''}
              onChange={(e) => setFormData({ ...formData, certificateImage: e.target.value })}
              className="w-full flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
              <Upload className="h-4 w-4 text-slate-500" />
              <span>Upload</span>
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleImageFileChange} />
            </label>
          </div>
        </div>

        {/* Verification Status */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Verification Status
          </label>
          <div className="flex gap-4">
            {(['verified', 'pending', 'unverified'] as const).map((status) => (
              <label key={status} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 capitalize">
                <input
                  type="radio"
                  name="verificationStatus"
                  value={status}
                  checked={formData.verificationStatus === status}
                  onChange={() => setFormData({ ...formData, verificationStatus: status })}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span className="flex items-center gap-1">
                  {status === 'verified' && <ShieldCheck className="h-4 w-4 text-emerald-600" />}
                  {status}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {loading ? 'Saving...' : initialData ? 'Update Certification' : 'Save Certification'}
          </button>
        </div>
      </form>
    </BaseModal>
  );
};
