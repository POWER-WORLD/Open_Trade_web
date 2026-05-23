import React from 'react';

import { Toaster as AppToaster } from '@/components/ui/toaster';
import { toast as appToast } from '@/components/ui/use-toast';

type ToastVariant = 'default' | 'destructive' | 'success' | 'warning' | 'info';

type ToastOptions = {
  title?: React.ReactNode;
  message?: React.ReactNode;
  variant?: ToastVariant;
  duration?: number;
  [key: string]: any;
};

type ToastHandle = {
  id: string;
  dismiss: () => void;
  update: (props: Record<string, unknown>) => void;
};

type ToastApi = {
  (message?: React.ReactNode, options?: ToastOptions): string;
  success: (message?: React.ReactNode, options?: ToastOptions) => string;
  error: (message?: React.ReactNode, options?: ToastOptions) => string;
  info: (message?: React.ReactNode, options?: ToastOptions) => string;
  warning: (message?: React.ReactNode, options?: ToastOptions) => string;
  loading: (message?: React.ReactNode, options?: ToastOptions) => string;
  custom: (renderer: React.ReactNode | ((toast: unknown) => React.ReactNode), options?: ToastOptions) => string;
  dismiss: (id?: string) => void;
  remove: (id?: string) => void;
  dismissAll: () => void;
  removeAll: () => void;
  promise: (promiseOrFactory: any, messages?: any, options?: ToastOptions) => Promise<any>;
};

const defaultTitles: Record<ToastVariant, string> = {
  default: 'Notification',
  destructive: 'Error',
  success: 'Success',
  warning: 'Warning',
  info: 'Info'
};

const activeToastMap = new Map<string, ToastHandle>();

const normalizeMessage = (message: unknown): React.ReactNode => {
  if (message === null || message === undefined || typeof message === 'boolean') {
    return '';
  }

  if (typeof message === 'string' || typeof message === 'number') {
    return message;
  }

  if (Array.isArray(message)) {
    return message as React.ReactNode;
  }

  if (React.isValidElement(message)) {
    return message;
  }

  return String(message);
};

const createToast = ({ message, variant = 'default', title, ...options }: ToastOptions = {}) => {
  const handle = appToast({
    title: title ?? defaultTitles[variant],
    description: normalizeMessage(message),
    variant,
    ...options
  });

  activeToastMap.set(handle.id, handle as ToastHandle);
  return handle.id;
};

const baseToast = ((message?: React.ReactNode, options: ToastOptions = {}) =>
  createToast({ message: normalizeMessage(message), ...options })) as ToastApi;

baseToast.success = (message: React.ReactNode, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    ...options,
    title: options.title ?? defaultTitles.success,
    variant: 'success'
  });

baseToast.error = (message: React.ReactNode, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    ...options,
    title: options.title ?? defaultTitles.destructive,
    variant: 'destructive'
  });

baseToast.info = (message: React.ReactNode, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    ...options,
    title: options.title ?? defaultTitles.info,
    variant: 'info'
  });

baseToast.warning = (message: React.ReactNode, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    ...options,
    title: options.title ?? defaultTitles.warning,
    variant: 'warning'
  });

baseToast.loading = (message: React.ReactNode, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    ...options,
    title: options.title ?? 'Loading',
    duration: Infinity,
    variant: 'info'
  });

baseToast.custom = (renderer: React.ReactNode | ((toast: unknown) => React.ReactNode), options: ToastOptions = {}) => {
  const content = typeof renderer === 'function' ? renderer({}) : renderer;

  return createToast({
    ...options,
    title: options.title ?? defaultTitles.default,
    message: normalizeMessage(content),
    variant: options.variant ?? 'default'
  });
};

baseToast.dismiss = (id?: string) => {
  if (id) {
    const handle = activeToastMap.get(id);
    handle?.dismiss();
    activeToastMap.delete(id);
    return;
  }

  activeToastMap.forEach((handle) => {
    handle.dismiss();
  });
  activeToastMap.clear();
};

baseToast.remove = baseToast.dismiss;
baseToast.dismissAll = () => baseToast.dismiss();
baseToast.removeAll = () => baseToast.dismiss();

baseToast.promise = async (promiseOrFactory: any, { loading, success, error, ...options }: any = {}) => {
  const loadingId = baseToast.loading(loading || 'Loading...', options);

  try {
    const result =
      typeof promiseOrFactory === 'function'
        ? await promiseOrFactory()
        : await promiseOrFactory;

    baseToast.dismiss(loadingId);

    const successMessage =
      typeof success === 'function' ? success(result) : success || 'Completed successfully';
    baseToast.success(successMessage, options);

    return result;
  } catch (err: any) {
    baseToast.dismiss(loadingId);

    const errorMessage =
      typeof error === 'function'
        ? error(err)
        : error || err?.message || 'Something went wrong';

    baseToast.error(errorMessage, options);
    throw err;
  }
};

export const toast = baseToast;

export const Toaster = (_props: Record<string, unknown> = {}) => React.createElement(AppToaster);

export default toast;
