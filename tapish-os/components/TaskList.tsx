"use client";

import { useState } from "react";
import { Check, Loader2, Plus } from "lucide-react";
import type { MasterTask, TaskPriority, TaskType } from "@/types";
import { colorForTaskType } from "@/types";
import { cn, dateIsoWithOffsetIST, weekdayNameForDate } from "@/lib/utils";
import { Eyebrow } from "./MissionCard";

const TASK_TYPES: TaskType[] = ["Study", "FL Studio", "Task C", "Research", "Personal"];
const PRIORITIES: TaskPriority[] = ["Low", "Medium", "High"];

function DayStrip({
  selectedDate,
  onSelect,
}: {
  selectedDate: string;
  onSelect: (dateIso: string) => void;
}) {
  const days: { iso: string; label: string; num: string; isToday: boolean }[] = [];
  const todayIso = dateIsoWithOffsetIST(0);

  for (let offset = -2; offset <= 4; offset++) {
    const iso = dateIsoWithOffsetIST(offset);
    const weekday = weekdayNameForDate(iso);
    days.push({
      iso,
      label: weekday.slice(0, 3),
      num: iso.slice(8, 10).replace(/^0/, ""),
      isToday: iso === todayIso,
    });
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {days.map((d) => {
        const active = d.iso === selectedDate;
        return (
          <button
            key={d.iso}
            onClick={() => onSelect(d.iso)}
            className={cn(
              "flex shrink-0 flex-col items-center rounded-2xl px-3 py-2 transition-all",
              active
                ? "text-bg"
                : "text-text-secondary hover:bg-surface-2"
            )}
            style={
              active
                ? { background: "linear-gradient(135deg, var(--creator), var(--scholar))" }
                : undefined
            }
          >
            <span className="text-[10px] font-bold uppercase tracking-wide">
              {d.isToday ? "Today" : d.label}
            </span>
            <span className="font-display text-base font-bold">{d.num}</span>
          </button>
        );
      })}
    </div>
  );
}

function AddTaskForm({
  onAdd,
}: {
  onAdd: (input: { title: string; type: TaskType; priority: TaskPriority }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TaskType>("Personal");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAdd({ title: title.trim(), type, priority });
      setTitle("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task for this day…"
        className="min-w-[160px] flex-1 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm text-text-primary placeholder:text-text-dim focus:border-border-bright focus:outline-none"
      />
      <select
        value={type}
        onChange={(e) => setType(e.target.value as TaskType)}
        className="rounded-xl border border-border bg-surface-2 px-2 py-2 text-sm text-text-primary focus:outline-none"
        style={{ color: colorForTaskType(type) }}
      >
        {TASK_TYPES.map((t) => (
          <option key={t} value={t} style={{ color: "initial" }}>
            {t}
          </option>
        ))}
      </select>
      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value as TaskPriority)}
        className="rounded-xl border border-border bg-surface-2 px-2 py-2 text-sm text-text-primary focus:outline-none"
      >
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={submitting || !title.trim()}
        className="flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-bg transition-transform active:scale-95 disabled:opacity-40"
        style={{ background: "linear-gradient(135deg, var(--builder), var(--scholar))" }}
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add
      </button>
    </form>
  );
}

export function TaskList({
  tasks,
  selectedDate,
  onSelectDate,
  onComplete,
  onAdd,
}: {
  tasks: MasterTask[];
  selectedDate: string;
  onSelectDate: (dateIso: string) => void;
  onComplete: (id: string, type: TaskType) => Promise<void>;
  onAdd: (input: { title: string; type: TaskType; priority: TaskPriority }) => Promise<void>;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [justDone, setJustDone] = useState<string | null>(null);

  async function handleComplete(id: string, type: TaskType) {
    setPending(id);
    setJustDone(id);
    setTimeout(() => setJustDone(null), 280);
    try {
      await onComplete(id, type);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="rounded-3xl border border-border bg-surface p-6">
      <Eyebrow>tasks</Eyebrow>

      <div className="mt-3">
        <DayStrip selectedDate={selectedDate} onSelect={onSelectDate} />
      </div>

      {tasks.length === 0 ? (
        <p className="mt-5 text-sm text-text-dim">Nothing here yet — add one below. ✨</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {tasks.map((task) => {
            const color = colorForTaskType(task.type);
            return (
              <li key={task.id} className="flex items-center gap-3 py-3">
                <button
                  onClick={() => handleComplete(task.id, task.type)}
                  disabled={pending === task.id}
                  aria-label={`Mark "${task.title}" complete`}
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                    justDone === task.id && "animate-pop"
                  )}
                  style={{ borderColor: color }}
                >
                  {pending === task.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color }} />
                  ) : (
                    <Check
                      className="h-3.5 w-3.5 opacity-0 transition-opacity hover:opacity-100"
                      style={{ color }}
                    />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-text-primary">{task.title}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs">
                    <span className="font-bold" style={{ color }}>
                      {task.type}
                    </span>
                    {task.priority && (
                      <>
                        <span className="text-text-dim">·</span>
                        <span className="text-text-dim">{task.priority}</span>
                      </>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AddTaskForm onAdd={onAdd} />
    </div>
  );
}
