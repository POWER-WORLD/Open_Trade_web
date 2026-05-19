"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

type AlertVariant = "error" | "success" | "warning" | "info";

type ResponseAlertProps = {
  message?: string;
  variant?: AlertVariant;
  className?: string;
};

type AlertToast = {
  id: string;
  message: string;
  variant: AlertVariant;
};

const ALERT_VARIANTS: Record<AlertVariant, { container: string; icon: string; accent: string; closeHover: string }> = {
  error: {
    container: "border-rose-200/70 bg-rose-50/95 text-rose-900",
    icon: "fa-solid fa-circle-exclamation",
    accent: "from-rose-500 to-rose-400",
    closeHover: "hover:bg-rose-100",
  },
  success: {
    container: "border-emerald-200/70 bg-emerald-50/95 text-emerald-900",
    icon: "fa-solid fa-circle-check",
    accent: "from-emerald-500 to-emerald-400",
    closeHover: "hover:bg-emerald-100",
  },
  warning: {
    container: "border-amber-200/70 bg-amber-50/95 text-amber-900",
    icon: "fa-solid fa-triangle-exclamation",
    accent: "from-amber-500 to-amber-400",
    closeHover: "hover:bg-amber-100",
  },
  info: {
    container: "border-sky-200/70 bg-sky-50/95 text-sky-900",
    icon: "fa-solid fa-circle-info",
    accent: "from-sky-500 to-cyan-400",
    closeHover: "hover:bg-sky-100",
  },
};

const TOAST_TTL_MS = 4200;
const MAX_TOASTS = 5;

let activeToasts: AlertToast[] = [];
const toastListeners = new Set<(toasts: AlertToast[]) => void>();

const emitToasts = () => {
  toastListeners.forEach((listener) => listener(activeToasts));
};

const subscribeToasts = (listener: (toasts: AlertToast[]) => void) => {
  toastListeners.add(listener);
  listener(activeToasts);

  return () => {
    toastListeners.delete(listener);
  };
};

const upsertToast = (nextToast: AlertToast) => {
  activeToasts = [...activeToasts.filter((toast) => toast.id !== nextToast.id), nextToast].slice(-MAX_TOASTS);
  emitToasts();
};

const removeToast = (id: string) => {
  const nextToasts = activeToasts.filter((toast) => toast.id !== id);

  if (nextToasts.length === activeToasts.length) {
    return;
  }

  activeToasts = nextToasts;
  emitToasts();
};

export function ResponseAlert({ message, variant = "info" }: ResponseAlertProps) {
  const toastId = useId();

  useEffect(() => {
    if (!message) {
      removeToast(toastId);
      return;
    }

    upsertToast({
      id: toastId,
      message,
      variant,
    });

    const timeoutId = window.setTimeout(() => {
      removeToast(toastId);
    }, TOAST_TTL_MS);

    return () => {
      window.clearTimeout(timeoutId);
      removeToast(toastId);
    };
  }, [message, toastId, variant]);

  return null;
}

export function ResponseAlertViewport() {
  const [toasts, setToasts] = useState<AlertToast[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  if (toasts.length === 0 || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[120] flex justify-center px-3 sm:top-4">
      <div className="flex w-full max-w-2xl flex-col gap-2.5 sm:gap-3">
        {toasts.map((toast) => {
          const variantConfig = ALERT_VARIANTS[toast.variant];

          return (
            <div
              key={toast.id}
              role="alert"
              aria-live="polite"
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 pr-11 text-sm shadow-[0_20px_45px_-24px_rgba(15,23,42,0.55)] backdrop-blur-xl ${variantConfig.container}`}
            >
              <span className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${variantConfig.accent}`} aria-hidden="true" />

              <div className="flex items-start gap-2.5">
                <i className={`${variantConfig.icon} mt-0.5 text-sm`} aria-hidden="true" />
                <span className="pr-2 leading-relaxed">{toast.message}</span>
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss alert"
                className={`absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition ${variantConfig.closeHover}`}
              >
                <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}