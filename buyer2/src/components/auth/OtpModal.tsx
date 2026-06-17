"use client";

import { type FormEvent, useEffect, useState } from "react";
import { ResponseAlert } from "@/components/ui/ResponseAlert";

type OtpModalProps = {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  isVerifying: boolean;
  mode: "signup" | "email-update";
};

export function OtpModal({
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
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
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
  };

  const handleResend = async () => {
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
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 transform scale-100 transition-all duration-300">
        <button
          onClick={onClose}
          disabled={isVerifying}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition"
        >
          <i className="fa-solid fa-xmark text-sm" />
        </button>

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
            <i className="fa-regular fa-envelope-open text-2xl" />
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
          <div>
            <label htmlFor="otp-input" className="sr-only">
              Verification Code
            </label>
            <input
              id="otp-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              required
              disabled={isVerifying}
              className="w-full text-center tracking-[0.5em] text-2xl font-bold rounded-2xl border border-slate-300 bg-slate-50 py-3.5 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15"
            />
          </div>

          <ResponseAlert message={error} variant="error" />
          <ResponseAlert message={success} variant="success" />

          <button
            type="submit"
            disabled={isVerifying || otp.length !== 6}
            className="w-full rounded-2xl bg-primary py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isVerifying ? (
              <>
                <i className="fa-solid fa-circle-notch animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify Code"
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-sm border-t border-slate-200 pt-4">
          <p className="text-slate-600">
            Didn't receive the code?{" "}
            {timer > 0 ? (
              <span className="font-semibold text-slate-500">
                Resend in {timer}s
              </span>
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
}
