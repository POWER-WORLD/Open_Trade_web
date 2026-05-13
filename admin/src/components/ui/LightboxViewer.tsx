"use client";

import { useEffect, useRef } from 'react';

interface LightboxProps {
  images: string[];
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
}

export default function LightboxViewer({ images, initialIndex = 0, open, onClose }: LightboxProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!open) return;
      if (e.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-w-4xl w-full max-h-[90vh] overflow-hidden rounded-lg bg-slate-900 shadow-lg">
        <div className="relative w-full h-full">
          <button
            ref={closeButtonRef}
            aria-label="Close"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 text-slate-200 bg-slate-800/40 hover:bg-slate-800/60 p-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            ✕
          </button>
          <div className="w-full h-full flex items-center justify-center p-4">
            <img
              src={images[initialIndex]}
              alt={`Preview ${initialIndex + 1}`}
              className="max-w-full max-h-[80vh] object-contain rounded"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
