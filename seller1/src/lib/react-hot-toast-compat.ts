import React from 'react';
import { Toaster as AppToaster } from '@/components/ui/toaster';
import { toast as appToast } from '@/components/ui/use-toast';

type ToastOptions = {
  title?: string;
  message?: string;
  variant?: string;
  duration?: number;
  [key: string]: any;
};

const activeToastMap = new Map<string, any>();

const normalizeMessage = (message: unknown) => {
  if (message === undefined || message === null) return '';
  if (typeof message === 'string') return message;
  return String(message);
};

const createToast = ({ message, variant = 'default', title, ...options }: ToastOptions = {}) => {
  const normalizedMessage = normalizeMessage(message);

  const handle = appToast({
    title: title || (variant === 'destructive' ? 'Error' : 'Notification'),
    description: normalizedMessage,
    variant,
    ...options
  });

  activeToastMap.set(handle.id, handle);
  return handle.id;
};

const baseToast = (message: unknown, options: ToastOptions = {}) => createToast({ message: normalizeMessage(message), ...options });

baseToast.success = (message: unknown, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    title: options.title || 'Success',
    ...options
  });

baseToast.error = (message: unknown, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    title: options.title || 'Error',
    variant: 'destructive',
    ...options
  });

baseToast.info = (message: unknown, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    title: options.title || 'Info',
    ...options
  });

baseToast.warning = (message: unknown, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    title: options.title || 'Warning',
    ...options
  });

baseToast.loading = (message: unknown, options: ToastOptions = {}) =>
  createToast({
    message: normalizeMessage(message),
    title: options.title || 'Loading',
    duration: Infinity,
    ...options
  });

baseToast.custom = (renderer: any, options: ToastOptions = {}) => {
  const content = typeof renderer === 'function' ? renderer({}) : renderer;
  return createToast({
    title: options.title || 'Notification',
    message: normalizeMessage(content),
    ...options
  });
};

baseToast.dismiss = (id?: string) => {
  if (id) {
    const handle = activeToastMap.get(id);
    if (handle?.dismiss) handle.dismiss();
    activeToastMap.delete(id);
    return;
  }

  activeToastMap.forEach((handle) => {
    if (handle?.dismiss) handle.dismiss();
  });
  activeToastMap.clear();
};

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
  } catch (err) {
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

export const Toaster = () => React.createElement(AppToaster);

export default toast;
