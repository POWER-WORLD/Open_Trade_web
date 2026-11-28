/**
 * ResponseAlert — Unified system for accessible user feedback and notifications.
 *
 * Supports both standalone inline banners and floating global toast alerts
 * with WCAG 2.1 compliance (role="alert", aria-live assertive/polite, aria-atomic),
 * semantic icon status indicators, and smooth exit transitions.
 */
"use client";

import { memo, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { AppIcon } from "@/components/ui/AppIcon";

export type AlertVariant = "error" | "success" | "warning" | "info";

export type ResponseAlertProps = {
  message?: string | null;
  variant?: AlertVariant;
  className?: string;
  title?: string;
  inline?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
};

export type AlertToast = {
  id: string;
  message: string;
  variant: AlertVariant;
  title?: string;
};

const ALERT_VARIANTS: Record<
  AlertVariant,
  {
    container: string;
    icon: string;
    iconColor: string;
    accent: string;
    closeHover: string;
  }
> = {
  error: {
    container: "border-rose-200/80 bg-rose-50/95 text-rose-900",
    icon: "fa-solid fa-circle-exclamation",
    iconColor: "text-rose-600",
    accent: "from-rose-500 to-rose-400",
    closeHover: "hover:bg-rose-100/80 hover:text-rose-950",
  },
  success: {
    container: "border-emerald-200/80 bg-emerald-50/95 text-emerald-900",
    icon: "fa-solid fa-circle-check",
    iconColor: "text-emerald-600",
    accent: "from-emerald-500 to-emerald-400",
    closeHover: "hover:bg-emerald-100/80 hover:text-emerald-950",
  },
  warning: {
    container: "border-amber-200/80 bg-amber-50/95 text-amber-900",
    icon: "fa-solid fa-triangle-exclamation",
    iconColor: "text-amber-600",
    accent: "from-amber-500 to-amber-400",
    closeHover: "hover:bg-amber-100/80 hover:text-amber-950",
  },
  info: {
    container: "border-sky-200/80 bg-sky-50/95 text-sky-900",
    icon: "fa-solid fa-circle-info",
    iconColor: "text-sky-600",
    accent: "from-sky-500 to-cyan-400",
    closeHover: "hover:bg-sky-100/80 hover:text-sky-950",
  },
};

const TOAST_TTL_MS = 4500;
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

export const pushAlertToast = (toast: Omit<AlertToast, "id"> & { id?: string }) => {
  const id = toast.id || Math.random().toString(36).substring(2, 9);
  activeToasts = [...activeToasts.filter((t) => t.id !== id), { ...toast, id }].slice(-MAX_TOASTS);
  emitToasts();
  return id;
};

export const removeAlertToast = (id: string) => {
  const nextToasts = activeToasts.filter((toast) => toast.id !== id);
  if (nextToasts.length === activeToasts.length) return;
  activeToasts = nextToasts;
  emitToasts();
};

/**
 * InlineAlert — Render an accessible inline banner inside page forms or dialogs.
 */
export const InlineAlert = memo(function InlineAlert({
  message,
  variant = "info",
  className = "",
  title,
  dismissible = true,
  onDismiss,
}: ResponseAlertProps) {
  const [isDismissed, setIsDismissed] = useState(false);
  const [prevMessage, setPrevMessage] = useState(message);

  if (prevMessage !== message) {
    setPrevMessage(message);
    setIsDismissed(false);
  }

  if (!message || isDismissed) {
    return null;
  }

  const handleDismiss = () => {
    setIsDismissed(true);
    onDismiss?.();
  };

  const config = ALERT_VARIANTS[variant] || ALERT_VARIANTS.info;
  const isAssertive = variant === "error";

  return (
    <div
      role="alert"
      aria-live={isAssertive ? "assertive" : "polite"}
      aria-atomic="true"
      className={`animate-fadeIn relative flex items-start gap-3 rounded-2xl border p-3.5 sm:p-4 text-sm shadow-xs ${config.container} ${className}`}
    >
      <span
        className={`absolute inset-y-0 left-0 w-1.5 rounded-l-2xl bg-gradient-to-b ${config.accent}`}
        aria-hidden="true"
      />
      <span className="flex-shrink-0 mt-0.5">
        <AppIcon name={`${config.icon} text-base ${config.iconColor}`} aria-hidden="true" />
      </span>
      <div className="flex-1 min-w-0 pr-2">
        {title ? <p className="font-semibold text-slate-900 mb-0.5">{title}</p> : null}
        <p className="leading-relaxed break-words">{message}</p>
      </div>
      {dismissible ? (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss alert"
          className={`flex-shrink-0 -mr-1 -mt-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${config.closeHover}`}
        >
          <AppIcon name="xmark" className="text-xs" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
});

InlineAlert.displayName = "InlineAlert";

/**
 * ResponseAlert — Primary feedback component.
 * Renders inline when `className` or `inline={true}` is specified,
 * otherwise emits a floating toast to the global `ResponseAlertViewport`.
 */
export const ResponseAlert = memo(function ResponseAlert(props: ResponseAlertProps) {
  const { message, variant = "info", inline, className, title } = props;
  const isInline = inline === true || (inline === undefined && Boolean(className));
  const toastId = useId();

  useEffect(() => {
    if (isInline || !message) {
      removeAlertToast(toastId);
      return;
    }

    pushAlertToast({
      id: toastId,
      message,
      variant,
      title,
    });

    const timeoutId = window.setTimeout(() => {
      removeAlertToast(toastId);
    }, TOAST_TTL_MS);

    return () => {
      window.clearTimeout(timeoutId);
      removeAlertToast(toastId);
    };
  }, [isInline, message, toastId, variant, title]);

  if (isInline) {
    return <InlineAlert {...props} />;
  }

  return null;
});

ResponseAlert.displayName = "ResponseAlert";

/**
 * ResponseAlertViewport — Mounts in root layout to render queued toast notifications.
 */
export function ResponseAlertViewport() {
  const [toasts, setToasts] = useState<AlertToast[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  if (toasts.length === 0 || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <aside
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 top-3 z-[120] flex justify-center px-3 sm:top-4"
    >
      <div className="flex w-full max-w-xl flex-col gap-2.5 sm:gap-3">
        {toasts.map((toast) => {
          const config = ALERT_VARIANTS[toast.variant] || ALERT_VARIANTS.info;
          const isAssertive = toast.variant === "error";

          return (
            <div
              key={toast.id}
              role="alert"
              aria-live={isAssertive ? "assertive" : "polite"}
              aria-atomic="true"
              className={`animate-toastIn pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 pr-11 text-sm shadow-[0_20px_45px_-20px_rgba(15,23,42,0.4)] backdrop-blur-xl transition-all ${config.container}`}
            >
              <span
                className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${config.accent}`}
                aria-hidden="true"
              />

              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 mt-0.5">
                  <AppIcon name={`${config.icon} text-base ${config.iconColor}`} aria-hidden="true" />
                </span>
                <div className="flex-1 min-w-0 pr-1">
                  {toast.title ? (
                    <p className="font-semibold text-slate-900 mb-0.5">{toast.title}</p>
                  ) : null}
                  <span className="leading-relaxed break-words">{toast.message}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => removeAlertToast(toast.id)}
                aria-label="Dismiss alert"
                className={`absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${config.closeHover}`}
              >
                <AppIcon name="xmark" className="text-xs" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </aside>,
    document.body,
  );
}
