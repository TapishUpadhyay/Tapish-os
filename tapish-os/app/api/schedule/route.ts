import { NextResponse } from "next/server";
import { getScheduleForDay, pickCurrentAndNext } from "@/lib/notion";
import { todayName } from "@/lib/utils";

export const dynamic = "force-dynamic"; // always hit Notion fresh, never cache

const VALID_DAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedDay = searchParams.get("day");
    const today = todayName();
    const day = requestedDay && VALID_DAYS.includes(requestedDay) ? requestedDay : today;

    const blocks = await getScheduleForDay(day);
    // Current/next mission only make sense for today — browsing another
    // day's schedule just shows its full block list, no "live" state.
    const { current, next } = day === today ? pickCurrentAndNext(blocks) : { current: null, next: null };

    return NextResponse.json({ day, isToday: day === today, blocks, current, next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
