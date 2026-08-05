"use client";

import { Dumbbell } from "lucide-react";
import type { FitnessEntry, Workout } from "@/types";
import { Eyebrow } from "./MissionCard";

const WORKOUT_COLOR: Record<Workout, string> = {
  Push: "var(--athlete)",
  Pull: "var(--scholar)",
  Legs: "var(--builder)",
};

export function FitnessCard({
  log,
  next,
}: {
  log: FitnessEntry[];
  next: Workout | null;
}) {
  const last = log[0];
  const color = next ? WORKOUT_COLOR[next] : "var(--text-dim)";

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <Eyebrow>gym rotation</Eyebrow>
        <Dumbbell className="h-4 w-4 text-text-dim" />
      </div>

      {next ? (
        <div className="mt-3 flex items-center gap-2">
          <span
            className="rounded-full px-3 py-1 font-display text-lg font-extrabold"
            style={{
              background: `color-mix(in srgb, ${color} 22%, transparent)`,
              color,
            }}
          >
            {next} Day
          </span>
        </div>
      ) : (
        <p className="mt-3 text-sm text-text-dim">No fitness log yet — starts on Push.</p>
      )}

      {last && (
        <p className="mt-3 text-xs text-text-dim">
          Last logged: <span className="font-semibold text-text-secondary">{last.exercise}</span>{" "}
          ({last.workout})
          {last.date ? ` · ${new Date(last.date).toLocaleDateString()}` : ""}
        </p>
      )}
    </div>
  );
}
