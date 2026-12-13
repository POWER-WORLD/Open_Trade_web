'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { ConfirmationModal } from '@/components/common/ConfirmationModal';
import {
  getPortfolioData,
  saveWorkSample,
  deleteWorkSample
} from '@/services/portfolioService';
import { WorkSample, WorkSampleInput } from '@/types/portfolio';
import { normalizeTaxonomyValues } from '@/lib/taxonomy';
import { WorkSampleCard } from '@/components/portfolio/WorkSampleCard';
import { WorkSampleModal } from '@/components/portfolio/WorkSampleModal';
import { Plus, Search, Filter, FolderOpen, Sparkles } from 'lucide-react';

const PortfolioSamplesPage: React.FC = () => {
  const { token } = useAuth() as any;

  const [samples, setSamples] = useState<WorkSample[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoriesFilter, setCategoriesFilter] = useState('all');
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'featured' | 'standard'>('all');

  // Modal & Edit State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSample, setEditingSample] = useState<WorkSample | null>(null);

  // Delete State
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string }>({
    isOpen: false,
    id: ''
  });

  const loadSamples = async () => {
    setLoading(true);
    try {
      const data = await getPortfolioData(token);
      setSamples(data.workSamples || []);
    } catch (e) {
      console.error('Failed to load work samples:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSamples();
  }, [token]);

  const handleSaveSample = async (input: WorkSampleInput & { id?: string }) => {
    await saveWorkSample(input, token);
    await loadSamples();
  };

  const handleToggleFeatured = async (sample: WorkSample) => {
    await saveWorkSample({ ...sample, isFeatured: !sample.isFeatured }, token);
    await loadSamples();
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirm.id) {
      await deleteWorkSample(deleteConfirm.id, token);
      setDeleteConfirm({ isOpen: false, id: '' });
      await loadSamples();
    }
  };

  // Categories list derived dynamically
  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    samples.forEach((s) => normalizeTaxonomyValues(s.categories).forEach((cat) => set.add(cat)));
    return ['all', ...Array.from(set)];
  }, [samples]);

  // Filtered samples
  const filteredSamples = useMemo(() => {
    return samples.filter((sample) => {
      const matchesSearch =
        !searchQuery.trim() ||
        sample.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sample.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (sample.clientName && sample.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        sample.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategories =
        categoriesFilter === 'all' || normalizeTaxonomyValues(sample.categories).includes(categoriesFilter);

      const matchesFeatured =
        featuredFilter === 'all' ||
        (featuredFilter === 'featured' && sample.isFeatured) ||
        (featuredFilter === 'standard' && !sample.isFeatured);

      return matchesSearch && matchesCategories && matchesFeatured;
    });
  }, [samples, searchQuery, categoriesFilter, featuredFilter]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title="Work Samples & Portfolio"
        subtitle="Manage and organize case studies, projects, and work samples showcasing your expertise."
        variant="gradient"
        onRefresh={loadSamples}
        isRefreshing={loading}
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingSample(null);
              setIsModalOpen(true);
            }}
            className="gap-1.5 rounded-xl"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Work Sample
          </Button>
        }
      />

      {/* Search & Filters Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, tags, client, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Categories & Featured Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Filter className="h-4 w-4 text-slate-400" /> Categories:
          </div>
          <select
            value={categoriesFilter}
            onChange={(e) => setCategoriesFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={featuredFilter}
            onChange={(e) => setFeaturedFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="featured">Featured Only</option>
            <option value="standard">Standard Only</option>
          </select>
        </div>
      </div>

      {/* Work Samples Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 font-medium">Loading work samples...</div>
      ) : filteredSamples.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-16 text-center shadow-sm">
          <FolderOpen className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">No Work Samples Found</h3>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery || categoriesFilter !== 'all' || featuredFilter !== 'all'
              ? 'Try adjusting your search terms or filters.'
              : 'Add your first project sample to highlight your services to prospective clients.'}
          </p>
          <button
            onClick={() => {
              setEditingSample(null);
              setIsModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" /> Add Work Sample
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSamples.map((sample) => (
            <WorkSampleCard
              key={sample.id}
              sample={sample}
              onEdit={(s) => {
                setEditingSample(s);
                setIsModalOpen(true);
              }}
              onDelete={(id) => setDeleteConfirm({ isOpen: true, id })}
              onToggleFeatured={handleToggleFeatured}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <WorkSampleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSample}
        initialData={editingSample}
      />

      <ConfirmationModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Work Sample"
        message="Are you sure you want to delete this work sample? This action cannot be undone."
        confirmText="Delete"
        iconColorClass="bg-red-100 text-red-600"
      />
    </div>
  );
};

export default PortfolioSamplesPage;
