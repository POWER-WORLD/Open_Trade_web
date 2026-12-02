"use client";

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type Toast = { id: string; title: string; description?: string; kind?: 'info'|'success'|'error' };

declare global {
  interface Window {
    __PUSH_TOAST?: (toast: Toast) => void;
  }
}

const ToastContext = createContext<{ push: (t: Toast) => void }>({ push: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  function push(t: Toast) {
    setToasts(prev => [...prev, { ...t, id: String(Date.now()) }]);
    setTimeout(() => setToasts(prev => prev.slice(1)), 4000);
  }

  useEffect(() => {
    // expose a lightweight global push for pages not wrapped by the provider at higher level
    window.__PUSH_TOAST = push;
    return () => {
      window.__PUSH_TOAST = undefined;
    };
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className="px-4 py-3 rounded-xl shadow-lg border border-zinc-200 bg-zinc-900 text-white font-sans transition-all"> 
            <div className="font-semibold text-sm">{t.title}</div>
            {t.description && <div className="text-xs text-zinc-300 mt-0.5">{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
