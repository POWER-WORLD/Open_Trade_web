import type { Metadata } from "next";
import { Suspense } from "react";
import TrackPageContent from "@/components/auth/TrackPageContent";

export const metadata: Metadata = {
  title: "Track Application • Workforce Operations Console",
  description: "Check the real-time review and activation status of your onboarding application."
};

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20 text-slate-400">Loading tracking status...</div>}>
      <TrackPageContent />
    </Suspense>
  );
}
