// Core domain types for TAPISH OS.
// These mirror the Notion database schema documented in README.md.

export type ScheduleCategory =
  | "Fitness"
  | "College"
  | "Work"
  | "Creative"
  | "Study"
  | "Task C"
  | "Personal";

export interface ScheduleBlock {
  id: string;
  activity: string;
  day: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  category: ScheduleCategory;
  notes?: string;
}

export type TaskType =
  | "Study"
  | "FL Studio"
  | "Task C"
  | "Research"
  | "Personal";

export type TaskStatus = "Not started" | "In progress" | "Done";
export type TaskPriority = "Low" | "Medium" | "High";

export interface MasterTask {
  id: string;
  title: string;
  type: TaskType;
  project?: string;
  status: TaskStatus;
  priority?: TaskPriority;
  deadline?: string; // ISO date
  notes?: string;
}

export type Workout = "Push" | "Pull" | "Legs";

export interface FitnessEntry {
  id: string;
  exercise: string;
  workout: Workout;
  sets?: number;
  reps?: number;
  weight?: number;
  date: string;
  notes?: string;
}

export interface HealthEntry {
  id: string;
  date: string;
  sleepHours?: number;
  waterLiters?: number;
  proteinGrams?: number;
  steps?: number;
  weightKg?: number;
  caloriesKcal?: number;
  notes?: string;
}

export type SkillName =
  | "Athlete"
  | "Scholar"
  | "Creator"
  | "Builder"
  | "Discipline";

export interface Character {
  level: number;
  xp: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  skills: Record<SkillName, number>;
}

/** Which skill bar a completed task type feeds. Personal work still counts
 *  toward Discipline; Athlete is driven by the Fitness log instead (see
 *  lib/notion.ts getCharacter), not by task completion. */
export const TYPE_TO_SKILL: Partial<Record<TaskType, SkillName>> = {
  Study: "Scholar",
  Research: "Scholar",
  "FL Studio": "Creator",
  "Task C": "Builder",
  Personal: "Discipline",
};

/** CSS var name for each skill — the same five colors used for XP bars are
 *  reused for task-type tags and schedule-category tags, so color always
 *  means the same thing everywhere in the app. */
export const SKILL_COLOR: Record<SkillName, string> = {
  Athlete: "var(--athlete)",
  Scholar: "var(--scholar)",
  Creator: "var(--creator)",
  Builder: "var(--builder)",
  Discipline: "var(--discipline)",
};

export function colorForTaskType(type: TaskType): string {
  const skill = TYPE_TO_SKILL[type];
  return skill ? SKILL_COLOR[skill] : SKILL_COLOR.Discipline;
}

/** Which skill bar a schedule block's category feeds when its mission is
 *  marked done. Mirrors TYPE_TO_SKILL but for the schedule/mission side of
 *  the app instead of the task list. */
export const CATEGORY_TO_SKILL: Record<ScheduleCategory, SkillName> = {
  Fitness: "Athlete",
  College: "Scholar",
  Study: "Scholar",
  Creative: "Creator",
  "Task C": "Builder",
  Work: "Builder",
  Personal: "Discipline",
};

export function skillForCategory(category: ScheduleCategory): SkillName {
  return CATEGORY_TO_SKILL[category] ?? "Discipline";
}

export function colorForCategory(category: ScheduleCategory): string {
  return SKILL_COLOR[skillForCategory(category)];
}

/** XP awarded for marking a mission (schedule block) done, by category. */
export const MISSION_XP: Record<ScheduleCategory, number> = {
  Fitness: 45,
  College: 35,
  Study: 35,
  Creative: 30,
  "Task C": 40,
  Work: 40,
  Personal: 20,
};

export interface InboxItem {
  id: string;
  content: string;
  createdAt: string;
}

export const XP_TABLE: Record<TaskType | "Running" | "Gym" | "Football", number> = {
  Study: 60,
  "FL Studio": 40,
  "Task C": 80,
  Research: 30,
  Personal: 15,
  Running: 35,
  Gym: 80,
  Football: 70,
};

export const SKILL_SOURCES: Record<SkillName, string[]> = {
  Athlete: ["Running", "Gym", "Football"],
  Scholar: ["Study", "Courses", "Reading"],
  Creator: ["FL Studio", "Designing", "Creative work"],
  Builder: ["Task C", "Projects", "Development"],
  Discipline: ["Routine completion", "Consistency"],
};

export const LEVEL_TITLES: { level: number; title: string }[] = [
  { level: 1, title: "Beginner" },
  { level: 5, title: "Explorer" },
  { level: 10, title: "Builder" },
  { level: 20, title: "Architect" },
  { level: 50, title: "Legend" },
];
