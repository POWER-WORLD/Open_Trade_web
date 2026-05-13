"use client";

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type Toast = { id: string; title: string; description?: string; kind?: 'info'|'success'|'error' };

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
    (window as any).__PUSH_TOAST = push;
    return () => { (window as any).__PUSH_TOAST = undefined; };
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className={`px-4 py-2 rounded-lg shadow-md ${t.kind === 'success' ? 'bg-green-600' : t.kind === 'error' ? 'bg-red-600' : 'bg-slate-800' } text-white`}> 
            <div className="font-medium">{t.title}</div>
            {t.description && <div className="text-sm opacity-90">{t.description}</div>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
