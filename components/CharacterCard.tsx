"use client";

import { Trophy } from "lucide-react";
import type { Character, SkillName } from "@/types";
import { SKILL_COLOR } from "@/types";
import { titleForLevel } from "@/lib/xp";
import { Eyebrow } from "./MissionCard";

const SKILL_ORDER: SkillName[] = ["Athlete", "Scholar", "Creator", "Builder", "Discipline"];

function SkillBar({ skill, xp, max }: { skill: SkillName; xp: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((xp / max) * 100)) : 0;
  const color = SKILL_COLOR[skill];
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold" style={{ color }}>
          {skill}
        </span>
        <span className="text-text-dim">{xp} xp</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export function CharacterCard({ character }: { character: Character | null }) {
  if (!character) {
    return (
      <div className="rounded-3xl border border-border bg-surface p-6">
        <Eyebrow>character</Eyebrow>
        <p className="mt-3 text-sm text-text-dim">Loading…</p>
      </div>
    );
  }

  const { level, xpIntoLevel, xpToNextLevel, skills } = character;
  const levelPct = Math.round((xpIntoLevel / xpToNextLevel) * 100);
  const maxSkillXp = Math.max(...Object.values(skills), 1);

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <Eyebrow>character</Eyebrow>
        <Trophy className="h-4 w-4" style={{ color: "var(--discipline)" }} />
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-3xl font-extrabold text-text-primary">
          Lv. {level}
        </span>
        <span className="text-sm font-semibold text-text-secondary">
          {titleForLevel(level)}
        </span>
      </div>

      <div className="mt-2">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out"
            style={{
              width: `${levelPct}%`,
              background: "linear-gradient(90deg, var(--creator), var(--discipline))",
            }}
          />
        </div>
        <p className="mt-1 text-xs font-semibold text-text-dim">
          {xpIntoLevel} / {xpToNextLevel} xp to level {level + 1}
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {SKILL_ORDER.map((skill) => (
          <SkillBar key={skill} skill={skill} xp={skills[skill]} max={maxSkillXp} />
        ))}
      </div>
    </div>
  );
}
