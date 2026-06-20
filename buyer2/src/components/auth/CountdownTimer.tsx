"use client";

import { useEffect, useState } from "react";

type CountdownTimerProps = {
  initialSeconds: number;
  onExpiry?: () => void;
};

export function CountdownTimer({ initialSeconds, onExpiry }: CountdownTimerProps) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    setSeconds(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (seconds <= 0) {
      if (onExpiry) onExpiry();
      return;
    }

    const timer = setInterval(() => {
      setSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [seconds, onExpiry]);

  if (seconds <= 0) return null;

  return (
    <span className="font-semibold text-slate-500">
      Resend in {seconds}s
    </span>
  );
}
