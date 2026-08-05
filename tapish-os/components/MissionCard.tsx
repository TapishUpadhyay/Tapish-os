"use client";

import { useState } from "react";
import { Check, Loader2, Radio, Sparkles } from "lucide-react";
import type { ScheduleBlock } from "@/types";
import { colorForCategory, MISSION_XP } from "@/types";
import { cn, formatTime, minutesUntil } from "@/lib/utils";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-display text-xs font-bold uppercase tracking-[0.15em] text-text-secondary">
      {children}
    </span>
  );
}

export function MissionCard({
  block,
  done = false,
  onComplete,
}: {
  block: ScheduleBlock | null;
  done?: boolean;
  onComplete?: (block: ScheduleBlock) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);

  if (!block) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-7">
        <Eyebrow>current mission</Eyebrow>
        <p className="mt-3 text-text-dim">
          Nothing scheduled right now — the deck is clear. 🌤️
        </p>
      </div>
    );
  }

  const remaining = minutesUntil(block.endTime);
  const color = colorForCategory(block.category);
  const xp = MISSION_XP[block.category] ?? 0;

  async function handleMarkDone() {
    if (!onComplete || !block || pending || done) return;
    setPending(true);
    try {
      await onComplete(block);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="relative overflow-hidden rounded-3xl border p-7 shadow-lg transition-shadow"
      style={{
        borderColor: color,
        background: `linear-gradient(135deg, color-mix(in srgb, ${color} 22%, var(--surface)), var(--surface) 65%)`,
        boxShadow: `0 8px 32px -12px color-mix(in srgb, ${color} 45%, transparent)`,
      }}
    >
      <div
        className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full opacity-25 blur-3xl"
        style={{ background: color }}
      />

      <div className="relative flex items-center justify-between">
        <Eyebrow>current mission</Eyebrow>
        {done ? (
          <span
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
            style={{ background: "var(--success)", color: "var(--bg)" }}
          >
            <Check className="h-3 w-3" />
            DONE
          </span>
        ) : (
          <span
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
            style={{ background: color, color: "var(--bg)" }}
          >
            <Radio className="h-3 w-3 animate-pulse" />
            LIVE
          </span>
        )}
      </div>

      <h2 className="relative mt-4 font-display text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
        {block.activity}
      </h2>

      <div className="relative mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-secondary">
        <span className="font-mono">
          {formatTime(block.startTime)} → {formatTime(block.endTime)}
        </span>
        <span>·</span>
        <span>{remaining} min left</span>
        <span>·</span>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wide"
          style={{ background: `color-mix(in srgb, ${color} 30%, transparent)`, color }}
        >
          {block.category}
        </span>
      </div>

      <button
        onClick={handleMarkDone}
        disabled={done || pending || !onComplete}
        className={cn(
          "relative mt-6 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition-all active:scale-[0.98] disabled:cursor-default",
          pending && "animate-pop"
        )}
        style={
          done
            ? {
                background: "color-mix(in srgb, var(--success) 20%, transparent)",
                color: "var(--success)",
              }
            : { background: color, color: "var(--bg)" }
        }
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> logging XP…
          </>
        ) : done ? (
          <>
            <Sparkles className="h-4 w-4" /> mission complete · +{xp} XP earned
          </>
        ) : (
          <>
            <Check className="h-4 w-4" /> mark done · +{xp} XP
          </>
        )}
      </button>
    </div>
  );
}
