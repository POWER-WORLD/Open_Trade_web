import React from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { inferSocialPlatformName, type SocialLinkItem } from '@/lib/socialLinks';

export interface SocialLinksEditorProps {
  label: string;
  helperText?: string;
  links: SocialLinkItem[];
  maxLinks: number;
  disabled?: boolean;
  errors?: Record<string, string>;
  errorPrefix: string;
  platformPlaceholder?: string;
  urlPlaceholder?: string;
  onChange: (nextLinks: SocialLinkItem[]) => void;
}

export const SocialLinksEditor: React.FC<SocialLinksEditorProps> = ({
  label,
  helperText,
  links,
  maxLinks,
  disabled = false,
  errors = {},
  errorPrefix,
  platformPlaceholder = 'Platform (e.g. LinkedIn, Instagram)',
  urlPlaceholder = 'https://...',
  onChange,
}) => {
  const handleAdd = () => {
    if (links.length >= maxLinks) return;
    onChange([...links, { name: '', url: '' }]);
  };

  const handleRemove = (index: number) => {
    const remaining = links.filter((_, idx) => idx !== index);
    onChange(remaining.length > 0 ? remaining : [{ name: '', url: '' }]);
  };

  const handleFieldChange = (index: number, field: keyof SocialLinkItem, value: string) => {
    onChange(
      links.map((link, idx) => {
        if (idx !== index) return link;
        if (field === 'url') {
          return {
            ...link,
            url: value,
            name: link.name || inferSocialPlatformName(value),
          };
        }
        return { ...link, [field]: value };
      })
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-sm font-semibold text-slate-800">{label}</label>
          {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAdd}
          disabled={links.length >= maxLinks || disabled}
          className="gap-1.5 rounded-xl"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Link ({links.length}/{maxLinks})
        </Button>
      </div>

      <div className="space-y-2.5">
        {links.map((link, index) => {
          const errorMessage = errors[`${errorPrefix}_${index}`];
          return (
            <div key={index} className="space-y-1">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="sm:w-1/3">
                  <FormInput
                    placeholder={platformPlaceholder}
                    value={link.name}
                    onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                    disabled={disabled}
                    aria-label={`${label} platform ${index + 1}`}
                  />
                </div>
                <div className="flex flex-1 gap-2">
                  <div className="flex-1">
                    <FormInput
                      placeholder={urlPlaceholder}
                      value={link.url}
                      onChange={(e) => handleFieldChange(index, 'url', e.target.value)}
                      disabled={disabled}
                      aria-label={`${label} URL ${index + 1}`}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemove(index)}
                    disabled={disabled}
                    aria-label={`Remove social link ${index + 1}`}
                    className="h-10 shrink-0 rounded-xl px-3 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              {errorMessage && (
                <p className="flex items-center gap-1 text-xs text-rose-600" role="alert">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {errorMessage}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SocialLinksEditor;

