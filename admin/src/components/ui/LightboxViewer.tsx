"use client";

import { useEffect, useRef } from 'react';
import Image from 'next/image';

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
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-w-4xl w-full max-h-[90vh] overflow-hidden rounded-2xl bg-white border border-zinc-200 shadow-2xl">
        <div className="relative w-full h-full">
          <button
            ref={closeButtonRef}
            aria-label="Close"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 text-zinc-700 bg-zinc-100 hover:bg-zinc-200 p-2 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-900"
          >
            ✕
          </button>
          <div className="w-full h-full flex items-center justify-center p-4">
            <Image
              src={images[initialIndex]}
              alt={`Preview ${initialIndex + 1}`}
              width={1200}
              height={900}
              unoptimized
              className="max-w-full max-h-[80vh] w-auto h-auto object-contain rounded-xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
