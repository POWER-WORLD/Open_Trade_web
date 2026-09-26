"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, type FormEvent, useEffect, useMemo, useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { authApi, buyerApi } from "@/services/api";
import { clearRedirectAfterLogin, consumeAuthNotice, getRedirectAfterLogin, setAuthData } from "@/services/auth";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageSkeleton />}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const redirectPath = useMemo(
    () => searchParams?.get("redirectAfterLogin") || searchParams?.get("redirect") || getRedirectAfterLogin() || "/",
    [searchParams],
  );

  useEffect(() => {
    if (searchParams?.get("deleted") === "1") {
      setInfo("Your account and all associated data have been permanently deleted from the database.");
      return;
    }

    const authNotice = consumeAuthNotice();

    if (authNotice) {
      setInfo(authNotice);
    }
  }, [searchParams]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await authApi.login({
        identifier,
        password,
      });

      setAuthData(response?.data?.token, response?.data?.user, response?.data?.refresh_token);

      await Promise.allSettled([
        buyerApi.getProfile(),
        buyerApi.getCart(),
        buyerApi.getWatchlist(),
        buyerApi.getAddresses(),
      ]);

      clearRedirectAfterLogin();
      router.replace(redirectPath);
      router.refresh();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Login failed. Please try again.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
      <div className="rounded-2xl bg-dark-secondary p-4 text-white sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">Buyer Login</p>
        <h1 className="mt-2 text-2xl font-bold">Welcome Back</h1>
        <p className="mt-1 text-sm text-slate-200">Sign in to continue shopping, tracking orders, and saving favorites.</p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="identifier" className="mb-1.5 block text-sm font-semibold text-slate-700">
            Email or phone
          </label>
          <div className="relative">
            <i className="fa-regular fa-envelope pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/25"
              placeholder="you@example.com or +15551234567"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs font-medium text-primary hover:text-primary-dark">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <i className="fa-solid fa-lock pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/25"
              placeholder="Enter your password"
            />
          </div>
        </div>

        <ResponseAlert message={info} variant="info" />
        <ResponseAlert message={error} variant="error" />

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "Signing in..." : "Sign in to openedtrade"}
        </button>
      </form>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          <i className="fa-brands fa-google text-red-500" />
          Google
        </button>
        <button type="button" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          <i className="fa-brands fa-apple" />
          Apple
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm">
        <p className="text-slate-600">
          New customer?{" "}
          <Link href="/signup" className="font-semibold text-primary hover:text-primary-dark">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}

function LoginPageSkeleton() {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
      <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 h-10 animate-pulse rounded-xl bg-slate-200" />
      <div className="mt-3 h-10 animate-pulse rounded-xl bg-slate-200" />
      <div className="mt-4 h-10 animate-pulse rounded-xl bg-slate-300" />
    </section>
  );
}