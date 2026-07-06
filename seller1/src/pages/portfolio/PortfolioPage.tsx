import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import {
  getPortfolioData,
  computePortfolioSummary,
  saveWorkSample,
  deleteWorkSample,
  saveCertification,
  deleteCertification,
  saveExperience,
  deleteExperience
} from '@/services/portfolioService';
import {
  PortfolioData,
  PortfolioSummary,
  WorkSample,
  WorkSampleInput,
  Certification,
  CertificationInput,
  Experience,
  ExperienceInput
} from '@/types/portfolio';
import { WorkSampleCard } from '@/components/portfolio/WorkSampleCard';
import { CertificationCard } from '@/components/portfolio/CertificationCard';
import { ExperienceCard } from '@/components/portfolio/ExperienceCard';
import { WorkSampleModal } from '@/components/portfolio/WorkSampleModal';
import { CertificationModal } from '@/components/portfolio/CertificationModal';
import { ExperienceModal } from '@/components/portfolio/ExperienceModal';
import {
  Briefcase,
  Award,
  Sparkles,
  ShieldCheck,
  Plus,
  ArrowRight,
  FolderOpen
} from 'lucide-react';

const PortfolioPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth() as any;

  const [portfolio, setPortfolio] = useState<PortfolioData>({
    workSamples: [],
    certifications: [],
    experiences: []
  });
  const [summary, setSummary] = useState<PortfolioSummary>({
    totalWorkSamples: 0,
    featuredWorkSamples: 0,
    totalCertifications: 0,
    verifiedCertifications: 0,
    totalExperiences: 0,
    yearsOfExperience: 0
  });

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'samples' | 'certifications' | 'experience'>('samples');

  // Modals state
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [editingSample, setEditingSample] = useState<WorkSample | null>(null);

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certification | null>(null);

  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<Experience | null>(null);

  // Delete state
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: 'sample' | 'cert' | 'exp';
    id: string;
  }>({ isOpen: false, type: 'sample', id: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getPortfolioData(token);
      setPortfolio(data);
      setSummary(computePortfolioSummary(data));
    } catch (e) {
      console.error('Failed to load portfolio data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Handlers for Work Samples
  const handleSaveSample = async (input: WorkSampleInput & { id?: string }) => {
    await saveWorkSample(input, token);
    await loadData();
  };

  const handleToggleFeatured = async (sample: WorkSample) => {
    await saveWorkSample({ ...sample, isFeatured: !sample.isFeatured }, token);
    await loadData();
  };

  // Handlers for Certifications
  const handleSaveCert = async (input: CertificationInput & { id?: string }) => {
    await saveCertification(input, token);
    await loadData();
  };

  // Handlers for Experience
  const handleSaveExp = async (input: ExperienceInput & { id?: string }) => {
    await saveExperience(input, token);
    await loadData();
  };

  // Confirm Delete Handler
  const handleConfirmDelete = async () => {
    const { type, id } = deleteConfirm;
    if (!id) return;

    if (type === 'sample') {
      await deleteWorkSample(id, token);
    } else if (type === 'cert') {
      await deleteCertification(id, token);
    } else if (type === 'exp') {
      await deleteExperience(id, token);
    }

    setDeleteConfirm({ isOpen: false, type: 'sample', id: '' });
    await loadData();
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-12">
      {/* Header */}
      <PageHeader
        title="Portfolio & Credentials"
        subtitle="Manage and showcase your work samples, professional accreditations, and career accomplishments."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Portfolio & Credentials' }
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setEditingSample(null);
                setSampleModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add Work Sample
            </button>
            <button
              onClick={() => {
                setEditingCert(null);
                setCertModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Award className="h-4 w-4 text-indigo-600" /> Add Certification
            </button>
            <button
              onClick={() => {
                setEditingExp(null);
                setExpModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Briefcase className="h-4 w-4 text-indigo-600" /> Add Experience
            </button>
          </div>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Work Samples"
          value={summary.totalWorkSamples}
          helper={`${summary.featuredWorkSamples} Featured on Profile`}
          icon={FolderOpen}
          colorClass="bg-indigo-50/60 text-indigo-600 border-indigo-100"
        />

        <MetricCard
          label="Certifications"
          value={summary.totalCertifications}
          helper={`${summary.verifiedCertifications} Verified Credentials`}
          icon={Award}
          colorClass="bg-emerald-50/60 text-emerald-600 border-emerald-100"
        />

        <MetricCard
          label="Experience Track Record"
          value={`${summary.yearsOfExperience}+ Yrs`}
          helper={`${summary.totalExperiences} Roles / Projects`}
          icon={Briefcase}
          colorClass="bg-amber-50/60 text-amber-600 border-amber-100"
        />

        <MetricCard
          label="Portfolio Quality Score"
          value="98%"
          helper="All credentials active & verified"
          icon={ShieldCheck}
          colorClass="bg-sky-50/60 text-sky-600 border-sky-100"
        />
      </div>

      {/* Content Navigation Tabs */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('samples')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                activeTab === 'samples'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <FolderOpen className="h-4 w-4" />
              <span>Work Samples ({portfolio.workSamples.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('certifications')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                activeTab === 'certifications'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>Certifications ({portfolio.certifications.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('experience')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                activeTab === 'experience'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Experience Details ({portfolio.experiences.length})</span>
            </button>
          </div>

          {/* Dedicated Subpage Link */}
          {activeTab === 'samples' && (
            <button
              onClick={() => navigate('/seller/portfolio/samples')}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <span>Manage All Samples</span> <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {activeTab === 'certifications' && (
            <button
              onClick={() => navigate('/seller/portfolio/certifications')}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <span>Manage All Certifications</span> <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {activeTab === 'experience' && (
            <button
              onClick={() => navigate('/seller/portfolio/experience')}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <span>Manage All Experience</span> <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Tab Panels */}
        <div className="pt-6">
          {loading ? (
            <div className="py-16 text-center text-slate-400 font-medium">Loading portfolio items...</div>
          ) : (
            <>
              {/* Tab 1: Work Samples */}
              {activeTab === 'samples' && (
                <div>
                  {portfolio.workSamples.length === 0 ? (
                    <div className="py-16 text-center">
                      <FolderOpen className="mx-auto h-12 w-12 text-slate-300" />
                      <h4 className="mt-3 text-base font-bold text-slate-700">No Work Samples Found</h4>
                      <p className="mt-1 text-xs text-slate-500">Showcase your best projects to win client trust.</p>
                      <button
                        onClick={() => {
                          setEditingSample(null);
                          setSampleModalOpen(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
                      >
                        <Plus className="h-4 w-4" /> Add Work Sample
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {portfolio.workSamples.map((sample) => (
                        <WorkSampleCard
                          key={sample.id}
                          sample={sample}
                          onEdit={(s) => {
                            setEditingSample(s);
                            setSampleModalOpen(true);
                          }}
                          onDelete={(id) => setDeleteConfirm({ isOpen: true, type: 'sample', id })}
                          onToggleFeatured={handleToggleFeatured}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Certifications */}
              {activeTab === 'certifications' && (
                <div>
                  {portfolio.certifications.length === 0 ? (
                    <div className="py-16 text-center">
                      <Award className="mx-auto h-12 w-12 text-slate-300" />
                      <h4 className="mt-3 text-base font-bold text-slate-700">No Certifications Added</h4>
                      <p className="mt-1 text-xs text-slate-500">Add your degrees, licenses, and accreditations.</p>
                      <button
                        onClick={() => {
                          setEditingCert(null);
                          setCertModalOpen(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
                      >
                        <Plus className="h-4 w-4" /> Add Certification
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {portfolio.certifications.map((cert) => (
                        <CertificationCard
                          key={cert.id}
                          cert={cert}
                          onEdit={(c) => {
                            setEditingCert(c);
                            setCertModalOpen(true);
                          }}
                          onDelete={(id) => setDeleteConfirm({ isOpen: true, type: 'cert', id })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Experience Details */}
              {activeTab === 'experience' && (
                <div>
                  {portfolio.experiences.length === 0 ? (
                    <div className="py-16 text-center">
                      <Briefcase className="mx-auto h-12 w-12 text-slate-300" />
                      <h4 className="mt-3 text-base font-bold text-slate-700">No Experience Details Added</h4>
                      <p className="mt-1 text-xs text-slate-500">Highlight your career progression and roles.</p>
                      <button
                        onClick={() => {
                          setEditingExp(null);
                          setExpModalOpen(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
                      >
                        <Plus className="h-4 w-4" /> Add Experience
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {portfolio.experiences.map((exp) => (
                        <ExperienceCard
                          key={exp.id}
                          exp={exp}
                          onEdit={(e) => {
                            setEditingExp(e);
                            setExpModalOpen(true);
                          }}
                          onDelete={(id) => setDeleteConfirm({ isOpen: true, type: 'exp', id })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <WorkSampleModal
        isOpen={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        onSave={handleSaveSample}
        initialData={editingSample}
      />

      <CertificationModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        onSave={handleSaveCert}
        initialData={editingCert}
      />

      <ExperienceModal
        isOpen={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        onSave={handleSaveExp}
        initialData={editingExp}
      />

      <ConfirmationModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, type: 'sample', id: '' })}
        onConfirm={handleConfirmDelete}
        title="Confirm Deletion"
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmText="Delete"
        iconColorClass="bg-red-100 text-red-600"
      />
    </div>
  );
};

export default PortfolioPage;
