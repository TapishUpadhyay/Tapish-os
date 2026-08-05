import { NextResponse } from "next/server";
import { getCharacter } from "@/lib/notion";

export const dynamic = "force-dynamic"; // always hit Notion fresh, never cache

export async function GET() {
  try {
    const character = await getCharacter();
    return NextResponse.json({ character });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
