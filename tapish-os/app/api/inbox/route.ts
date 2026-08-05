import { NextResponse } from "next/server";
import { addInboxItem } from "@/lib/notion";

export async function POST(req: Request) {
  try {
    const { content } = (await req.json()) as { content?: string };
    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: "content is required" },
        { status: 400 }
      );
    }
    await addInboxItem(content.trim());
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
