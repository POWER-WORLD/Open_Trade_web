"use client";

import { memo, useEffect, useRef, useState } from "react";

type CountdownTimerProps = {
  initialSeconds: number;
  onExpiry?: () => void;
};

export const CountdownTimer = memo(function CountdownTimer({ initialSeconds, onExpiry }: CountdownTimerProps) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const onExpiryRef = useRef(onExpiry);

  useEffect(() => {
    onExpiryRef.current = onExpiry;
  }, [onExpiry]);

  useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (seconds <= 0) {
      onExpiryRef.current?.();
      return;
    }

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpiryRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [seconds]);

  if (seconds <= 0) return null;

  return (
    <span className="font-semibold text-slate-500">
      Resend in {seconds}s
    </span>
  );
});

CountdownTimer.displayName = "CountdownTimer";
