import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import {
  getPortfolioData,
  saveExperience,
  deleteExperience
} from '@/services/portfolioService';
import { Experience, ExperienceInput } from '@/types/portfolio';
import { ExperienceCard } from '@/components/portfolio/ExperienceCard';
import { ExperienceModal } from '@/components/portfolio/ExperienceModal';
import { Plus, Search, Filter, Briefcase } from 'lucide-react';

const PortfolioExperiencePage: React.FC = () => {
  const { token } = useAuth() as any;

  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<Experience | null>(null);

  // Delete State
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string }>({
    isOpen: false,
    id: ''
  });

  const loadExperiences = async () => {
    setLoading(true);
    try {
      const data = await getPortfolioData(token);
      setExperiences(data.experiences || []);
    } catch (e) {
      console.error('Failed to load experience details:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExperiences();
  }, [token]);

  const handleSaveExp = async (input: ExperienceInput & { id?: string }) => {
    await saveExperience(input, token);
    await loadExperiences();
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirm.id) {
      await deleteExperience(deleteConfirm.id, token);
      setDeleteConfirm({ isOpen: false, id: '' });
      await loadExperiences();
    }
  };

  const filteredExperiences = useMemo(() => {
    return experiences.filter((exp) => {
      const matchesSearch =
        !searchQuery.trim() ||
        exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exp.location && exp.location.toLowerCase().includes(searchQuery.toLowerCase())) ||
        exp.skills.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = employmentTypeFilter === 'all' || exp.employmentType === employmentTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [experiences, searchQuery, employmentTypeFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12">
      {/* Header */}
      <PageHeader
        title="Experience Details & Track Record"
        subtitle="Manage your employment timeline, role titles, key achievements, and demonstrated competencies."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Portfolio', href: '/seller/portfolio' },
          { label: 'Experience Details' }
        ]}
        actions={
          <button
            onClick={() => {
              setEditingExp(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Experience
          </button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by job title, company, skills, location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-4 w-4 text-slate-400" /> Employment Type:
          </div>
          <select
            value={employmentTypeFilter}
            onChange={(e) => setEmploymentTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Freelance">Freelance</option>
            <option value="Self-employed">Self-employed</option>
            <option value="Internship">Internship</option>
          </select>
        </div>
      </div>

      {/* Timeline List */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 font-medium">Loading experience details...</div>
      ) : filteredExperiences.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-16 text-center shadow-sm">
          <Briefcase className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">No Experience Details Found</h3>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery || employmentTypeFilter !== 'all'
              ? 'Try adjusting your search terms or employment type filter.'
              : 'Add your professional experience and past roles to showcase your domain experience.'}
          </p>
          <button
            onClick={() => {
              setEditingExp(null);
              setIsModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" /> Add Experience
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredExperiences.map((exp) => (
            <ExperienceCard
              key={exp.id}
              exp={exp}
              onEdit={(e) => {
                setEditingExp(e);
                setIsModalOpen(true);
              }}
              onDelete={(id) => setDeleteConfirm({ isOpen: true, id })}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <ExperienceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveExp}
        initialData={editingExp}
      />

      <ConfirmationModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Experience Detail"
        message="Are you sure you want to delete this experience record? This action cannot be undone."
        confirmText="Delete"
        iconColorClass="bg-red-100 text-red-600"
      />
    </div>
  );
};

export default PortfolioExperiencePage;
