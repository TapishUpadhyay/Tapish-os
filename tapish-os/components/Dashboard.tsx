"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Character,
  FitnessEntry,
  HealthEntry,
  MasterTask,
  ScheduleBlock,
  TaskPriority,
  TaskType,
  Workout,
} from "@/types";
import { MissionCard } from "./MissionCard";
import { NextMission } from "./NextMission";
import { DaySchedule } from "./DaySchedule";
import { ProgressBar } from "./ProgressBar";
import { TaskList } from "./TaskList";
import { HealthStrip, type HealthConnectionStatus } from "./HealthStrip";
import { QuickCapture } from "./QuickCapture";
import { CharacterCard } from "./CharacterCard";
import { FitnessCard } from "./FitnessCard";
import { apiPath, dateIsoWithOffsetIST, weekdayNameForDate } from "@/lib/utils";

// Health/fitness change fast (Google Fit sync) — refresh often so new data
// shows up quickly. Schedule/tasks/character change less often and cost
// more Notion calls per refresh, so they poll slower.
const FAST_REFRESH_MS = 5_000;
const SLOW_REFRESH_MS = 30_000;
const CONNECTION_REFRESH_MS = 60_000;
const SCROLL_KEY = "tapish-os-scroll-y";
const MISSIONS_DONE_KEY_PREFIX = "tapish-os-missions-done-";

// Schedule blocks are recurring templates in Notion (no per-day "Done" row
// to flip), so mission completion — purely for the mark-done/XP button —
// is tracked client-side, keyed to today's date so it resets automatically
// at midnight.
function missionsDoneKey(): string {
  return `${MISSIONS_DONE_KEY_PREFIX}${dateIsoWithOffsetIST(0)}`;
}

