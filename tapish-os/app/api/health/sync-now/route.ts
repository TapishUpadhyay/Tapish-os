import { NextResponse } from "next/server";
import { getTodayFromGoogleFit } from "@/lib/googleFit";
import { upsertTodayHealth } from "@/lib/notion";

/** Manual "Sync now" button on the Health card. Same work as the
 *  /api/sync/google-fit cron route, but callable straight from the
 *  dashboard (no CRON_SECRET) since a request here only ever comes from
 *  the owner's own browser. */
export async function POST() {
  try {
    const { steps, sleepHours, weightKg, caloriesKcal, waterLiters } =
      await getTodayFromGoogleFit();

    await upsertTodayHealth({
      steps,
      sleepHours,
      caloriesKcal,
      ...(weightKg !== null ? { weightKg } : {}),
      ...(waterLiters !== null ? { waterLiters } : {}),
    });

    return NextResponse.json({ ok: true, steps, sleepHours, weightKg, caloriesKcal, waterLiters });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
