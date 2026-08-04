"use client";

import { CalendarDays } from "lucide-react";
import type { ScheduleBlock } from "@/types";
import { colorForCategory } from "@/types";
import { formatTime } from "@/lib/utils";
import { Eyebrow } from "./MissionCard";

/** Full-day schedule list — shown when browsing a day other than today,
 *  where "Current/Next Mission" (live state) doesn't apply. */
export function DaySchedule({
  day,
  blocks,
}: {
  day: string;
  blocks: ScheduleBlock[];
}) {
  const sorted = [...blocks].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="rounded-3xl border border-border bg-surface p-7 sm:col-span-2">
      <div className="flex items-center justify-between">
        <Eyebrow>{day}&apos;s missions</Eyebrow>
        <CalendarDays className="h-4 w-4 text-text-dim" />
      </div>

      {sorted.length === 0 ? (
        <p className="mt-3 text-sm text-text-dim">Nothing scheduled this day yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {sorted.map((block) => {
            const color = colorForCategory(block.category);
            return (
              <li
                key={block.id}
                className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-text-primary">{block.activity}</p>
                  <p className="font-mono text-xs text-text-dim">
                    {formatTime(block.startTime)} – {formatTime(block.endTime)}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide"
                  style={{ background: `color-mix(in srgb, ${color} 25%, transparent)`, color }}
                >
                  {block.category}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
