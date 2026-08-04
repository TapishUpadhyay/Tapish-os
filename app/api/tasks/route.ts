import { NextResponse } from "next/server";
import { getTodayTasks, getTasksForDate, createTask } from "@/lib/notion";
import type { TaskPriority, TaskType } from "@/types";

export const dynamic = "force-dynamic"; // always hit Notion fresh, never cache

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const tasks = date ? await getTasksForDate(date) : await getTodayTasks();
    return NextResponse.json({ tasks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      type?: TaskType;
      priority?: TaskPriority;
      date?: string;
    };

    if (!body.title?.trim() || !body.type || !body.date) {
      return NextResponse.json(
        { error: "title, type, and date are required" },
        { status: 400 }
      );
    }

    const task = await createTask({
      title: body.title.trim(),
      type: body.type,
      priority: body.priority,
      dateIso: body.date,
    });

    return NextResponse.json({ task });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
