"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, type FormEvent, useEffect, useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { authApi } from "@/services/api";
import { OtpInput } from "@/components/auth/OtpInput";
import { CountdownTimer } from "@/components/auth/CountdownTimer";
import { AppIcon } from "@/components/ui/AppIcon";

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<VerifyOtpSkeleton />}>
      <VerifyOtpPageContent />
    </Suspense>
  );
}

function VerifyOtpPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const email = searchParams?.get("email") || "";
  const purpose = (searchParams?.get("purpose") || "signup") as "signup" | "login" | "password_reset" | "email_change";

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [isResending, setIsResending] = useState(false);

  // States for password reset flow (after verification succeeds)
  const [isVerified, setIsVerified] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!email) {
      setError("Missing email address parameter.");
    }
  }, [email]);

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!otp || otp.length !== 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      await authApi.verifyOtp({
        email,
        otp,
        purpose,
      });

      if (purpose === "password_reset") {
        setSuccess("OTP verified successfully. Please enter your new password below.");
        setIsVerified(true);
      } else {
        setSuccess("Verification successful! Redirecting to login...");
        setTimeout(() => {
          router.push("/login?verified=1");
        }, 1200);
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Verification failed.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      await authApi.resetPassword({
        email,
        otp,
        password,
      });

      setSuccess("Password reset successful! Redirecting to login...");
      setTimeout(() => {
        router.push("/login?reset=1");
      }, 1200);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Password reset failed.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0 || isResending) return;
    setError("");
    setSuccess("");
    setIsResending(true);

    try {
      await authApi.resendOtp({
        email,
        purpose,
      });
      setSuccess("A new verification code has been sent.");
      setTimer(60);
      setOtp("");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Failed to resend code.";
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  // Render Password Reset Form if OTP has been verified
  if (isVerified && purpose === "password_reset") {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
        <div className="rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-4 text-slate-950 sm:p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">Reset Password</p>
          <h1 className="mt-2 text-2xl font-bold font-sans text-slate-950">Set New Password</h1>
          <p className="mt-1 text-sm font-medium text-slate-900">Your identity is verified. Choose a strong password to protect your account.</p>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleResetPassword}>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              New Password
            </label>
            <div className="relative">
              <AppIcon name="lock" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
                placeholder="Create secure password"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Confirm Password
            </label>
            <div className="relative">
              <AppIcon name="shield" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
                placeholder="Repeat password"
              />
            </div>
          </div>

          <ResponseAlert message={error} variant="error" />
          <ResponseAlert message={success} variant="success" />

          <button
            type="submit"
            disabled={isLoading || !password || !confirmPassword}
            aria-busy={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-sm disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isLoading ? "Saving password..." : "Reset Password"}</span>
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
      <div className="rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-4 text-slate-950 sm:p-5 shadow-xs">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">Email Verification</p>
        <h1 className="mt-2 text-2xl font-bold font-sans text-slate-950">Verify Your Account</h1>
        <p className="mt-1 text-sm font-medium text-slate-900">
          Enter the 6-digit OTP code sent to your email address:
        </p>
        <p className="mt-2 inline-block rounded-lg bg-slate-950/15 px-2.5 py-0.5 font-semibold text-slate-950 break-all text-sm">
          {email || "No email specified"}
        </p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleVerifyOtp}>
        <div className="py-4">
          <OtpInput
            value={otp}
            onChange={setOtp}
            disabled={isLoading}
          />
        </div>

        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <button
          type="submit"
          disabled={isLoading || otp.length !== 6 || !email}
          aria-busy={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-sm disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
          <span>{isLoading ? "Verifying..." : "Verify Code"}</span>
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
              disabled={isResending || isLoading || !email}
              aria-busy={isResending}
              className="inline-flex items-center gap-1.5 font-bold text-amber-600 hover:text-amber-700 hover:underline disabled:opacity-50"
            >
              {isResending && <CircularSpinner sizeClass="h-3 w-3" colorClass="border-primary" />}
              <span>{isResending ? "Resending..." : "Resend Code"}</span>
            </button>
          )}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
        <Link href="/login" className="font-semibold text-slate-500 hover:text-slate-700">
          Back to login
        </Link>
      </div>
    </section>
  );
}

function VerifyOtpSkeleton() {
  return (
    <div className="h-[360px] w-full rounded-3xl border border-slate-200/60 bg-slate-100/80 animate-pulse shadow-xl" />
  );
}
