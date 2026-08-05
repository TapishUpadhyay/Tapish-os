"use client";

import { Eyebrow } from "./MissionCard";

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <Eyebrow>today&apos;s progress</Eyebrow>
        <span className="font-mono text-sm font-bold text-text-secondary">
          {done}/{total}
        </span>
      </div>
      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{
            width: `${pct}%`,
            background:
              "linear-gradient(90deg, var(--builder), var(--scholar))",
          }}
        />
      </div>
      <p className="mt-2 text-xs font-semibold text-text-dim">{pct}% complete</p>
    </div>
  );
}
