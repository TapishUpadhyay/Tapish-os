"use client";

import { ArrowRight } from "lucide-react";
import type { ScheduleBlock } from "@/types";
import { colorForCategory } from "@/types";
import { formatTime, minutesUntil } from "@/lib/utils";
import { Eyebrow } from "./MissionCard";

export function NextMission({ block }: { block: ScheduleBlock | null }) {
  const color = block ? colorForCategory(block.category) : "var(--text-dim)";

  return (
    <div className="rounded-3xl border border-border bg-surface p-6 transition-colors hover:border-border-bright">
      <Eyebrow>next up</Eyebrow>
      {block ? (
        <>
          <div className="mt-3 flex items-center gap-2 font-display text-lg font-bold text-text-primary">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: color }}
            />
            {block.activity}
            <ArrowRight className="h-4 w-4 text-text-dim" />
          </div>
          <p className="mt-2 text-sm text-text-secondary">
            {formatTime(block.startTime)} · in {minutesUntil(block.startTime)} min
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-text-dim">Nothing queued after this.</p>
      )}
    </div>
  );
}
