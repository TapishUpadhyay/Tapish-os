import { NextResponse } from "next/server";
import { getTodayHealth } from "@/lib/notion";

export const dynamic = "force-dynamic"; // always hit Notion fresh, never cache

export async function GET() {
  try {
    const health = await getTodayHealth();
    return NextResponse.json({ health });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
