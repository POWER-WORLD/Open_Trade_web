"use client";

import { useEffect, useRef } from "react";

export interface UseSwipeDismissOptions<T extends HTMLElement = HTMLElement> {
  isOpen: boolean;
  onDismiss: () => void;
  elementRef?: React.RefObject<T | null>;
  direction?: "left" | "right" | "down";
  threshold?: number;
}

/**
 * Custom hook to detect swipe gestures on mobile drawers / panels to dismiss them.
 * Tracks touchstart, touchend, and touchcancel with guaranteed cleanup on unmount.
 */
export function useSwipeDismiss<T extends HTMLElement = HTMLElement>({
  isOpen,
  onDismiss,
  elementRef: externalElementRef,
  direction = "left",
  threshold = 60,
}: UseSwipeDismissOptions<T>) {
  const internalElementRef = useRef<T | null>(null);
  const targetRef = externalElementRef ?? internalElementRef;
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Keep a stable ref for onDismiss to avoid re-binding touch listeners on every render
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!isOpen) {
      touchStartRef.current = null;
      return;
    }

    const element = targetRef.current;
    if (!element) {
      return;
    }

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) {
        touchStartRef.current = { x: touch.clientX, y: touch.clientY };
      }
    };

    const handleTouchCancel = () => {
      touchStartRef.current = null;
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (!touchStartRef.current) {
        return;
      }

      const touch = event.changedTouches[0];
      if (!touch) {
        touchStartRef.current = null;
        return;
      }

      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      touchStartRef.current = null;

      // Ensure dominant axis movement matches configured swipe direction
      if (direction === "left") {
        if (deltaX < -threshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          onDismissRef.current?.();
        }
      } else if (direction === "right") {
        if (deltaX > threshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          onDismissRef.current?.();
        }
      } else if (direction === "down") {
        if (deltaY > threshold && Math.abs(deltaY) > Math.abs(deltaX) * 1.2) {
          onDismissRef.current?.();
        }
      }
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchend", handleTouchEnd, { passive: true });
    element.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      touchStartRef.current = null;
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [isOpen, targetRef, direction, threshold]);

  return targetRef;
}
