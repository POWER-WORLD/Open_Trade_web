import React from 'react';
import { AlertTriangle } from 'lucide-react';
import BaseModal from './BaseModal';
import { Button } from '@/components/ui/button';

export interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive';
  icon?: React.ComponentType<{ className?: string }>;
  iconColorClass?: string;
  submitting?: boolean;
  loading?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  icon: Icon = AlertTriangle,
  iconColorClass,
  submitting = false,
  loading = false,
}) => {
  const isBusy = submitting || loading;
  const resolvedIconColor =
    iconColorClass ||
    (variant === 'destructive'
      ? 'bg-rose-100 text-rose-700'
      : 'bg-amber-100 text-amber-700');

  const actions = (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={onClose}
        disabled={isBusy}
      >
        {cancelText}
      </Button>
      <Button
        type="button"
        variant={variant === 'destructive' ? 'destructive' : 'default'}
        onClick={onConfirm}
        disabled={isBusy}
      >
        {isBusy ? 'Processing...' : confirmText}
      </Button>
    </>
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={Icon}
      iconColorClass={resolvedIconColor}
      actions={actions}
      closeDisabled={isBusy}
    >
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
    </BaseModal>
  );
};

export default ConfirmationModal;
