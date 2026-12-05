import React from 'react';
import { buildCloudinaryUrl } from '@/services/cloudinary';
import { WorkSample } from '@/types/portfolio';
import { formatTaxonomyList } from '@/lib/taxonomy';
import { ExternalLink, Edit2, Trash2, Sparkles, Calendar, User } from 'lucide-react';

interface WorkSampleCardProps {
  sample: WorkSample;
  onEdit: (sample: WorkSample) => void;
  onDelete: (id: string) => void;
  onToggleFeatured?: (sample: WorkSample) => void;
}

export const WorkSampleCard: React.FC<WorkSampleCardProps> = ({
  sample,
  onEdit,
  onDelete,
  onToggleFeatured
}) => {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      {/* Image Banner */}
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {sample.coverImage ? (
          <img
            src={buildCloudinaryUrl(sample.coverImage, { width: 640 })}
            alt={sample.title}
            width={640}
            height={176}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/image_not_available.png';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 text-slate-400 font-semibold text-sm">
            No Image Provided
          </div>
        )}

        {/* Featured Badge */}
        {sample.isFeatured && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow-md">
            <Sparkles className="h-3 w-3 fill-white" /> Featured
          </span>
        )}

        {/* Categories Badge */}
        <span className="absolute right-3 top-3 rounded-lg bg-slate-900/70 backdrop-blur-md px-2.5 py-1 text-xs font-medium text-white">
          {formatTaxonomyList(sample.categories, 'General')}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
          {sample.title}
        </h3>

        {/* Meta info */}
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
          {sample.clientName && (
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-slate-400" /> {sample.clientName}
            </span>
          )}
          {sample.completionDate && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" /> {sample.completionDate}
            </span>
          )}
        </div>

        {/* Description */}
        <p className="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2">
          {sample.description || 'No description provided.'}
        </p>

        {/* Tags */}
        {sample.tags && sample.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {sample.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200"
              >
                {tag}
              </span>
            ))}
            {sample.tags.length > 4 && (
              <span className="text-[11px] font-medium text-slate-400">
                +{sample.tags.length - 4} more
              </span>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
          {sample.projectUrl ? (
            <a
              href={sample.projectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <span>View Live</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="text-xs text-slate-400">No URL</span>
          )}

          <div className="flex items-center gap-1">
            {onToggleFeatured && (
              <button
                type="button"
                title={sample.isFeatured ? 'Unfeature sample' : 'Feature sample'}
                aria-label={sample.isFeatured ? `Unfeature ${sample.title}` : `Feature ${sample.title}`}
                onClick={() => onToggleFeatured(sample)}
                className={`rounded-lg p-1.5 transition-colors ${
                  sample.isFeatured
                    ? 'text-amber-500 hover:bg-amber-50'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              title="Edit Work Sample"
              aria-label={`Edit work sample ${sample.title}`}
              onClick={() => onEdit(sample)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-primary transition-colors"
            >
              <Edit2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Delete Work Sample"
              aria-label={`Delete work sample ${sample.title}`}
              onClick={() => onDelete(sample.id)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-destructive transition-colors"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
