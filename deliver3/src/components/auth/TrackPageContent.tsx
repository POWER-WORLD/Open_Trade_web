"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, Activity, ArrowRight, X, Loader2 } from "lucide-react";

import ApplicationStatusCard from "@/components/application/ApplicationStatusCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { trackApplicationStatus } from "@/services/applications";
import type { ApplicationStatusResult } from "@/types/application";

const APPLICATION_NUMBER_PATTERN = /^(DLV-|EXE-)?APP-/i;

export default function TrackPageContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";

  const [trackingValue, setTrackingValue] = useState(initialRef);
  const [loading, setLoading] = useState(Boolean(initialRef));
  const [statusResult, setStatusResult] = useState<ApplicationStatusResult | null>(null);
  const [hasSearched, setHasSearched] = useState(Boolean(initialRef));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  const runTracking = useCallback(async (value: string, signal?: AbortSignal) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setErrorMessage("Please enter an Application Number, phone number, or email address.");
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setHasSearched(true);

    try {
      const isAppNumber = APPLICATION_NUMBER_PATTERN.test(trimmed);
      const result = await trackApplicationStatus(
        {
          applicationNumber: isAppNumber ? trimmed : undefined,
          identifier: isAppNumber ? undefined : trimmed,
        },
        signal
      );
      if (!signal?.aborted) {
        setStatusResult(result);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message = err instanceof Error ? err.message : "Application not found or lookup failed.";
      setErrorMessage(message);
      setStatusResult(null);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!initialRef) {
      return;
    }
    const controller = new AbortController();
    const trimmed = initialRef.trim();
    const isAppNumber = APPLICATION_NUMBER_PATTERN.test(trimmed);

    trackApplicationStatus(
      {
        applicationNumber: isAppNumber ? trimmed : undefined,
        identifier: isAppNumber ? undefined : trimmed,
      },
      controller.signal
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setStatusResult(result);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        const message = err instanceof Error ? err.message : "Application not found or lookup failed.";
        setErrorMessage(message);
        setStatusResult(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [initialRef]);

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort();
    };
  }, []);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    void runTracking(trackingValue, controller.signal);
  }

  return (
    <div className="mx-auto w-full max-w-4xl py-4 sm:py-8 space-y-8">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 shadow-xs">
          <Activity className="h-3.5 w-3.5 text-amber-600" />
          <span>Real-time Status Tracking</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Application Verification Status
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          Check the progress of your onboarding review and retrieve your employee console credentials upon approval.
        </p>
      </div>

      {/* Lookup Card */}
      <Card className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Application Identifier
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                value={trackingValue}
                onChange={(e) => {
                  setTrackingValue(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="e.g. APP-2026-1001 or +91 9876543210 or email@example.com"
                className="w-full rounded-2xl border border-slate-300 bg-white py-3.5 pl-11 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
              {trackingValue && (
                <button
                  type="button"
                  onClick={() => setTrackingValue("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="sm:min-w-[150px] py-3.5 text-sm font-bold bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 rounded-2xl shadow-sm"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-slate-950" />
                  <span>Checking...</span>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <span>Track Status</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </div>
        </form>

        {errorMessage && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
            {errorMessage}
          </div>
        )}
      </Card>

      {/* Results Section */}
      {statusResult ? (
        <div className="space-y-4">
          <ApplicationStatusCard result={statusResult} />

          {statusResult.status === "approved" && statusResult.employeeId && (
            <div className="flex justify-center pt-2">
              <Link
                href={
                  statusResult.role === "service-executor"
                    ? "/login?portal=service-executor"
                    : "/login?portal=delivery-agent"
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-8 py-4 text-sm font-bold text-slate-950 shadow-sm hover:brightness-105 transition-all"
              >
                <span>Proceed to Employee Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      ) : hasSearched && !loading && !errorMessage ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-600">
          <p className="text-sm font-medium">No application found matching the given reference.</p>
          <p className="mt-1 text-xs text-slate-400">Please verify your Application Number or registered phone number.</p>
        </div>
      ) : null}

      {/* Secondary Assistance Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-200">
        <div>
          <span>Need to submit a fresh application? </span>
          <Link href="/register" className="font-bold text-amber-600 underline underline-offset-4 hover:text-amber-700">
            Apply to Join Fleet &rarr;
          </Link>
        </div>
        <div>
          <span>Already verified? </span>
          <Link href="/login" className="font-semibold text-slate-700 hover:text-slate-900">
            Go to Console Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
