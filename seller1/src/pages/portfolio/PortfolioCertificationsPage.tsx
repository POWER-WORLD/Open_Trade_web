import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import {
  getPortfolioData,
  saveCertification,
  deleteCertification
} from '@/services/portfolioService';
import { Certification, CertificationInput } from '@/types/portfolio';
import { CertificationCard } from '@/components/portfolio/CertificationCard';
import { CertificationModal } from '@/components/portfolio/CertificationModal';
import { Plus, Search, Filter, Award, ShieldCheck } from 'lucide-react';

const PortfolioCertificationsPage: React.FC = () => {
  const { token } = useAuth() as any;

  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pending' | 'unverified'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certification | null>(null);

  // Delete State
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string }>({
    isOpen: false,
    id: ''
  });

  const loadCerts = async () => {
    setLoading(true);
    try {
      const data = await getPortfolioData(token);
      setCertifications(data.certifications || []);
    } catch (e) {
      console.error('Failed to load certifications:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCerts();
  }, [token]);

  const handleSaveCert = async (input: CertificationInput & { id?: string }) => {
    await saveCertification(input, token);
    await loadCerts();
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirm.id) {
      await deleteCertification(deleteConfirm.id, token);
      setDeleteConfirm({ isOpen: false, id: '' });
      await loadCerts();
    }
  };

  const filteredCerts = useMemo(() => {
    return certifications.filter((cert) => {
      const matchesSearch =
        !searchQuery.trim() ||
        cert.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cert.issuingOrganization.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cert.credentialId && cert.credentialId.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || cert.verificationStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [certifications, searchQuery, statusFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Certifications & Accreditations"
        subtitle="Manage professional credentials, industry certifications, and educational degrees."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Portfolio', href: '/seller/portfolio' },
          { label: 'Certifications' }
        ]}
        actions={
          <button
            onClick={() => {
              setEditingCert(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Certification
          </button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by certification name, issuing organization, credential ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-4 w-4 text-slate-400" /> Verification Status:
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="unverified">Unverified</option>
          </select>
        </div>
      </div>

      {/* Certifications Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 font-medium">Loading certifications...</div>
      ) : filteredCerts.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-16 text-center shadow-sm">
          <Award className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">No Certifications Found</h3>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery || statusFilter !== 'all'
              ? 'Try adjusting your search terms or status filter.'
              : 'Add your professional certifications to enhance client trust.'}
          </p>
          <button
            onClick={() => {
              setEditingCert(null);
              setIsModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" /> Add Certification
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCerts.map((cert) => (
            <CertificationCard
              key={cert.id}
              cert={cert}
              onEdit={(c) => {
                setEditingCert(c);
                setIsModalOpen(true);
              }}
              onDelete={(id) => setDeleteConfirm({ isOpen: true, id })}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <CertificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCert}
        initialData={editingCert}
      />

      <ConfirmationModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Certification"
        message="Are you sure you want to delete this certification? This action cannot be undone."
        confirmText="Delete"
        iconColorClass="bg-red-100 text-red-600"
      />
    </div>
  );
};

export default PortfolioCertificationsPage;
