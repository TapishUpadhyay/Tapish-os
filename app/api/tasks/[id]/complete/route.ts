import { NextResponse } from "next/server";
import { completeTask } from "@/lib/notion";
import type { TaskType } from "@/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as { type?: TaskType };
    const character = await completeTask(id, body.type);
    return NextResponse.json({ ok: true, character });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
