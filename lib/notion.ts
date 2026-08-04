import { Client } from "@notionhq/client";
import type {
  PageObjectResponse,
  QueryDataSourceParameters,
} from "@notionhq/client/build/src/api-endpoints";
import {
  XP_TABLE,
  TYPE_TO_SKILL,
  MISSION_XP,
  skillForCategory,
  type Character,
  type FitnessEntry,
  type HealthEntry,
  type MasterTask,
  type ScheduleBlock,
  type ScheduleCategory,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
  type Workout,
} from "@/types";
import { levelFromTotalXp } from "@/lib/xp";
import { wallTimeMinutes, nowMinutesIST } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------
// TAPISH OS treats Notion as the single source of truth. This module is the
// only place that talks to the Notion API — every route handler and server
// component should go through these functions instead of calling the SDK
// directly. That keeps property-name mapping in one spot if the schema
// changes.

function getClient() {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    throw new Error(
      "NOTION_TOKEN is not set. Copy .env.example to .env.local and fill in your Notion integration token."
    );
  }
  return new Client({ auth: token });
}

// NOTE: as of Notion API version 2025-09-03, every database has one or more
// "data sources" underneath it, and querying/creating pages happens against
// the data source id — not the database id shown in the page URL. For a
// normal (non-wiki) database there's exactly one data source. See the
// "Notion API: data sources" section in README.md for how to get these ids.
const DATA_SOURCE = {
  schedule: process.env.NOTION_DB_SCHEDULE,
  tasks: process.env.NOTION_DB_TASKS,
  fitness: process.env.NOTION_DB_FITNESS,
  health: process.env.NOTION_DB_HEALTH,
  character: process.env.NOTION_DB_CHARACTER,
  inbox: process.env.NOTION_DB_INBOX,
  knowledge: process.env.NOTION_DB_KNOWLEDGE,
};

function requireDataSource(id: string | undefined, name: string): string {
  if (!id) {
    throw new Error(
      `Missing data source id for "${name}". Set it in .env.local (see .env.example and README.md).`
    );
  }
  return id;
}

// ---------------------------------------------------------------------------
// Property readers — small helpers to pull typed values out of a Notion page
// ---------------------------------------------------------------------------

function getTitle(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  if (p?.type === "title") {
    return p.title.map((t) => t.plain_text).join("");
  }
  return "";
}

function getSelect(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  if (p?.type === "select") return p.select?.name ?? "";
  return "";
}

function getStatus(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  if (p?.type === "status") return p.status?.name ?? "";
  if (p?.type === "select") return p.select?.name ?? "";
  return "";
}

function getRichText(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  if (p?.type === "rich_text") {
    return p.rich_text.map((t) => t.plain_text).join("");
  }
  return "";
}

function getNumber(page: PageObjectResponse, prop: string): number | undefined {
  const p = page.properties[prop];
  if (p?.type === "number") return p.number ?? undefined;
  return undefined;
}

function getDateStart(page: PageObjectResponse, prop: string): string {
  const p = page.properties[prop];
  if (p?.type === "date") return p.date?.start ?? "";
  return "";
}

async function queryAll(
  dataSourceId: string,
  params: Omit<QueryDataSourceParameters, "data_source_id"> = {}
): Promise<PageObjectResponse[]> {
  const notion = getClient();
  const pages: PageObjectResponse[] = [];
  let cursor: string | undefined;

  do {
    const res = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor: cursor,
      ...params,
    });
    pages.push(...(res.results as PageObjectResponse[]));
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return pages;
}

// ---------------------------------------------------------------------------
// Weekly Schedule (Database 1)
// ---------------------------------------------------------------------------

