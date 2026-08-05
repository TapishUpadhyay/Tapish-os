"use client";

import { useState } from "react";
import { Droplet, Flame, Footprints, Loader2, Moon, RefreshCw, Scale, Wifi, WifiOff } from "lucide-react";
import type { HealthEntry } from "@/types";
import { Eyebrow } from "./MissionCard";
import { cn } from "@/lib/utils";

export interface HealthConnectionStatus {
  connected: boolean;
  configured: boolean;
  message: string;
}

function Metric({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        style={{ background: `color-mix(in srgb, ${color} 25%, transparent)`, color }}
      >
        {icon}
      </span>
      <div>
        <p className="font-display text-base font-bold text-text-primary">{value}</p>
        <p className="text-[10px] font-bold uppercase tracking-wide text-text-dim">
          {label}
        </p>
      </div>
    </div>
  );
}

function ConnectionPill({
  status,
  checking,
  syncing,
  onSync,
}: {
  status: HealthConnectionStatus | null;
  checking: boolean;
  syncing: boolean;
  onSync: () => void;
}) {
  const connected = status?.connected ?? false;
  const color = connected ? "var(--success)" : status?.configured ? "var(--danger)" : "var(--text-dim)";
  const label = checking
    ? "checking…"
    : connected
      ? "Google Fit connected"
      : status?.configured
        ? "Google Fit not responding"
        : "Google Fit not set up";

  return (
    <div className="flex items-center gap-2">
      <span
        className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
        style={{ background: `color-mix(in srgb, ${color} 20%, transparent)`, color }}
        title={status?.message}
      >
        {checking ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : connected ? (
          <Wifi className="h-3 w-3" />
        ) : (
          <WifiOff className="h-3 w-3" />
        )}
        {label}
      </span>
      <button
        onClick={onSync}
        disabled={syncing || checking}
        title="Sync now from Google Fit"
        aria-label="Sync now"
        className="flex h-6 w-6 items-center justify-center rounded-full text-text-dim transition-colors hover:bg-surface-2 hover:text-text-primary disabled:opacity-40"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
      </button>
    </div>
  );
}

export function HealthStrip({
  health,
  connectionStatus,
  checkingConnection = false,
  onSyncNow,
}: {
  health: HealthEntry | null;
  connectionStatus?: HealthConnectionStatus | null;
  checkingConnection?: boolean;
  onSyncNow?: () => Promise<void>;
}) {
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    if (!onSyncNow || syncing) return;
    setSyncing(true);
    try {
      await onSyncNow();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Eyebrow>health</Eyebrow>
        <ConnectionPill
          status={connectionStatus ?? null}
          checking={checkingConnection}
          syncing={syncing}
          onSync={handleSync}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Metric
          icon={<Moon className="h-4 w-4" />}
          label="sleep"
          value={health?.sleepHours ? `${health.sleepHours}h` : "—"}
          color="var(--creator)"
        />
        <Metric
          icon={<Droplet className="h-4 w-4" />}
          label="water"
          value={health?.waterLiters ? `${health.waterLiters}L` : "—"}
          color="var(--scholar)"
        />
        <Metric
          icon={<Footprints className="h-4 w-4" />}
          label="steps"
          value={health?.steps ? health.steps.toLocaleString() : "—"}
          color="var(--athlete)"
        />
        <Metric
          icon={<Scale className="h-4 w-4" />}
          label="weight"
          value={health?.weightKg ? `${health.weightKg}kg` : "—"}
          color="var(--builder)"
        />
        <Metric
          icon={<Flame className="h-4 w-4" />}
          label="calories"
          value={health?.caloriesKcal ? `${Math.round(health.caloriesKcal)}` : "—"}
          color="var(--discipline)"
        />
      </div>
    </div>
  );
}
