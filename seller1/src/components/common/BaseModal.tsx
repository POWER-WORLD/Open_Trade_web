import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconColorClass?: string; // e.g. "bg-slate-900 text-white"
  children: React.ReactNode;
  actions?: React.ReactNode;
  maxWidthClass?: string; // e.g. "max-w-md", "max-w-lg"
}

export const BaseModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  icon: Icon,
  iconColorClass = 'bg-slate-900 text-white',
  children,
  actions,
  maxWidthClass = 'max-w-md',
}) => {
  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm transition-all duration-300">
      <div 
        className="fixed inset-0" 
        onClick={onClose}
        aria-hidden="true"
      />
      <div className={`relative w-full ${maxWidthClass} space-y-4 rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)] z-10 transition-transform duration-300 transform scale-100`}>
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          title="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3">
          {Icon && (
            <div className={`rounded-2xl p-3 shrink-0 ${iconColorClass}`}>
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="space-y-1 pr-6">
            <h3 className="text-lg font-semibold text-slate-900 leading-none">{title}</h3>
            {description && (
              <p className="text-sm text-slate-500 leading-normal">{description}</p>
            )}
          </div>
        </div>

        {/* Body Content */}
        <div className="py-2 text-sm text-slate-600">{children}</div>

        {/* Footer Actions */}
        {actions && (
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default BaseModal;
