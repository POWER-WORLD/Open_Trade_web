import React, { useState, useEffect } from 'react';
import { BaseModal } from '@/components/common/BaseModal';
import { Button } from '@/components/ui/button';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { WorkSample, WorkSampleInput } from '@/types/portfolio';
import { normalizeRequiredCategories, normalizeSubcategories } from '@/lib/taxonomy';
import { Upload, X, Plus, ExternalLink, Sparkles } from 'lucide-react';

interface WorkSampleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (sample: WorkSampleInput & { id?: string }) => Promise<void>;
  initialData?: WorkSample | null;
}

export const WorkSampleModal: React.FC<WorkSampleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData
}) => {
  const [formData, setFormData] = useState<WorkSampleInput>({
    title: '',
    description: '',
    categories: ['Software Development'],
    subcategories: [],
    clientName: '',
    completionDate: new Date().toISOString().split('T')[0],
    projectUrl: '',
    coverImage: '',
    galleryImages: [],
    tags: [],
    isFeatured: false
  });

  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        description: initialData.description || '',
        categories: normalizeRequiredCategories(initialData.categories, ['Software Development']),
        subcategories: normalizeSubcategories(initialData.subcategories),
        clientName: initialData.clientName || '',
        completionDate: initialData.completionDate || '',
        projectUrl: initialData.projectUrl || '',
        coverImage: initialData.coverImage || '',
        galleryImages: initialData.galleryImages || [],
        tags: initialData.tags || [],
        isFeatured: initialData.isFeatured || false
      });
    } else {
      setFormData({
        title: '',
        description: '',
        categories: ['Software Development'],
        subcategories: [],
        clientName: '',
        completionDate: new Date().toISOString().split('T')[0],
        projectUrl: '',
        coverImage: '',
        galleryImages: [],
        tags: [],
        isFeatured: false
      });
    }
    setError(null);
  }, [initialData, isOpen]);

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !formData.tags.includes(trimmed)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, trimmed] }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove)
    }));
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, coverImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Project title is required.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSave({
        ...formData,
        id: initialData?.id
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save work sample.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'Software Development',
    'UI/UX & Mobile App',
    'Financial Advisory',
    'Legal Services',
    'Digital Marketing',
    'Graphic Design & Branding',
    'Consulting',
    'Others'
  ];

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Work Sample' : 'Add New Work Sample'}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5 p-1">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Title */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Project / Sample Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Enterprise E-Commerce Platform Modernization"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Categories & Client */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Categories
            </label>
            <select
              value={formData.categories[0] || 'Software Development'}
              onChange={(e) => setFormData({ ...formData, categories: [e.target.value] })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Client / Company Name
            </label>
            <input
              type="text"
              placeholder="e.g. Acme Corporation"
              value={formData.clientName}
              onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Completion Date & Project URL */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Completion Date
            </label>
            <input
              type="date"
              value={formData.completionDate || ''}
              onChange={(e) => setFormData({ ...formData, completionDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Live Demo / Project Link
            </label>
            <div className="relative">
              <input
                type="url"
                placeholder="https://example.com/project"
                value={formData.projectUrl || ''}
                onChange={(e) => setFormData({ ...formData, projectUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-200 pl-3.5 pr-9 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <ExternalLink className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Cover Image Upload & URL */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Cover / Thumbnail Image
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              placeholder="Paste Image URL (https://...)"
              value={formData.coverImage || ''}
              onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
              className="w-full flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
              <Upload className="h-4 w-4 text-slate-500" />
              <span>Upload</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageFileChange} />
            </label>
          </div>
          {formData.coverImage && (
            <div className="relative mt-2 h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <img
                src={buildCloudinaryUrl(formData.coverImage, { width: 640 })}
                alt="Cover Preview"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/image_not_available.png';
                }}
              />
              <button
                type="button"
                aria-label="Remove cover image"
                onClick={() => setFormData({ ...formData, coverImage: '' })}
                className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white hover:bg-slate-900 transition-colors"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Tags */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Skills & Technologies Used
          </label>
          <div className="mb-2 flex gap-2">
            <input
              type="text"
              placeholder="Add tag (e.g. React, Docker)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {formData.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Project Description / Key Highlights
          </label>
          <textarea
            rows={3}
            placeholder="Describe the challenge, key features, and outcomes achieved..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Is Featured Toggle */}
        <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
          <input
            type="checkbox"
            id="isFeatured"
            checked={formData.isFeatured}
            onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="isFeatured" className="cursor-pointer text-sm font-medium text-slate-800 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-amber-500 fill-amber-400" />
            Feature this work sample on my public seller profile
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : initialData ? 'Update Sample' : 'Save Work Sample'}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
};
