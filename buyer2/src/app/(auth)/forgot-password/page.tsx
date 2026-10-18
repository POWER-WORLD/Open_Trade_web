"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { authApi } from "@/services/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      await authApi.forgotPassword({ email });
      setSuccess("If your email is registered, we have sent a verification code.");
      
      // Redirect to the OTP verification page
      setTimeout(() => {
        router.push(`/verify-otp?email=${encodeURIComponent(email)}&purpose=password_reset`);
      }, 1000);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Request failed. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
      <div className="rounded-2xl bg-dark-secondary p-4 text-white sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">Forgot Password</p>
        <h1 className="mt-2 text-2xl font-bold font-sans">Reset Your Password</h1>
        <p className="mt-1 text-sm text-slate-200">Enter your email and we&apos;ll send you a 6-digit OTP code to verify your identity.</p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Email address
          </label>
          <div className="relative">
            <i className="fa-regular fa-envelope pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/25"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <button
          type="submit"
          disabled={isLoading || !email}
          aria-busy={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-dark-bg" />}
          <span>{isLoading ? "Sending code..." : "Send Verification Code"}</span>
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm">
        <p className="text-slate-600">
          Remember your password?{" "}
          <Link href="/login" className="font-semibold text-primary hover:text-primary-dark">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
