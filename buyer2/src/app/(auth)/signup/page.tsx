"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { authApi } from "@/services/api";
import { OtpModal } from "@/components/auth/OtpModal";
import { AppIcon } from "@/components/ui/AppIcon";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // OTP Modal states
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept terms and privacy policy to continue.");
      return;
    }

    setIsLoading(true);

    try {
      // Send OTP first before creating account
      await authApi.sendSignupOtp({
        buyer_email: email,
        buyer_phone_number: phone,
      });
      setIsOtpModalOpen(true);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Signup failed. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (otpCode: string) => {
    setIsVerifyingOtp(true);
    try {
      await authApi.signup({
        buyer_full_name: fullName,
        buyer_email: email,
        buyer_phone_number: phone,
        password,
        buyer_email_otp: otpCode,
      });
      
      setIsOtpModalOpen(false);
      setSuccess("Account created successfully. Redirecting to login...");
      setTimeout(() => {
        router.push("/login?registered=1");
      }, 700);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "OTP verification failed.";
      throw new Error(message);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    await authApi.sendSignupOtp({
      buyer_email: email,
      buyer_phone_number: phone,
    });
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
      <div className="rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-4 text-slate-950 sm:p-5 shadow-xs">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900">New Buyer Account</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950">Create Your OpenedTrade Profile</h1>
        <p className="mt-1 text-sm font-medium text-slate-900">Set up your buyer account to track orders, save shops, and unlock personalized deals.</p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Full name
          </label>
          <div className="relative">
            <AppIcon name="user" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
              placeholder="Jane Doe"
            />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Email address
          </label>
          <div className="relative">
            <AppIcon name="envelope" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Phone number
          </label>
          <div className="relative">
            <AppIcon name="phone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
              placeholder="+15551234567"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <AppIcon name="lock" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
                placeholder="Create"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Confirm
            </label>
            <div className="relative">
              <AppIcon name="shield" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-200"
                placeholder="Repeat"
              />
            </div>
          </div>
        </div>

        <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded accent-primary"
          />
          <span>
            I agree to OpenedTrade terms and privacy policy, and I want updates about new deals and marketplace offers.
          </span>
        </label>

        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-95 shadow-sm disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
          <span>{isLoading ? "Creating account..." : "Create Buyer Account"}</span>
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm">
        <p className="text-slate-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-amber-600 hover:text-amber-700">
            Sign in
          </Link>
        </p>
      </div>

      <OtpModal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        email={email}
        onVerify={handleVerifyOtp}
        onResend={handleResendOtp}
        isVerifying={isVerifyingOtp}
        mode="signup"
      />
    </section>
  );
}