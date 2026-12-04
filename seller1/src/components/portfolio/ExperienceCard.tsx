import React from 'react';
import { Experience } from '@/types/portfolio';
import { Briefcase, MapPin, Calendar, Edit2, Trash2 } from 'lucide-react';

interface ExperienceCardProps {
  exp: Experience;
  onEdit: (exp: Experience) => void;
  onDelete: (id: string) => void;
}

export const ExperienceCard: React.FC<ExperienceCardProps> = ({ exp, onEdit, onDelete }) => {
  const dateRangeStr = `${exp.startDate || 'N/A'} – ${
    exp.isCurrent ? 'Present' : exp.endDate || 'N/A'
  }`;

  return (
    <div className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">{exp.title}</h3>
              {exp.isCurrent && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Current Role
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-indigo-600 mt-0.5">{exp.company}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1 self-end sm:self-start">
          <button
            type="button"
            title="Edit Experience"
            aria-label={`Edit experience ${exp.title}`}
            onClick={() => onEdit(exp)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-primary transition-colors"
          >
            <Edit2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Delete Experience"
            aria-label={`Delete experience ${exp.title}`}
            onClick={() => onDelete(exp.id)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-destructive transition-colors"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Meta Pills (Dates, Employment Type, Location) */}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
        <span className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-100">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          {dateRangeStr}
        </span>

        <span className="rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-100 text-slate-700 font-semibold">
          {exp.employmentType}
        </span>

        {exp.location && (
          <span className="flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-100">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {exp.location}
          </span>
        )}
      </div>

      {/* Description */}
      {exp.description && (
        <p className="mt-4 text-xs leading-relaxed text-slate-600 whitespace-pre-line border-t border-slate-100 pt-3">
          {exp.description}
        </p>
      )}

      {/* Skills */}
      {exp.skills && exp.skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5 pt-2">
          {exp.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-700 border border-indigo-100"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
