import { NextResponse } from "next/server";
import { getFitnessLog, nextWorkout } from "@/lib/notion";

export const dynamic = "force-dynamic"; // always hit Notion fresh, never cache

export async function GET() {
  try {
    const log = await getFitnessLog(10);
    return NextResponse.json({ log, next: nextWorkout(log) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
