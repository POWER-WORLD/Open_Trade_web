"use client";

import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";

type OtpInputProps = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function OtpInput({ length = 6, value, onChange, disabled = false }: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(Array(length).fill(""));
  const inputRefs = useRef<HTMLInputElement[]>([]);

  // Synchronize internal state with external value changes
  useEffect(() => {
    const valDigits = value.split("").slice(0, length);
    const newDigits = Array(length).fill("");
    for (let i = 0; i < length; i++) {
      newDigits[i] = valDigits[i] || "";
    }
    setDigits(newDigits);
  }, [value, length]);

  const handleChange = (val: string, index: number) => {
    // Only accept numeric digits
    if (val && !/^\d$/.test(val)) return;

    const newDigits = [...digits];
    newDigits[index] = val;
    setDigits(newDigits);

    const newValue = newDigits.join("");
    onChange(newValue);

    // Auto-focus next input if a digit was typed
    if (val && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        // Move focus back and clear previous box
        inputRefs.current[index - 1]?.focus();
        const newDigits = [...digits];
        newDigits[index - 1] = "";
        setDigits(newDigits);
        onChange(newDigits.join(""));
      } else if (digits[index]) {
        // Clear current box value
        const newDigits = [...digits];
        newDigits[index] = "";
        setDigits(newDigits);
        onChange(newDigits.join(""));
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (disabled) return;

    const pasteData = e.clipboardData.getData("text").trim();
    if (!/^\d+$/.test(pasteData)) return; // Reject non-digit data

    const pasteDigits = pasteData.split("").slice(0, length);
    const newDigits = [...digits];

    for (let i = 0; i < length; i++) {
      if (pasteDigits[i]) {
        newDigits[i] = pasteDigits[i];
      }
    }

    setDigits(newDigits);
    const newValue = newDigits.join("");
    onChange(newValue);

    // Focus appropriate input box after paste
    const focusIndex = Math.min(pasteDigits.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-3">
      {Array(length)
        .fill(0)
        .map((_, index) => (
          <input
            key={index}
            ref={(el) => {
              if (el) inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={digits[index]}
            disabled={disabled}
            onChange={(e) => handleChange(e.target.value, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onPaste={handlePaste}
            className="h-12 w-10 sm:h-14 sm:w-12 text-center text-xl sm:text-2xl font-bold rounded-xl border border-slate-300 bg-slate-50 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
          />
        ))}
    </div>
  );
}