function loadMissionsDoneFromStorage(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const saved = localStorage.getItem(missionsDoneKey());
    return saved ? new Set(JSON.parse(saved) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

interface ScheduleResponse {
  day: string;
  isToday: boolean;
  blocks: ScheduleBlock[];
  current: ScheduleBlock | null;
  next: ScheduleBlock | null;
  error?: string;
}

interface TasksResponse {
  tasks: MasterTask[];
  error?: string;
}

interface HealthResponse {
  health: HealthEntry | null;
  error?: string;
}

interface CharacterResponse {
  character: Character | null;
  error?: string;
}

interface FitnessResponse {
  log: FitnessEntry[];
  next: Workout | null;
  error?: string;
}

export function Dashboard() {
  const [schedule, setSchedule] = useState<ScheduleResponse | null>(null);
  const [tasks, setTasks] = useState<MasterTask[]>([]);
  const [health, setHealth] = useState<HealthEntry | null>(null);
  const [character, setCharacter] = useState<Character | null>(null);
  const [fitness, setFitness] = useState<FitnessResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => dateIsoWithOffsetIST(0));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [missionsDone, setMissionsDone] = useState<Set<string>>(() => loadMissionsDoneFromStorage());
  const [connectionStatus, setConnectionStatus] = useState<HealthConnectionStatus | null>(null);
  const [checkingConnection, setCheckingConnection] = useState(true);
  const restoredScroll = useRef(false);

  const loadSlow = useCallback(async (date: string) => {
    try {
      const weekday = weekdayNameForDate(date);
      const [scheduleRes, tasksRes, characterRes] = await Promise.all([
        fetch(apiPath(`/api/schedule?day=${weekday}`), { cache: "no-store" }).then((r) => r.json() as Promise<ScheduleResponse>),
        fetch(apiPath(`/api/tasks?date=${date}`), { cache: "no-store" }).then((r) => r.json() as Promise<TasksResponse>),
        fetch(apiPath("/api/character"), { cache: "no-store" }).then((r) => r.json() as Promise<CharacterResponse>),
      ]);

      const firstError = scheduleRes.error ?? tasksRes.error ?? characterRes.error;
      if (firstError) setError(firstError);

      setSchedule(scheduleRes);
      setTasks(tasksRes.tasks ?? []);
      setCharacter(characterRes.character ?? null);
    } catch {
      setError("Couldn't reach the API. Is the dev server running?");
    }
  }, []);

  const loadFast = useCallback(async () => {
    try {
      const [healthRes, fitnessRes] = await Promise.all([
        fetch(apiPath("/api/health"), { cache: "no-store" }).then((r) => r.json() as Promise<HealthResponse>),
        fetch(apiPath("/api/fitness"), { cache: "no-store" }).then((r) => r.json() as Promise<FitnessResponse>),
      ]);
      setHealth(healthRes.health ?? null);
      setFitness(fitnessRes);
    } catch {
      // Fast poll failures stay quiet — the slow poll's error banner covers
      // total API outages; no need to flash errors every 5s on a hiccup.
    }
  }, []);

  // Initial load + slow poll (schedule/tasks/character), re-fires whenever
  // the selected day changes so both tasks and the mission list stay in
  // sync with the day strip.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional fetch-on-mount + poll
    setLoading(true);
    Promise.all([loadSlow(selectedDate), loadFast()]).finally(() => setLoading(false));
    const interval = setInterval(() => loadSlow(selectedDate), SLOW_REFRESH_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  // Fast poll (health/fitness) — independent of selected day.
  useEffect(() => {
    const interval = setInterval(loadFast, FAST_REFRESH_MS);
    return () => clearInterval(interval);
  }, [loadFast]);

  // Google Fit connection status — its own slow poll so a flaky token
  // doesn't get mistaken for a dead app; the pill just tells you whether
  // health data is actually able to flow in right now.
  const loadConnectionStatus = useCallback(async () => {
    try {
      const res = await fetch(apiPath("/api/health/status"), { cache: "no-store" });
      const data = (await res.json()) as HealthConnectionStatus;
      setConnectionStatus(data);
    } catch {
      setConnectionStatus({
        connected: false,
        configured: false,
        message: "Couldn't reach the status check.",
      });
    } finally {
      setCheckingConnection(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional fetch-on-mount + poll
    loadConnectionStatus();
    const interval = setInterval(loadConnectionStatus, CONNECTION_REFRESH_MS);
    return () => clearInterval(interval);
  }, [loadConnectionStatus]);

  // Scroll-position persistence: remember where you were, restore on
  // reload/return instead of always snapping back to the top.
  useEffect(() => {
    if (!loading && !restoredScroll.current) {
      const saved = sessionStorage.getItem(SCROLL_KEY);
      if (saved) window.scrollTo({ top: Number(saved) });
      restoredScroll.current = true;
    }
  }, [loading]);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleComplete(id: string, type: TaskType) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    const res = await fetch(apiPath(`/api/tasks/${id}/complete`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    const data = (await res.json().catch(() => null)) as
      | { character?: Character }
      | null;
    if (data?.character) setCharacter(data.character);
  }

  async function handleMissionComplete(block: ScheduleBlock) {
    setMissionsDone((prev) => {
      const next = new Set(prev).add(block.id);
      try {
        localStorage.setItem(missionsDoneKey(), JSON.stringify([...next]));
      } catch {
        // storage full/unavailable — completion still shows for this session
      }
      return next;
    });

    const res = await fetch(apiPath("/api/mission/complete"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: block.category }),
    });
    const data = (await res.json().catch(() => null)) as
      | { character?: Character }
      | null;
    if (data?.character) setCharacter(data.character);
  }

  async function handleSyncNow() {
    try {
      await fetch(apiPath("/api/health/sync-now"), { method: "POST" });
    } finally {
      await Promise.all([loadFast(), loadConnectionStatus()]);
    }
  }

  async function handleAddTask(input: { title: string; type: TaskType; priority: TaskPriority }) {
    const res = await fetch(apiPath("/api/tasks"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, date: selectedDate }),
    });
    const data = (await res.json().catch(() => null)) as { task?: MasterTask } | null;
    if (data?.task) setTasks((prev) => [...prev, data.task as MasterTask]);
  }

  if (loading) {
    return <p className="text-sm text-text-dim">Reading today from Notion…</p>;
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-danger/40 bg-danger/5 p-6">
        <p className="text-sm font-semibold text-danger">{error}</p>
        <p className="mt-2 text-xs text-text-dim">
          Check your NOTION_TOKEN and database IDs in .env.local — see README.md.
        </p>
      </div>
    );
  }

  const doneToday = 0; // Notion is the source of truth for "Done"; this session's count only.
  const isToday = schedule?.isToday ?? true;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {isToday ? (
        <>
          <div className="sm:col-span-2">
            <MissionCard
              block={schedule?.current ?? null}
              done={schedule?.current ? missionsDone.has(schedule.current.id) : false}
              onComplete={handleMissionComplete}
            />
          </div>
          <NextMission block={schedule?.next ?? null} />
          <ProgressBar done={doneToday} total={tasks.length + doneToday} />
        </>
      ) : (
        <DaySchedule day={schedule?.day ?? ""} blocks={schedule?.blocks ?? []} />
      )}
      <div className="sm:col-span-2">
        <TaskList
          tasks={tasks}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onComplete={handleComplete}
          onAdd={handleAddTask}
        />
      </div>
      <CharacterCard character={character} />
      <FitnessCard log={fitness?.log ?? []} next={fitness?.next ?? null} />
      <div className="sm:col-span-2">
        <HealthStrip
          health={health}
          connectionStatus={connectionStatus}
          checkingConnection={checkingConnection}
          onSyncNow={handleSyncNow}
        />
      </div>
      <div className="sm:col-span-2">
        <QuickCapture />
      </div>
    </div>
  );
}
