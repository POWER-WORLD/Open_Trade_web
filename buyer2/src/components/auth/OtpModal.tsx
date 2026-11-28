"use client";

import { memo, useCallback, useEffect, useState, type FormEvent } from "react";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { OtpInput } from "./OtpInput";
import { CountdownTimer } from "./CountdownTimer";
import { AppIcon } from "@/components/ui/AppIcon";

type OtpModalProps = {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  isVerifying: boolean;
  mode: "signup" | "email-update";
};

export const OtpModal = memo(function OtpModal({
  isOpen,
  onClose,
  email,
  onVerify,
  onResend,
  isVerifying,
  mode,
}: OtpModalProps) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(60);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setOtp("");
    setError("");
    setSuccess("");
    setTimer(60);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isVerifying) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isVerifying, onClose]);

  const handleSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (otp.length !== 6 || !/^\d+$/.test(otp)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    try {
      await onVerify(otp);
      setSuccess("Verification successful!");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Verification failed. Please try again.";
      setError(message);
    }
  }, [onVerify, otp]);

  const handleResend = useCallback(async () => {
    if (timer > 0 || isResending) return;
    setError("");
    setSuccess("");
    setIsResending(true);
    try {
      await onResend();
      setSuccess("A new verification code has been sent.");
      setTimer(60);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to resend code. Please try again.";
      setError(message);
    } finally {
      setIsResending(false);
    }
  }, [isResending, onResend, timer]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 transform scale-100 transition-all duration-300">
        <button
          onClick={onClose}
          disabled={isVerifying}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition"
        >
          <AppIcon name="xmark" className="text-sm" />
        </button>

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
            <AppIcon name="envelope-open" className="text-2xl" />
          </div>

          <h3 className="text-xl font-bold text-slate-900">
            {mode === "signup" ? "Verify Your Email" : "Confirm Email Address"}
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            We sent a 6-digit verification code to
          </p>
          <p className="font-semibold text-slate-800 text-sm mt-0.5">{email}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="py-2">
            <OtpInput
              value={otp}
              onChange={setOtp}
              disabled={isVerifying}
            />
          </div>

          <ResponseAlert message={error} variant="error" />
          <ResponseAlert message={success} variant="success" />

          <button
            type="submit"
            disabled={isVerifying || otp.length !== 6}
            className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 shadow-xs disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isVerifying ? (
              <>
                <AppIcon name="circle-notch" className="animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify Code"
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm border-t border-slate-200 pt-4">
          <p className="text-slate-600">
            Didn&apos;t receive the code?{" "}
            {timer > 0 ? (
              <CountdownTimer
                initialSeconds={timer}
                onExpiry={() => setTimer(0)}
              />
            ) : (
              <button
                onClick={handleResend}
                disabled={isResending || isVerifying}
                className="font-bold text-primary hover:text-primary-dark hover:underline disabled:opacity-50"
              >
                Resend Code
              </button>
            )}
          </p>
        </div>
      </div>
    </div>
  );
});

OtpModal.displayName = "OtpModal";
