import { NextResponse } from "next/server";
import { awardMissionXp } from "@/lib/notion";
import type { ScheduleCategory } from "@/types";

const VALID_CATEGORIES: ScheduleCategory[] = [
  "Fitness",
  "College",
  "Work",
  "Creative",
  "Study",
  "Task C",
  "Personal",
];

/** Marks a mission (schedule block) as done for XP purposes. Schedule
 *  blocks are recurring templates in Notion, not per-day rows, so there's
 *  nothing to flip a "Status" property on here — completion is tracked
 *  client-side per day (see Dashboard). This route is just the XP
 *  writeback, same idea as /api/tasks/[id]/complete but keyed by category. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { category?: string };
    const category = body.category as ScheduleCategory | undefined;

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Missing or invalid category" }, { status: 400 });
    }

    const character = await awardMissionXp(category);
    return NextResponse.json({ ok: true, character });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
