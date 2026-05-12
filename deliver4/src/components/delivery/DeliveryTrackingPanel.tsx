"use client";

import { useState } from "react";
import { Map } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface DeliveryTrackingPanelProps {
  onSendLocation: (coords: { latitude: number; longitude: number; accuracy?: number }) => void;
  busy?: boolean;
}

export function DeliveryTrackingPanel({ onSendLocation, busy }: DeliveryTrackingPanelProps) {
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    if (!navigator.geolocation) {
      setError("Geolocation not available.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setError(null);
        onSendLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      () => {
        setError("Unable to fetch location.");
      }
    );
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Live tracking</p>
          <p className="mt-2 text-sm font-semibold text-slate-100">Send GPS updates</p>
        </div>
        <div className="rounded-2xl bg-[color:var(--color-ops-800)] p-2 text-slate-200">
          <Map className="h-4 w-4" />
        </div>
      </div>
      <p className="text-xs text-slate-400">
        Location signals keep dispatch updated. Map integration will be enabled next.
      </p>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
      <Button size="sm" variant="secondary" onClick={handleSend} disabled={busy}>
        {busy ? "Sending..." : "Send live location"}
      </Button>
    </Card>
  );
}
