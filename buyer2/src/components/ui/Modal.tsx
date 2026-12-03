"use client";

import { memo, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { AppIcon } from "@/components/ui/AppIcon";
import { useFocusTrap } from "@/hooks/useFocusTrap";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: ReactNode;
  footer?: ReactNode;
  showCloseButton?: boolean;
  bodyClassName?: string;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

const subscribeNoop = () => () => {};

/**
 * Accessible dialog modal primitive with focus trapping, Escape-key dismissal,
 * body scroll locking, and portal mounting.
 */
export const Modal = memo(function Modal({
  isOpen,
  onClose,
  title,
  description,
  maxWidthClass = "max-w-lg",
  children,
  footer,
  showCloseButton = true,
  bodyClassName = "p-5 sm:p-6",
  className = "",
  initialFocusRef,
  returnFocusRef,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  useFocusTrap<HTMLDivElement>({
    isOpen: isOpen && isHydrated,
    onClose,
    containerRef: dialogRef,
    initialFocusRef: initialFocusRef ?? (showCloseButton ? closeButtonRef : undefined),
    returnFocusRef,
    lockScroll: true,
    closeOnEscape: true,
  });

  if (!isOpen || !isHydrated || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl animate-fadeInUp focus:outline-none ${maxWidthClass} ${className}`.trim()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold tracking-tight text-slate-900">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-xs sm:text-sm text-slate-500">
                {description}
              </p>
            ) : null}
          </div>

          {showCloseButton ? (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors hover:bg-amber-100 hover:text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
            >
              <AppIcon name="xmark" className="text-sm" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className={`flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`.trim()}>
          {children}
        </div>

        {footer ? (
          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
});

Modal.displayName = "Modal";

export default Modal;
