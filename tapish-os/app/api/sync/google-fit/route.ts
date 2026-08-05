import { NextResponse } from "next/server";
import { getTodayFromGoogleFit } from "@/lib/googleFit";
import { upsertTodayHealth } from "@/lib/notion";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");

  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