export async function getScheduleForDay(day: string): Promise<ScheduleBlock[]> {
  const dataSourceId = requireDataSource(DATA_SOURCE.schedule, "Weekly Schedule");
  const pages = await queryAll(dataSourceId, {
    filter: { property: "Day", select: { equals: day } },
    sorts: [{ property: "Start Time", direction: "ascending" }],
  });

  return pages.map((page) => ({
    id: page.id,
    activity: getTitle(page, "Activity"),
    day: getSelect(page, "Day"),
    startTime: getDateStart(page, "Start Time"),
    endTime: getDateStart(page, "End Time"),
    category: getSelect(page, "Category") as ScheduleCategory,
    notes: getRichText(page, "Notes") || undefined,
  }));
}

/** Returns the block currently in progress and the one immediately after it. */
export function pickCurrentAndNext(
  blocks: ScheduleBlock[],
  nowMinutes: number = nowMinutesIST()
): { current: ScheduleBlock | null; next: ScheduleBlock | null } {
  // Schedule repeats every week by day-of-week + time-of-day — blocks
  // passed in are already filtered to today's weekday (see
  // getScheduleForDay), so only the wall-clock time matters here, not the
  // specific calendar date each block happens to be stored against.
  const withMinutes = blocks.map((block) => {
    const start = wallTimeMinutes(block.startTime);
    let end = wallTimeMinutes(block.endTime);
    if (end <= start) end += 24 * 60; // crosses midnight (e.g. 10pm–12am)
    return { block, start, end };
  });

  const sorted = [...withMinutes].sort((a, b) => a.start - b.start);

  let current: ScheduleBlock | null = null;
  let next: ScheduleBlock | null = null;

  for (const { block, start, end } of sorted) {
    if (nowMinutes >= start && nowMinutes < end) {
      current = block;
    } else if (nowMinutes < start && !next) {
      next = block;
    }
  }

  return { current, next };
}

// ---------------------------------------------------------------------------
// Master Tasks (Database 2)
// ---------------------------------------------------------------------------

export async function getTasks(filter?: {
  type?: TaskType;
  status?: TaskStatus;
}): Promise<MasterTask[]> {
  const dataSourceId = requireDataSource(DATA_SOURCE.tasks, "Master Tasks");

  const andFilters: NonNullable<QueryDataSourceParameters["filter"]>[] = [];
  if (filter?.type) {
    andFilters.push({ property: "Type", select: { equals: filter.type } });
  }
  if (filter?.status) {
    andFilters.push({ property: "Status", status: { equals: filter.status } });
  }

  const pages = await queryAll(dataSourceId, {
    filter: andFilters.length
      ? andFilters.length === 1
        ? andFilters[0]
        : { and: andFilters as never }
      : undefined,
    sorts: [{ property: "Deadline", direction: "ascending" }],
  });

  return pages.map((page) => ({
    id: page.id,
    title: getTitle(page, "Task"),
    type: getSelect(page, "Type") as TaskType,
    project: getRichText(page, "Project") || undefined,
    status: (getStatus(page, "Status") || "Not started") as TaskStatus,
    priority: (getSelect(page, "Priority") || undefined) as
      | TaskPriority
      | undefined,
    deadline: getDateStart(page, "Deadline") || undefined,
    notes: getRichText(page, "Notes") || undefined,
  }));
}

export async function getTodayTasks(): Promise<MasterTask[]> {
  const dataSourceId = requireDataSource(DATA_SOURCE.tasks, "Master Tasks");
  const todayIso = new Date().toISOString().slice(0, 10);
  const pages = await queryAll(dataSourceId, {
    filter: {
      and: [
        { property: "Status", status: { does_not_equal: "Done" } },
        { property: "Deadline", date: { on_or_before: todayIso } },
      ],
    } as never,
    sorts: [{ property: "Priority", direction: "descending" }],
  });

  return pages.map((page) => ({
    id: page.id,
    title: getTitle(page, "Task"),
    type: getSelect(page, "Type") as TaskType,
    project: getRichText(page, "Project") || undefined,
    status: (getStatus(page, "Status") || "Not started") as TaskStatus,
    priority: (getSelect(page, "Priority") || undefined) as
      | TaskPriority
      | undefined,
    deadline: getDateStart(page, "Deadline") || undefined,
    notes: getRichText(page, "Notes") || undefined,
  }));
}

