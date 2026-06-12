import React from 'react';
import { AlertTriangle } from 'lucide-react';
import BaseModal from './BaseModal';
import { Button } from '@/components/ui/button';

const ButtonAny: any = Button as any;

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  icon?: React.ComponentType<{ className?: string }>;
  iconColorClass?: string;
  submitting?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  icon: Icon = AlertTriangle,
  iconColorClass = 'bg-amber-100 text-amber-600',
  submitting = false,
}) => {
  const actions = (
    <>
      <button
        type="button"
        onClick={onClose}
        disabled={submitting}
        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
      >
        {cancelText}
      </button>
      <ButtonAny
        type="button"
        onClick={onConfirm}
        disabled={submitting}
        className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition-colors disabled:opacity-50"
      >
        {submitting ? 'Processing...' : confirmText}
      </ButtonAny>
    </>
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={Icon}
      iconColorClass={iconColorClass}
      actions={actions}
    >
      <p className="text-slate-600 text-sm leading-relaxed">{message}</p>
    </BaseModal>
  );
};

export default ConfirmationModal;
