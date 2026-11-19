"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE_ELEMENTS_SELECTOR = [
  'a[href]',
  'area[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]',
].join(", ");

export interface UseFocusTrapOptions<T extends HTMLElement = HTMLElement> {
  isOpen: boolean;
  onClose?: () => void;
  containerRef?: React.RefObject<T | null>;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  lockScroll?: boolean;
  closeOnEscape?: boolean;
}

/**
 * Custom hook to trap keyboard focus within a modal/drawer element,
 * handle Escape key dismissal, body scroll locking, and restore focus to trigger.
 */
export function useFocusTrap<T extends HTMLElement = HTMLElement>({
  isOpen,
  onClose,
  containerRef: externalContainerRef,
  initialFocusRef,
  returnFocusRef,
  lockScroll = true,
  closeOnEscape = true,
}: UseFocusTrapOptions<T>) {
  const internalContainerRef = useRef<T | null>(null);
  const targetRef = externalContainerRef ?? internalContainerRef;
  const triggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep a stable ref for onClose to avoid re-binding focus trap on inline callback changes
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !isOpen) {
      return;
    }

    const currentReturnEl = returnFocusRef?.current ?? null;

    // Capture the trigger element that was active before opening
    if (currentReturnEl) {
      triggerRef.current = currentReturnEl;
    } else if (document.activeElement instanceof HTMLElement) {
      triggerRef.current = document.activeElement;
    }

    // Body scroll lock
    const previousOverflow = document.body.style.overflow;
    const previousTouchAction = document.body.style.touchAction;

    if (lockScroll) {
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
    }

    const container = targetRef.current;
    if (container) {
      // Find focusable elements
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el.getAttribute("tabindex") === "0");

      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (event.key !== "Tab" || !targetRef.current) {
        return;
      }

      const focusableEls = Array.from(
        targetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
      ).filter((el) => el.offsetParent !== null && !el.hasAttribute("disabled"));

      if (focusableEls.length === 0) {
        event.preventDefault();
        return;
      }

      const firstEl = focusableEls[0];
      const lastEl = focusableEls[focusableEls.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === firstEl || document.activeElement === targetRef.current) {
          event.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          event.preventDefault();
          firstEl.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      if (lockScroll) {
        document.body.style.overflow = previousOverflow;
        document.body.style.touchAction = previousTouchAction;
      }

      // Cancel any pending focus restoration timeout before scheduling a new one
      if (restoreFocusTimeoutRef.current !== null) {
        clearTimeout(restoreFocusTimeoutRef.current);
        restoreFocusTimeoutRef.current = null;
      }

      // Restore focus to trigger element
      const elementToFocus = currentReturnEl ?? triggerRef.current;
      if (elementToFocus && typeof elementToFocus.focus === "function") {
        restoreFocusTimeoutRef.current = setTimeout(() => {
          elementToFocus.focus();
          restoreFocusTimeoutRef.current = null;
        }, 10);
      }
    };
  }, [isOpen, targetRef, initialFocusRef, returnFocusRef, lockScroll, closeOnEscape]);

  return targetRef;
}