/**
 * Tasks whose Deadline falls on exactly this calendar day (YYYY-MM-DD),
 * regardless of Status — used for the day-by-day task browser, as opposed
 * to getTodayTasks() which is "everything still open, up through today."
 */
export async function getTasksForDate(dateIso: string): Promise<MasterTask[]> {
  const dataSourceId = requireDataSource(DATA_SOURCE.tasks, "Master Tasks");
  const nextDay = new Date(`${dateIso}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const nextDayIso = nextDay.toISOString().slice(0, 10);

  const pages = await queryAll(dataSourceId, {
    filter: {
      and: [
        { property: "Deadline", date: { on_or_after: dateIso } },
        { property: "Deadline", date: { before: nextDayIso } },
      ],
    } as never,
    sorts: [{ property: "Priority", direction: "descending" }],
  });

  return pages.map((page) => ({
    id: page.id,
    title: getTitle(page, "Task"),
    type: getSelect(page, "Type") as TaskType,
    project: getRichText(page, "Project") || undefined,
    status: (getStatus(page, "Status") || "Not started") as TaskStatus,
    priority: (getSelect(page, "Priority") || undefined) as
      | TaskPriority
      | undefined,
    deadline: getDateStart(page, "Deadline") || undefined,
    notes: getRichText(page, "Notes") || undefined,
  }));
}

/** Creates a new task in Master Tasks, scoped to a given day. */
export async function createTask(input: {
  title: string;
  type: TaskType;
  priority?: TaskPriority;
  dateIso: string;
}): Promise<MasterTask> {
  const notion = getClient();
  const dataSourceId = requireDataSource(DATA_SOURCE.tasks, "Master Tasks");

  const page = await notion.pages.create({
    parent: { data_source_id: dataSourceId },
    properties: {
      Task: { title: [{ text: { content: input.title } }] },
      Type: { select: { name: input.type } },
      Status: { status: { name: "Not started" } },
      ...(input.priority ? { Priority: { select: { name: input.priority } } } : {}),
      Deadline: { date: { start: input.dateIso } },
    },
  });

  return {
    id: page.id,
    title: input.title,
    type: input.type,
    status: "Not started",
    priority: input.priority,
    deadline: input.dateIso,
  };
}

export async function completeTask(
  pageId: string,
  taskType?: TaskType
): Promise<Character | null> {
  const notion = getClient();
  await notion.pages.update({
    page_id: pageId,
    properties: {
      Status: { status: { name: "Done" } },
    },
  });

  if (!taskType) return null;
  return awardTaskXp(taskType);
}

// ---------------------------------------------------------------------------
// Fitness (Database 3)
// ---------------------------------------------------------------------------

export async function getFitnessLog(limit = 20): Promise<FitnessEntry[]> {
  const dataSourceId = requireDataSource(DATA_SOURCE.fitness, "Fitness Tracker");
  const pages = await queryAll(dataSourceId, {
    sorts: [{ property: "Date", direction: "descending" }],
    page_size: limit,
  });

  return pages.map((page) => ({
    id: page.id,
    exercise: getTitle(page, "Exercise"),
    workout: getSelect(page, "Workout") as Workout,
    sets: getNumber(page, "Sets"),
    reps: getNumber(page, "Reps"),
    weight: getNumber(page, "Weight"),
    date: getDateStart(page, "Date"),
    notes: getRichText(page, "Notes") || undefined,
  }));
}

/** Push -> Pull -> Legs, derived from the most recent logged workout. */
export function nextWorkout(log: FitnessEntry[]): Workout {
  const order: Workout[] = ["Push", "Pull", "Legs"];
  if (log.length === 0) return "Push";
  const last = log[0].workout;
  const idx = order.indexOf(last);
  return order[(idx + 1) % order.length];
}

// ---------------------------------------------------------------------------
// Health (Database 4)
// ---------------------------------------------------------------------------

export async function getTodayHealth(): Promise<HealthEntry | null> {
  const dataSourceId = requireDataSource(DATA_SOURCE.health, "Health Tracker");
  const todayIso = new Date().toISOString().slice(0, 10);
  const pages = await queryAll(dataSourceId, {
    filter: { property: "Date", date: { equals: todayIso } },
    page_size: 1,
  });
  const page = pages[0];
  if (!page) return null;

  return {
    id: page.id,
    date: getDateStart(page, "Date"),
    sleepHours: getNumber(page, "Sleep"),
    waterLiters: getNumber(page, "Water"),
    proteinGrams: getNumber(page, "Protein"),
    steps: getNumber(page, "Steps"),
    weightKg: getNumber(page, "Weight"),
    caloriesKcal: getNumber(page, "Calories"),
    notes: getRichText(page, "Notes") || undefined,
  };
}

/** Creates or updates today's Health Tracker row. Only overwrites the
 *  fields passed in, so a Google Fit sync (steps/sleep) won't clobber
 *  water/protein/weight you logged by hand. */
export async function upsertTodayHealth(fields: {
  steps?: number;
  sleepHours?: number;
  waterLiters?: number;
  proteinGrams?: number;
  weightKg?: number;
  caloriesKcal?: number;
}): Promise<void> {
  const dataSourceId = requireDataSource(DATA_SOURCE.health, "Health Tracker");
  const todayIso = new Date().toISOString().slice(0, 10);
  const notion = getClient();

  const properties: Record<string, { number: number } | { date: { start: string } } | { title: [{ text: { content: string } }] }> = {};
  if (fields.steps !== undefined) properties.Steps = { number: fields.steps };
  if (fields.sleepHours !== undefined) properties.Sleep = { number: fields.sleepHours };
  if (fields.waterLiters !== undefined) properties.Water = { number: fields.waterLiters };
  if (fields.proteinGrams !== undefined) properties.Protein = { number: fields.proteinGrams };
  if (fields.weightKg !== undefined) properties.Weight = { number: fields.weightKg };
  if (fields.caloriesKcal !== undefined) properties.Calories = { number: fields.caloriesKcal };

  const existingPages = await queryAll(dataSourceId, {
    filter: { property: "Date", date: { equals: todayIso } },
    page_size: 1,
  });

  if (existingPages[0]) {
    await notion.pages.update({ page_id: existingPages[0].id, properties });
    return;
  }

  await notion.pages.create({
    parent: { data_source_id: dataSourceId },
    properties: {
      Entry: { title: [{ text: { content: `Health — ${todayIso}` } }] },
      Date: { date: { start: todayIso } },
      ...properties,
    },
  });
}

// ---------------------------------------------------------------------------
// Character (Database 5) — XP / level writeback
// ---------------------------------------------------------------------------
// Design: "XP" on the Character page is the running total that drives Level.
// Scholar / Creator / Builder / Discipline are sub-totals, incremented by
// awardTaskXp() whenever a task of the matching type is completed (see
// TYPE_TO_SKILL in types/index.ts). Athlete is not stored — it's computed
// live from how many Fitness Tracker entries exist, so logging a workout in
// Notion moves the bar without needing a duplicate "log workout" button here.

const ATHLETE_XP_PER_LOGGED_EXERCISE = 20;

async function getOrCreateCharacterPage(): Promise<PageObjectResponse> {
  const dataSourceId = requireDataSource(DATA_SOURCE.character, "Character");
  const pages = await queryAll(dataSourceId, { page_size: 1 });
  if (pages[0]) return pages[0];

  const notion = getClient();
  const created = await notion.pages.create({
    parent: { data_source_id: dataSourceId },
    properties: {
      Name: { title: [{ text: { content: "Tapish" } }] },
      Level: { number: 1 },
      XP: { number: 0 },
      Athlete: { number: 0 },
      Scholar: { number: 0 },
      Creator: { number: 0 },
      Builder: { number: 0 },
      Discipline: { number: 0 },
    },
  });

  // pages.create's response type is broader than PageObjectResponse; it has
  // the same shape for a normal (non-partial) page, which is what we get
  // synchronously here.
  return created as PageObjectResponse;
}

export async function getCharacter(): Promise<Character> {
  const page = await getOrCreateCharacterPage();
  const storedXp = getNumber(page, "XP") ?? 0;
  const { level, xpIntoLevel, xpToNextLevel } = levelFromTotalXp(storedXp);

  const fitnessLog = await getFitnessLog(90).catch(() => []);
  const athleteXp = fitnessLog.length * ATHLETE_XP_PER_LOGGED_EXERCISE;

  return {
    level,
    xp: storedXp,
    xpIntoLevel,
    xpToNextLevel,
    skills: {
      Athlete: athleteXp,
      Scholar: getNumber(page, "Scholar") ?? 0,
      Creator: getNumber(page, "Creator") ?? 0,
      Builder: getNumber(page, "Builder") ?? 0,
      Discipline: getNumber(page, "Discipline") ?? 0,
    },
  };
}

/** Called when a Master Task is marked Done. Writes the XP gain straight
 *  back to the Character page in Notion (both the running total and, if the
 *  task type maps to one, the relevant skill sub-total). */
export async function awardTaskXp(taskType: TaskType): Promise<Character> {
  const page = await getOrCreateCharacterPage();
  const currentXp = getNumber(page, "XP") ?? 0;
  const gained = XP_TABLE[taskType] ?? 0;
  const newXp = currentXp + gained;
  const { level } = levelFromTotalXp(newXp);

  const properties: Record<string, { number: number }> = {
    XP: { number: newXp },
    Level: { number: level },
  };

  const skill = TYPE_TO_SKILL[taskType];
  if (skill) {
    const currentSkillXp = getNumber(page, skill) ?? 0;
    properties[skill] = { number: currentSkillXp + gained };
  }

  const notion = getClient();
  await notion.pages.update({ page_id: page.id, properties });

  return getCharacter();
}

/** Called when a schedule block ("mission") is marked done from the
 *  dashboard. Same writeback as awardTaskXp, but keyed off the mission's
 *  ScheduleCategory (via MISSION_XP / CATEGORY_TO_SKILL) instead of a task
 *  type, since schedule blocks aren't Master Task rows. */
export async function awardMissionXp(category: ScheduleCategory): Promise<Character> {
  const page = await getOrCreateCharacterPage();
  const currentXp = getNumber(page, "XP") ?? 0;
  const gained = MISSION_XP[category] ?? 0;
  const newXp = currentXp + gained;
  const { level } = levelFromTotalXp(newXp);

  const properties: Record<string, { number: number }> = {
    XP: { number: newXp },
    Level: { number: level },
  };

  const skill = skillForCategory(category);
  const currentSkillXp = getNumber(page, skill) ?? 0;
  properties[skill] = { number: currentSkillXp + gained };

  const notion = getClient();
  await notion.pages.update({ page_id: page.id, properties });

  return getCharacter();
}

// ---------------------------------------------------------------------------
// Inbox (Database 6) — quick capture
// ---------------------------------------------------------------------------

export async function addInboxItem(content: string): Promise<void> {
  const notion = getClient();
  const dataSourceId = requireDataSource(DATA_SOURCE.inbox, "Inbox");
  await notion.pages.create({
    parent: { data_source_id: dataSourceId },
    properties: {
      Name: { title: [{ text: { content } }] },
    },
  });
}
