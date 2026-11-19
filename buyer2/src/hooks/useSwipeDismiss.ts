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

      // Ensure horizontal swipe is dominant over vertical scroll
      if (direction === "left") {
        if (deltaX < -threshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          onDismiss();
        }
      } else if (direction === "right") {
        if (deltaX > threshold && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
          onDismiss();
        }
      } else if (direction === "down") {
        if (deltaY > threshold && Math.abs(deltaY) > Math.abs(deltaX) * 1.2) {
          onDismiss();
        }
      }
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchend", handleTouchEnd);
    };
  }, [isOpen, onDismiss, targetRef, direction, threshold]);

  return targetRef;
}
